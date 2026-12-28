---
title: "자동 매매는 하지 않아요 — ETF 리밸런싱 가이드의 SQLite·Litestream 백업 설계"
description: "결정론 알고리즘이 가이드를 계산하고 LLM은 설명만 하는 ETF 리밸런싱 앱을 FastAPI·SQLite·Litestream·Cloudflare R2/Tunnel로 굴리기 전까지 마친 설계 기록."
pubDate: 2026-04-30
updatedDate: 2026-12-29
tags: ["FastAPI", "SQLite", "Litestream", "Cloudflare R2", "Self-hosting"]
series: "self-hosting"
featured: false
draft: false
reviewed: false
authoring: "ai-assisted"
repoVisibility: "private"
---

> 한 줄 요약: 매수 수량은 코드가 계산하고 LLM은 설명만 해요. 단일 노드 VM에서 SQLite를 Litestream으로 R2에 복제해 직접 굴리기 위한 구조를 정리했어요.

## "자동 매매는 절대 안 한다"를 첫 줄에 둔 이유

개인 자산을 다루는 도구는 무엇을 자동으로 할지 먼저 정해야 해요. 이 시스템은 주문을 내지 않아요. 정확한 현재 상태를 보여 주고, 규칙에 따른 다음 행동 — 추가 입금 매수, 리밸런싱, 낙폭 대응 — 을 가이드하고, 그 판단을 회고할 수 있게 기록하는 게 전부예요. 주문은 증권사에서 직접 넣어요.

두 번째 원칙은 결정론 우선이에요. 매수 수량·밴드 이탈·낙폭 임계 판단은 도메인 코드가 숫자로 계산하고, LLM은 그 결과를 자연어로 설명하는 역할만 해요. 같은 입력이면 같은 출력이 나와야 하고, LLM이 죽어도 핵심 기능은 돌아야 하니까요.

## 정책은 코드가 아니라 버전이 매겨진 데이터

목표 비중, 적립 일정, 리밸런싱 밴드, 위성주 한도, 낙폭 트리거는 시간이 지나면 바뀌어요. 코드에 박으면 정책 변경이 재배포가 되고, 과거 결정을 그때 정책으로 평가할 수 없어요. 그래서 YAML 파일로 Git에 두고, 활성화할 때 DB에 `raw_yaml`과 `activated_at`/`deactivated_at`을 기록해요.

아래 YAML은 형식만 보여 주는 예시이고 실제 운용 종목·비중·금액과는 다릅니다.

```yaml
version: "YYYY-MM"
target_weights:
  - { ticker: CORE_A, weight: 0.15, role: CORE }
  - { ticker: CORE_B, weight: 0.25, role: CORE }
  - { ticker: SATELLITE_A, weight: 0.10, role: SATELLITE }
  ...
rebalance_rules: { band_pct: 0.10, review_months: [3, 9] }
dca_schedule: { days_of_month: [1, 15], monthly_amount_krw: 300000 }
```

정책 버전은 불변이라 고치지 않고 새 버전을 추가해요. 모든 거래와 스냅샷이 그 시점 `policy_version_id`를 참조하고, 화면에서는 두 버전의 diff를 볼 수 있어요. 거래는 불변 원장이어서 잘못 입력하면 수정 대신 취소 거래로 정정하고, 보유 수량과 평가금액은 언제든 거래를 리플레이해 다시 만들 수 있어요.

## 단일 사용자, 단일 노드라서 SQLite + Litestream

사용자는 나 하나, 노드도 하나예요. 그래서 DB 선택이 오히려 쉬웠어요.

| 선택지 | 판단 |
| --- | --- |
| SQLite + Litestream + R2 | 파일 하나, 실시간 WAL 복제, R2 무료 티어(10GB, 이그레스 무료) |
| 매니지드 PostgreSQL | 오버엔지니어링, 외부 의존 |
| Turso(매니지드 SQLite) | 외부 서비스 락인 |
| DuckDB | 분석엔 강하지만 단일 사용자 OLTP에는 과하고, 백업·복제 선택지가 적음 |

Litestream이 `/data/pf.db`의 WAL을 Cloudflare R2 버킷으로 스트리밍해요. 보존은 720시간(30일), 스냅샷 간격은 24시간이에요. 부팅 순서는 복원 → 마이그레이션 → 정책 시드 → API 시작이에요.

```sh
litestream restore -config /etc/litestream.yml \
  -if-replica-exists -if-db-not-exists "$DB_PATH"
alembic upgrade head
python -m pfguide.cli.seed_policy_if_missing
exec uvicorn pfguide.main:app --host 0.0.0.0 --port 8000
```

## 목표 구성: 세 컨테이너와 파일 하나

아래 그림은 VM에 올렸을 때의 목표 구성이에요. 지금은 코드와 배포 문서를 마친 배포 전 단계예요.

```text
[브라우저] ── HTTPS ──▶ [Cloudflare Tunnel]
                              │
                    [frontend: nginx]  정적 파일 + /api 프록시
                              │
                    [backend: FastAPI] ──▶ /data/pf.db (SQLite, WAL)
                              │                 ▲
                    시세 · 환율 · LLM API          │ 복제
                              │           [litestream sidecar]
                              ▼                 │ S3 API
                        외부 API          [Cloudflare R2]
```

백엔드는 FastAPI + SQLAlchemy + Alembic, 프론트는 React + Vite + nginx예요. 도메인은 프레임워크를 모르고, 외부 시세·환율·LLM·저장소는 모두 Port 뒤 어댑터로 두고 `import-linter`로 의존 방향을 CI에서 막아요.

시세는 장중 5분 캐시, 장 마감 후에는 다음 개장까지 종가를 고정해요. 인증은 GitHub OAuth에 허용 이메일 한 개만 통과시키는 화이트리스트와 httpOnly JWT 쿠키예요.

## 백업은 만든 게 아니라 복구를 확인해야 한다

백업이 있다는 말과 백업에서 실제로 복구된다는 건 달라요. 그래서 배포 문서에 복구 훈련을 절차로 넣었어요. 거래를 하나 기록하고 스냅샷 백필을 돌린 뒤, R2에 객체가 생겼는지 확인해요. 그다음 `docker compose down && rm -f data/pf.db*`로 로컬 DB를 지우고 다시 띄워요. 백엔드 로그에 Litestream 복원이 찍히고 거래와 스냅샷이 그대로 있으면 성공이에요.

DB가 깨졌을 때는 깨진 파일을 `data/corrupt/`로 치우고 재시작해요. 그 뒤 스냅샷 백필 API를 부르면 거래 원장에서 스냅샷을 다시 만들어요. 거래가 진실의 원천이라 파생 데이터는 이렇게 복구할 수 있어요.

프록시나 사설 CA 환경에서는 R2 호출이 `x509: certificate signed by unknown authority`로 실패할 수 있어요. 그래서 루트 CA를 `certs/custom-ca.crt`로 두면 백엔드와 Litestream 컨테이너에 자동으로 마운트되게 했어요.

## 정리하며 / 다음 과제

작은 시스템일수록 원칙을 먼저 정하면 나머지가 쉬워졌어요. 자동 매매 금지, 결정론 우선, 정책은 데이터, 거래가 원장, 백업은 복구로 증명 — 다섯 줄이 화면과 저장소 선택을 거의 다 정해 줬어요. M1부터 M3까지 35개 태스크를 4월 29일부터 5월 1일까지 마무리했어요.

다음은 VM에 올려 Cloudflare Tunnel로 도메인을 붙이는 배포를 배포 문서 절차대로 마무리하는 일이에요. 그 밖에 백로그에 쌓아 둔 양도세 추정·배당 추적·백테스팅, 주기적인 백업 복구 훈련이 남아 있어요.

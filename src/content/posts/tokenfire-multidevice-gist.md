---
title: "회사·집·노트북의 토큰 사용량을 서버 없이 합치기 — tokenfire 커스텀 포크"
description: "원작 keemtj/tokenfire에 Antigravity 수집, cozy-card 테마, 기기별 원장 합산을 얹어 GitHub Gist만으로 배지를 갱신한 기록."
pubDate: 2026-12-04
updatedDate: 2026-12-26
tags: ["Rust", "GitHub Gist", "CLI", "Open Source"]
series: "dev-tools"
featured: false
draft: false
reviewed: false
repoVisibility: "private"
---

> 한 줄 요약: 토큰을 세는 건 로컬에서, 합산은 기기별 원장으로, 보여 주는 건 gist URL 하나로 끝냈어요.

## 원작은 좋았고, 내 일터는 조금 달랐어요

[keemtj/tokenfire](https://github.com/keemtj/tokenfire)는 Claude Code와 Codex 로그에서 토큰을 세서 GitHub 프로필에 움직이는 도트 배지로 보여 주는 Rust CLI예요. 서버도 비용도 없이 내 gist에 배지를 올리는 구조가 마음에 들었어요.

다만 나한테는 세 가지가 비어 있었어요.

- 나는 Antigravity와 Claude Desktop 세션도 쓰는데, 원작은 Claude Code와 Codex만 세요
- 배지가 기본 테마뿐이라 내 프로필에 얹기엔 밋밋했어요
- 회사 PC, 집 PC, 노트북에서 쓴 토큰이 각자 따로 쌓여 있었어요

원작은 MIT OR Apache-2.0 라이선스예요. 그래서 포크해서 필요한 만큼만 얹기로 했고, README와 커밋에도 원본 프로젝트와 라이선스를 적어 두었어요.

## 기기마다 원장을 따로 써요

원작도 기기별 원장 `ledger-<device_id>.json`을 secret gist에 따로 올리고 있었어요. 다만 배지를 그릴 때는 내 PC 원장만 봤어요. 그래서 포크에서는 동기화할 때 다른 기기의 원장을 내려받아 합산하는 쪽을 바꿨어요.

| 항목 | 원작 keemtj/tokenfire | 이 포크 |
| :--- | :--- | :--- |
| 수집 대상 | Claude Code, Codex | Claude Code, Claude Desktop, Codex, Antigravity |
| 배지 합산 | 내 PC 원장 기준 | secret gist의 모든 기기 원장 합산 |
| 새 PC 연결 | gist ID 직접 지정 | 설명으로 기존 gist 자동 탐색 |
| 인증 | `gh auth token` | 환경변수 → 토큰 파일 → `gh` 순서 |
| 테마 | 4종 | cozy-card 추가 |

```text
회사 PC ledger-A.json ─┐
집 PC   ledger-B.json ─┼──▶ Secret Gist (기기별 원장)
노트북  ledger-C.json ─┘         │ 다른 기기 원장 내려받기
                                 ▼
                          전체 원장 병합 → cozy-card 렌더링
                                 │
        Public Gist (cozy-card-light.svg / cozy-card-dark.svg)
                                 │
                    GitHub 프로필 README의 <picture>
```

내 PC는 자기 원장만 PATCH하고, 남의 원장은 읽기만 해요. GitHub API가 큰 파일을 잘라서 줄 때는 `raw_url`로 원본을 받아 왔어요. gist도 두 개로 나눠 원장이 든 건 secret, 배지가 든 건 public이에요.

새 PC에서는 `tokenfire sync --yes` 한 번이면 계정에서 description이 `tokenfire badge`·`tokenfire ledger`인 gist을 찾아 연결하고, 다른 기기 원장까지 합산해 배지를 다시 그려요.

## gh CLI가 없는 PC를 위한 인증

집 PC에는 `gh`가 없었어요. 원작은 `gh auth token`에서 토큰을 받아 오는데, 그게 없으면 시작부터 막혀요. 그래서 토큰을 찾는 순서를 세 단계로 늘렸어요.

1. `TOKENFIRE_GITHUB_TOKEN` 환경변수
2. `~/.tokenfire/token` 파일
3. `gh auth token`

어느 경로로 찾았든 업로드할 때만 쓰고 따로 저장하지 않아요. 릴리스 워크플로도 손질해서, 태그를 올리면 OS별 실행 파일과 릴리스가 만들어지게 했어요. 지금 최신은 v1.4.0이에요.

## cozy-card는 SVG를 Rust 문자열로 그렸어요

원작 배지가 아쉬워서 테마 하나를 새로 만들었어요. 이름은 `cozy-card`. 캠프파이어 느낌의 TOCHI 캐릭터에 눈 깜빡임과 불티 애니메이션을 넣고, 에이전트별 3색 비율 스택 바(Claude · Codex · Antigravity)와 52주 히트맵을 얹었어요. 라이트(낮)와 다크(밤)를 따로 그려요.

`cozy_card.rs` 파일 하나가 578줄이에요. 외부 템플릿 없이 Rust에서 SVG 문자열을 조립했고, 에이전트별 누적 토큰을 합쳐 스택 막대 폭을 비율로 계산해요.

프로필에 붙인 스니펫은 공개 gist의 SVG를 그대로 가리켜요.

```html
<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="https://gist.githubusercontent.com/jaehyuk-jay/f3628fc98723f54e420642833b87c5ce/raw/cozy-card-dark.svg">
  <source media="(prefers-color-scheme: light)"
    srcset="https://gist.githubusercontent.com/jaehyuk-jay/f3628fc98723f54e420642833b87c5ce/raw/cozy-card-light.svg">
  <img alt="tokenfire cozy campfire card"
    src="https://gist.githubusercontent.com/jaehyuk-jay/f3628fc98723f54e420642833b87c5ce/raw/cozy-card-light.svg">
</picture>
```

## 정리하며 / 다음 과제

남의 도구를 고쳐 쓰는 건 생각보다 조용한 작업이었어요. 기능은 세 가지뿐인데도, 기존 코드의 테스트와 출력 형식을 깨지 않으려고 diff를 작게 유지하는 데 신경을 썼어요.

숙제는 원작이 업데이트될 때마다 포크를 다시 맞추는 일이에요. 원작에 내 변경이 돌아갈 수 있으면 좋겠지만, 지금은 개인 취향이 섞여 있어 합치기보다 diff를 읽기 쉽게 남겨 두려고 해요.

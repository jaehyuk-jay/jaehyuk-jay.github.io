---
title: "Killercoda에서 100점이 나와야 통과하는 CKA 실습장을 만든 기록"
description: "CKA/CKS 공부를 위해 25개 시나리오의 준비·채점·초기화를 자동화한 labctl과, 클러스터를 망가뜨리지 않고 되돌리는 설계."
pubDate: 2026-11-27
updatedDate: 2026-12-29
tags: ["Python", "Kubernetes", "CKA", "Killercoda", "Testing"]
series: "cloud-k8s"
featured: false
draft: false
reviewed: false
repoVisibility: "private"
---

> 한 줄 요약: 채점은 명령이 아니라 클러스터의 최종 상태로, 정리는 내가 만든 리소스만 골라서 했어요.

## 실습을 하다 보면 남는 건 깨진 클러스터였어요

CKA 공부에서 어려운 건 문제를 푸는 게 아니라, 다음 문제를 누르기 전에 앞 실습을 원상복구하는 거였어요. 남긴 리소스를 정리하다 다른 실습의 NetworkPolicy까지 건드리거나, Retain PV가 남아 새로 시작하지 못하는 일이 있었어요.

그래서 실습 환경 자체를 자동화했어요. 이름은 `cka-lab`, 준비·문제·채점·초기화를 맡는 Python CLI가 `labctl`이에요. 처음엔 VM 두 대에 kubeadm으로 만든 Kubernetes로 시작했고, 나중에 같은 코드를 Killercoda에 올렸어요.

## 채점 원칙 세 가지

처음부터 정한 기준은 이랬어요.

- 채점은 입력한 명령이 아니라 **클러스터의 최종 상태** 기준
- 통과 기준은 100점. 기준별 배점 합이 100이고 전부 통과해야 PASS
- 오답(FAIL, 종료 코드 1)과 환경 오류(ERROR, 종료 코드 2)를 구분

마지막 항목이 은근히 중요했어요. API가 잠깐 느리거나 metrics가 아직 수집되지 않은 상태를 오답으로 처리하면, 사용자는 맞게 푼 답을 의심하게 되니까요. ERROR는 점수를 `null`로 두고 `labctl grade`를 다시 실행하도록 안내해요.

과제는 총 25개를 준비했어요. 21개는 READY, 4개(CNI, cri-dockerd, API Server·etcd 포트, PVC 확장)는 클러스터 장애 주입이나 별도 CSI가 필요해 일부러 BLOCKED로 남겼어요. Killercoda에는 20개를 올렸어요.

## 무섭지 않은 reset

`labctl reset`은 이 프로젝트에서 제일 공을 들인 부분이에요. 내가 만든 리소스만 지우려고 세 가지의 교집합을 써요.

1. 준비 단계에서 남긴 **저널**(무엇을 만들었는지)
2. 리소스 **이름**
3. 소유 라벨 `labctl.practice/run=<토큰>`

삭제 요청에는 API가 확인한 UID와 resourceVersion 조건을 붙이고, 네임스페이스 자체는 삭제하지 않았어요. 다른 리소스가 걸려 있는 순간 없애 버리면 되돌릴 수 없으니까요. 중간에 꺼지면 `recovery-required` 상태로 멈추고, 저널을 손대지 말고 `reset`을 다시 실행하게 했어요.

이 정책 때문에 빈 네임스페이스가 287개까지 쌓인 적이 있어요. 내부 객체가 0개인 걸 확인한 뒤 한 번에 정리했고, 그 뒤로는 정리 규칙을 문서에 적어 두었어요.

## 실클러스터 테스트가 잡은 것들

로컬 테스트는 클러스터 없이 빠르게 돌고, 실제 클러스터 통합 테스트는 `-m integration`으로 따로 표시해요. 무심코 돌리지 않게 기본 실행에서 빼 두었어요. 이 통합 테스트가 실제로 잡은 버그가 꽤 많았어요.

| 증상 | 원인 | 수정 |
| :--- | :--- | :--- |
| 옳게 만든 PVC인데 간헐적 오답 | 오래된 `resourceVersion`으로 삭제 | UID·RV 조건 재확인 |
| PriorityClass가 틀린데 통과 | `globalDefault: false` 생략을 오답으로 판정 | 기본값과 비교 |
| NodePort가 계속 미준비 | EndpointSlice의 중간 `ports: null` 상태 | 준비 안 됨으로 처리 |
| ReferenceGrant 거부 응답이 이상 | 500 고정 가정, 실제는 404 | 기능 기준 판정으로 변경 |

읽고 쓰는 것이 섞인 만큼 테스트는 "정답이면 통과, 오답이면 거부, reset 뒤에는 원래 상태"를 한 흐름으로 확인해요. 실클러스터 검증에서는 통합 테스트 25개가 1,491초(약 25분) 동안 통과했고, 그때 로컬 테스트는 212개였어요. 이후 Killercoda 생성물 검사를 더한 뒤 로컬 테스트는 236개가 됐어요.

## Killercoda로 옮기면서

VM을 계속 띄워 두는 건 비용도 관리도 부담이었어요. 그래서 준비·채점 코드는 그대로 두고, `tools/build_killercoda.py`가 `scenarios/cka/`에서 Killercoda 시나리오를 생성하게 했어요.

```text
killercoda/<ID>/
  index.json       kubernetes-kubeadm-2nodes 이미지 지정
  background.sh    labctl 설치 + 필요한 addon + labctl start
  foreground.sh    준비 완료까지 대기 후 터미널에 지문 출력
  verify.sh        CHECK 버튼 → labctl grade가 100점이면 통과
  step1.md         고정 네임스페이스를 채운 문제 지문
```

```bash
# 본인 클러스터에서 (Killercoda 세션은 문제가 자동으로 시작돼요)
labctl --context <컨텍스트> start 21-nodeselector-pod
labctl grade        # 100점이면 PASS, 종료 코드 0
labctl reset --stop # 소유 리소스만 정리하고 종료
```

생성물이 최신인지 테스트가 확인하므로, 문제나 labctl을 고친 뒤 생성기를 다시 돌리지 않으면 실패해요. 원본 25문제의 153개 파일은 수정하지 않는 대상으로 두고 SHA-256이 그대로인지 검사해요. 원본 README에는 MIT 라이선스라고 적혀 있지만 LICENSE 파일은 없어서, 출처를 보존하고 재배포는 보류한 채 저장소를 비공개로 유지하고 있어요.

Killercoda 세션에서의 실제 동작은 아직 확인 전이에요. 무료 세션이 1시간이라 addon 설치와 이미지 pull에 시간이 얼마나 걸리는지가 첫 변수예요.

## 정리하며 / 다음 과제

이 프로젝트에서 배운 건, 실습 자동화의 난이도는 채점이 아니라 정리에 있다는 점이었어요. 상태를 만들 때 저널과 소유 라벨을 남기는 습관 하나가 나중의 reset을 지켜 줘요.

다음 과제는 Killercoda에서 첫 세션을 돌려 보는 것, 그리고 05 기본 StorageClass를 Killercoda 기본 구성에 맞춰 이식하는 일이에요. BLOCKED로 남긴 4개는 일회용 세션에서 장애 주입이 가능한지 다시 따져 볼 생각이에요.

---
title: "Kubernetes 리소스 정리, UID와 resourceVersion을 건 이유"
description: "CKA 실습 자동화 labctl에서 채점보다 reset이 어려웠어요. 남의 리소스를 건드리지 않으려고 저널·이름·소유 라벨과 UID·resourceVersion 조건을 쓴 기록."
pubDate: 2026-12-27
updatedDate: 2026-12-29
tags: ["Kubernetes", "Python", "Automation", "Testing", "Troubleshooting"]
series: "cloud-k8s"
featured: false
draft: true
reviewed: false
authoring: "ai-assisted"
repoVisibility: "private"
cover: "cluster"
---

> 한 줄 요약: 채점은 클러스터의 최종 상태로 하고, 정리는 내가 만든 리소스만 골라서 했어요.

## 실습이 끝나면 남는 건 깨진 클러스터였어요

CKA 실습에서 어려운 건 문제를 푸는 일보다 다음 문제를 시작하기 전에 앞 실습을 되돌리는 일이었어요. 남긴 NetworkPolicy가 다음 문제의 통신을 막거나, Retain 설정이 남은 PV 때문에 새 PVC가 준비되지 않았어요. 손으로 지우다 보면 다른 실습이 만든 리소스까지 같이 치우게 됐어요.

특히 Retain PV는 눈에 잘 띄지 않았어요. 이전 실습에서 만든 볼륨이 Released 상태로 남아 있으면 새 PVC가 Pending에 머물고, 그걸 보고서야 정리가 덜 됐다는 걸 알았어요. NetworkPolicy도 마찬가지였어요. 이름이 기억나지 않으면 지워도 되는지 확신하지 못해 매번 `kubectl get`을 다시 쳤어요.

그래서 준비·문제·채점·초기화를 맡는 Python CLI `labctl`을 만들었어요. 처음에는 VM 두 대에 kubeadm으로 만든 Kubernetes에서 시작했고, 나중에 같은 코드를 Killercoda 시나리오로 옮겼어요. 이름은 `cka-lab`이고, 이 글은 그중에서 제일 공을 들인 `reset` 이야기예요.

## 채점은 명령이 아니라 최종 상태로, 오답과 환경 오류는 분리했어요

처음부터 정한 채점 기준은 세 가지였어요.

- 입력한 명령이 아니라 **클러스터의 최종 상태**로 채점해요
- 기준별 배점 합을 100점으로 두고 전부 통과해야 PASS예요
- 오답(FAIL, 종료 코드 1)과 환경 오류(ERROR, 종료 코드 2)를 구분해요

마지막 항목이 중요했어요. API가 잠깐 느리거나 metrics가 아직 수집되지 않은 순간을 오답으로 처리하면, 맞게 푼 사람도 자기 답을 의심하게 돼요. ERROR는 점수를 `null`로 두고 다시 채점하도록 안내해요.

과제는 25개를 준비했고, 21개는 READY, 4개는 클러스터 장애 주입이나 별도 CSI가 필요해 BLOCKED로 남겼어요. Killercoda에는 05번처럼 환경 구성이 다른 문제를 빼고 20개를 올렸어요.

## reset은 세 가지의 교집합만 지워요

`labctl reset`은 저널에 기록한 리소스, 문제에 적힌 이름, 소유 라벨 `labctl.practice/run=<실행 토큰>`이 모두 맞는 것만 지워요. 리소스가 있다는 이유만으로 지우면 다른 사람이 같은 이름으로 다시 만든 오브젝트를 지울 수 있기 때문이에요.

```text
start -> create + journal + ownership label -> grade
      -> reset: journal ∩ name ∩ label -> delete with UID/RV
      -> failure -> recovery-required (stop, keep journal)
```

저널은 준비 단계가 리소스를 만들 때마다 “무슨 종류의, 어느 네임스페이스에, 어떤 이름으로”를 적는 장부예요. 리소스 생성 응답이 중간에 끊겨도 다음 reset이 어디까지 만들었는지 알 수 있었어요. 저널이 없으면 흔적을 찾는 것부터가 사람 일이 돼요.

특히 네임스페이스 자체는 삭제하지 않아요. 안에 다른 리소스가 걸려 있는 순간 통째로 지우면 되돌릴 수 없으니까요. 그 정책 때문에 빈 네임스페이스가 287개까지 쌓였어요. 내부 객체가 0개인 것을 확인한 뒤 한 번에 정리했고, 그 뒤로는 정리 규칙을 문서에 적어 두었어요.

## 삭제 요청에 UID와 resourceVersion을 붙인 이유

이름만 같다고 같은 오브젝트가 아니에요. 어떤 리소스를 지우려는 순간 다른 컨트롤러가 같은 이름을 다시 만들거나, 상태를 갱신하며 `resourceVersion`을 올릴 수 있어요. 조회한 뒤 그대로 삭제하면 내가 본 적 없는 오브젝트를 지우게 될 수 있어요.

그래서 Kubernetes API의 `DeleteOptions.preconditions`에 조회 시점의 UID와 resourceVersion을 넣어요. Kubernetes가 그 조건을 확인한 뒤에만 삭제해 주고, 그 사이 오브젝트가 바뀌었으면 요청이 거부돼요. 삭제는 Foreground propagation으로 요청하고 실제로 사라질 때까지 기다려요.

```python
preconditions = {
    "uid": obj["metadata"]["uid"],
    "resourceVersion": obj["metadata"]["resourceVersion"],
}
# DeleteOptions(preconditions=preconditions, propagationPolicy="Foreground")
```

조건이 어긋나면 `reset`은 억지로 다시 지우지 않고 `recovery-required` 상태에서 멈춰요. 저널을 지우거나 임의로 리소스를 강제 삭제하지 말고, 원인을 확인한 뒤 `reset`을 다시 실행하게 했어요. 실패한 흔적을 남겨야 다음 실행이 안전해져요.

## 실클러스터 테스트가 잡은 것들

로컬 Mock 테스트는 빠르지만, 실제 Kubernetes API의 기본값과 타이밍까지는 재현하지 못해요. 클러스터 통합 테스트를 따로 두고 기본 실행에서는 `-m integration`으로만 돌리게 한 이유였어요. 실제 테스트가 고친 문제는 이랬어요.

| 증상 | 원인 | 수정 |
| :--- | :--- | :--- |
| 옳게 만든 PVC인데 간헐적 오답 | Pod 종료 뒤 바뀐 `resourceVersion`으로 삭제 | UID·resourceVersion을 다시 조회해 확인 |
| PriorityClass가 틀린데 통과 | API가 생략한 `globalDefault: false`를 오답으로 판정 | API 기본값과 비교 |
| NodePort가 계속 미준비 | EndpointSlice의 중간 `ports: null` 상태 | 준비 안 됨으로 처리 |
| ReferenceGrant 거부 응답이 이상 | HTTP 500 고정 가정, 실제 응답은 404 | `RefNotPermitted`와 실제 차단 여부로 판정 |

이 네 가지는 “API가 명세대로 동작했는데 내 판정이 단순했다”는 공통점이 있었어요. 그래서 이후에는 필드가 없다는 사실을 바로 오답으로 바꾸지 않고, Kubernetes 기본값과 중간 상태를 먼저 확인했어요.

마지막 실클러스터 검증에서는 통합 테스트 25개가 1,491초, 약 25분 동안 통과했어요. 그때 로컬 테스트는 212개였고, Killercoda 생성물 검사를 더한 뒤 로컬 테스트는 236개가 됐어요.

## Killercoda로 옮기며 원본은 해시로 고정했어요

VM을 계속 띄워 두는 건 비용도 관리도 부담이었어요. 그래서 준비·채점 코드는 그대로 두고 `tools/build_killercoda.py`가 `scenarios/cka/`에서 Killercoda 시나리오를 생성하게 했어요. 문제나 `labctl`을 고친 뒤 생성기를 다시 돌리지 않으면 테스트가 실패해요. 원본 25문제의 153개 파일도 SHA-256이 그대로인지 검사해요.

Killercoda 무료 세션은 1시간 제한이 있어요. 실제 세션에서 addon 설치와 이미지 pull이 얼마나 걸리는지는 아직 확인하지 못했고, 그게 다음 첫 번째 검증이에요. 자동화가 로컬에서 통과했다고 해서 실제 세션까지 통과했다고 말하지 않으려고 해요.

## 배운 것, 그리고 다음 과제

실습 자동화에서 채점보다 어려운 건 정리였어요. 상태를 만들 때 저널과 소유 라벨을 남겨 두면, 나중에 reset이 내 리소스만 골라 지울 수 있어요. 삭제 요청에는 UID와 resourceVersion 조건을 걸고, 실패하면 `recovery-required`로 멈춰야 해요.

다음 과제는 Killercoda에서 첫 세션을 실제로 돌려 보는 것, 05번 StorageClass를 기본 구성에 맞춰 이식하는 것, BLOCKED로 남긴 4개를 일회용 세션에서 다시 검토하는 것이에요. 정리 규칙을 먼저 정하면 새 문제를 추가할 때도 겁이 덜 나요.
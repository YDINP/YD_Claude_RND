<!-- tab: 패널 프로필 입력 -->
# 패널 프로필 입력 ({MD})

사용자 지시(12/8): "적어서 채우는건 알아서 해줘". 답안지 `ssalmeok/rewards/profile.local.md`(커밋 안 됨)에 **값이 적힌 항목만** 각 사이트 프로필에 넣는다.

## 대상 (9301 크롬 contest 프로필, 로그인돼 있는 곳)
TimeBucks 프로필(성별·우편번호 등 6칸 — 12/17 전) · ySense Profile 설문 · PrizeRebel 프로필 · Ipsos iSay 프로필 · 패널나우 추가 프로필. 로그아웃된 곳(패널파워·Toluna·크라우드웍스·Userlytics)은 건너뛴다.

## 규칙
- **답안지에 없는 질문은 절대 추측하지 않는다.** 「응답 안 함/Prefer not to say」가 있으면 그것, 없으면 그 질문에서 멈추고 다음 섹션·사이트로. 성별·소득·결혼·직종 등은 지금 비어 있다 — 이름이나 다른 정보로 짐작하지 말 것.
- 우편번호·주소·생년월일·연락처는 `pii()` 에서(`tools/events/pii.mjs`). 값을 콘솔·파일·보고에 출력하지 않는다.
- 답안지의 「— 설치 앱 기준/기기 확인값」 항목은 사실로 확인된 것이니 그대로 써도 된다(복수 선택 질문에서 해당 항목만 체크).
- 이건 프로필(본인 사실 정보)만이다. 의견을 묻는 설문·스크리너는 열지 않는다.
- 선택 동의·마케팅 수신 체크 금지. 결제·출금 금지. 사이트마다 새 탭, 끝나면 그 탭만 닫기. 기존 탭(Prolific·UserTesting·Appen·DataAnnotation·Outlier·Gmail) 건드리지 않기.
- 브라우저: `node tools/agent-browser/cdp-run.mjs 9301 <script.mjs>`, 스크립트는 `D:/Temp/ssalmeok-ops/profile/`.

## 산출물
`ssalmeok/rewards/profile-fill.md`: 사이트 | 채운 항목 수 | 남은(답안지에 없어 멈춘) 질문 목록 — 질문 문구만, 값 금지. 맨 아래 「사용자에게 물을 항목」: 여러 사이트에서 공통으로 막힌 질문을 많이 막힌 순으로 최대 10개.
커밋하지 않는다. worker_done 은 RULES 형식.

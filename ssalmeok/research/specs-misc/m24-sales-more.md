<!-- model: sonnet -->
# 레인 m24 — 판매처 더 할 거리 실행 + Freecash 상자 스크립트 고치기 (12/25)

먼저 읽기: `dashboard/sales-stats.json`, `research/29-platform-sweep.md`, `research/19-production-automation.md` 9~15절(Adobe 다음 배치 후보 10개), `stock-next/`.
1. **오늘 바로 할 것(사람 손 없이)**: 미리캔버스 오늘 몫 업로드(하루 8개 한도, 남은 것), Vecteezy 보류 10장 제출 가능 여부 확인 후 제출, Adobe 다음 배치는 후보 1~6 중 «승인 24장과 겹치지 않는» 주제로 6장만 만들어 업로드·제출(AI 표기 정확히, 거절 사유 SIMILAR CONTENT 피하기), LINE·OGQ 새 세트는 `line-new` 레인 몫이면 건너뜀.
2. **KDP**: 이번 주 종이책 2권 한도 사용 → 12/27(일) 0시 UTC 이후 낼 다음 1~2권 후보(발렌타인·봄 시즌, 지금 팔린 커플 게임북 계열)를 골라 원고·표지 준비까지만.
3. **새로 할 만한 판매처**: 지금 계정으로 사람 손 없이 바로 돈 될 곳이 더 있는지 한 번 점검(Etsy·Redbubble·그로스패널·TimeBucks·GPU 대여는 제외 결정됨).
4. **Freecash 연속 출석 상자**: `ssalmeok/rewards/fc-streak-claim.mjs` 가 사흘째 «CLAIMED ?» 인데 잔액이 그대로(₩18,948). 상자 돌린 뒤 화면 문구가 바뀐 것으로 보임 — ego lite 로 «보상/수령 대기» 화면을 확인해 받을 것이 있으면 받고(결제·광고 시청·KYC 화면은 멈춤), 스크립트를 바뀐 문구에 맞게 고치기. AdGate 둠스데이 ₩672 반영 여부도 확인.
기록: `research/29-platform-sweep.md` «12/25 m24» 절, timeline 한 줄. 결제·새 가입 금지. `ego-browser skill` 먼저. worker_done 8줄.

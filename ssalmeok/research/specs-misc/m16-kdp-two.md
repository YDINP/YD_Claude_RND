<!-- model: sonnet -->
# 레인 m16 — KDP 2권 출간 + P1vP2 발렌타인 키워드 (사용자 «한두 개 더» 12/23)

12/28 관문을 앞당겨 출간한다(사용자 승인). 먼저 읽기: `research/20-kdp-scenarios.md`, `research/15-productive-routes.md`(주간 한도: 형식별 주 2권), `research/29-platform-sweep.md`(12/21·12/22 KDP 절), 펜네임은 기존 것(15번 문서) 그대로.
1. **점잇기 162쪽** (`research/kdp8-proto/dot2dot_book`, `build_dot2dot.py`) 종이책 $10.99, **봄 워드서치 153쪽** (`research/kdp9-proto/build_de_spring.py`) 종이책 $9.99. 본문 PDF·표지 PDF 최종본이 없으면 빌드 스크립트로 만들고 KDP 규격(트림·여백·블리드·표지 폭=쪽수 기준) 확인. 표지·본문은 contact 이미지로 직접 보고 깨진 곳 없게.
2. ego lite space 에서 KDP 책장 → 새 종이책 2권 등록: 제목·부제·설명·키워드 7칸·카테고리·AI 사용 표시(사실대로)·저자 펜네임·가격. 미리보기 검사기(Previewer) 통과 확인 후 **출간(Publish)** 까지. 세금·은행·본인 확인 화면이 나오면 멈추고 코디에 보고(사용자 몫). ISBN 은 KDP 무료 ISBN.
3. **P1vP2**: 상세 편집이 열리면 `sweep29b/kdp/p1vp2-valentine.json` 키워드 7칸·설명으로 교체·저장(제목·부제·가격·본문은 그대로). 아직 «Updates in review» 면 건너뛰고 보고.
4. 기록: `research/29-platform-sweep.md` 에 «12/23 m16» 절, `dashboard/timeline.md` 한 줄, `dashboard/sales-stats.mjs` 의 KDP 권수가 자동이 아니면 메모.
크롬·playwright MCP 금지, 결제·새 가입 금지, 로그인 풀림은 코디 보고. worker_done 6줄: 2권 상태(심사 중/게시), ASIN, 가격, P1vP2 키워드 결과, 사용자 몫.

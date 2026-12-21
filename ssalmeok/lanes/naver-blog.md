# 네이버 블로그 자동 글쓰기 (2026-12-20 쌀먹 레인으로 이관)

- 코드 위치: `D:/Projects/Ben_Claude/automation/` (저장소 YDINP/Ben_Claude, 폴더 3.3GB). 예약 작업 경로가 이 폴더를 가리켜서 코드는 옮기지 않고 쌀먹에서 관리만 한다.
- 실행: Windows 예약 작업 `BenClaude-NaverDaily` (매일) → `naver-auth.mjs --check` 후 `naver-run.mjs --count 2 --top 30`
  - 흐름: TF/LF 기존 글 후보 → 이미 올린 글 제외(`.naver-state.json`) → 네이버 검색광고 API 월 검색량 순 → 재작성(`naver-rewrite.mjs`, 원문 복붙 금지) → 제목 중복 거부 → 예약 발행(`naver-publish.mjs`, 기본 다음 날 08:00) → 기록
  - 브라우저: ego space(12-18부터, NODE_OPTIONS 심). 계정은 ego 와 같은 ydin_.
- 로그: `D:/Projects/Ben_Claude/.logs/naver-run-daily.log`
- 상태(12/20 확인): 최근 실행 2연속 «완료: 0편». 실패 문구 «본문이 너무 짧습니다(0자) — 붙여넣기가 실패했을 가능성» → ego space 로 바뀐 뒤 에디터 붙여넣기가 안 되는 것으로 추정(확인 전).
- 규칙: 네이버 약관(12/16 시행) 관련 «네이버 자동화 보류» 결정이 아직 열려 있음 — 고치기·재개는 사용자 결정 뒤.
- 점검: 매일 로그 끝의 «=== 완료: N편 ===» 확인, 0편이 2일 이어지면 보고.

## 12/21 실행 방식 변경
- 예약 작업은 이제 `wscript run-hidden.vbs → cmd /c D:\park\YD_Claude_RND\tools\hidden-tasks\naver-daily.cmd` (콘솔 창 안 뜸). 원래 동작은 같은 폴더 `original-actions.txt`.
- 기본 Claude 로그인(C:\Users\parkk\.claude) 만료로 «claude CLI exit 1» → cmd 안에서 `CLAUDE_CONFIG_DIR`=Orca 프로필, `BLOG_LLM_BACKEND=cli` 지정(스레드 작업과 같은 방식). 12/21 재실행 2편 예약(12/25 08:00·19:00).

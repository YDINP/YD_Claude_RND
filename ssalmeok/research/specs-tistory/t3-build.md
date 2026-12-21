<!-- model: opus -->
# 레인 t3 — 티스토리 자동 글쓰기 만들기 (조사 아님, 구현)

**이 레인은 _common.md 의 «조사만·글쓰기 금지»를 아래 범위에서 덮어쓴다(사용자 12/21 지시: 블로그 만들고 자동 글쓰기 붙이기).**

블로그: https://creator26748.tistory.com (이름 «PC 해결 노트», 사용자가 ego 에서 카카오 로그인해 둠). 먼저 읽기: `ssalmeok/research/48-tistory-genre.md`(장르·제목 예시·광고 배치), `49-tistory-automation.md`(편집기·속도·위험), 네이버 자동화 D:/Projects/Ben_Claude/automation (naver-run.mjs·llm.mjs·naver 발행 코드, 재사용).

## 할 일
1. 관리 화면에서 카테고리 3개 만들기: «윈도우·PC 오류», «스마트폰·기기», «엑셀·한글·AI 도구». 그 밖의 블로그 설정(스킨·플러그인·광고)은 건드리지 말고 바꿀 점만 문서에.
2. 코드는 `D:/Projects/Ben_Claude/automation/tistory/` 아래 새로: 주제 고르기(48번 제목 풀 + 공식 문서로 확인 가능한 것만) → 글 생성(llm.mjs 의 claude CLI 경로 재사용, CLAUDE_CONFIG_DIR 은 Orca 프로필 — `ssalmeok/lanes/naver-blog.md` 12/21 항목 참고) → 사실 확인(공식 문서 링크 1개 이상 본문에) → ego 로 편집기 HTML 모드 발행(카테고리·태그·예약 시각). 네이버와 같은 «이미 쓴 키워드» 중복 방지 기록 파일.
3. 글 품질: 1,500~2,500자, 단계 번호·표 1개·스크린샷 대신 설명, 첫 문단에 바로 답, 과장·클릭 유도 금지, 끝에 «AI의 도움을 받아 작성했고 공식 문서로 확인함» 한 줄. 광고 코드·쿠팡 링크는 넣지 않는다(애드센스 승인 뒤 코디가 결정).
4. **시험: 1편을 «비공개»로 발행**해 화면에서 깨짐 확인(스크린샷 D:/Temp/tistory-1221/t3/). 공개 발행은 하지 않는다.
5. 예약 작업 초안: `D:/park/YD_Claude_RND/tools/hidden-tasks/tistory-daily.cmd`(naver-daily.cmd 형식, 하루 1편, 시각은 네이버와 겹치지 않게) — **schtasks 등록은 하지 말고** 명령만 문서에. 코디가 공개 전환과 함께 등록한다.
6. 문서 `ssalmeok/lanes/tistory-blog.md`(레인 문서: 실행·로그·상태·사용자 몫) 작성.

## 지킬 것
- 공개 발행·댓글·구독·다른 블로그 방문 활동 금지. 비공개 시험 1편만.
- 로그인이 풀려 있으면 멈추고 handOff(사용자 몫). 카카오 계정 설정·약관 화면 건드리지 않기.
- Ben_Claude 커밋은 해도 됨(그 저장소 기존 규칙·한국어 커밋 메시지, Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>), 쌀먹 워크트리는 커밋 금지.

<!-- tab: 반영 i2 사이트 -->
<!-- model: opus -->
# 반영 레인 i2 — 뭉게 사이트에 디자인 키트·기존 글 마크업 수리 적용 (코디 결정 완료, 묻지 말고 진행)

코디네이터 결정(사용자 위임: 돈 최대·선조치 후보고): g1 결과(`ssalmeok/research/38-post-design-kit.md`, `D:/park/YD_Claude_RND/ai-revenue-blog/design-kit/`)의 1~5 를 모두 적용한다. 단 기존 글 230편 수정은 **백업 → 시험 3편 → 확인 → 전체** 순서로.

도구: ego lite 의 뭉게 WP 관리자 로그인 세션. `ego-browser nodejs` 로 space 를 만들고 `/wp-admin/admin-ajax.php?action=rest-nonce` 로 nonce 를 받아 `page.fetch('/wp-json/wp/v2/...', {headers:{'X-WP-Nonce':nonce}})` 로 읽고 쓴다(예시: 쌀먹 `D:/Temp/ego1219/f01.mjs`, `w01.mjs`). 로그인이 풀려 있으면 handOff 하고 멈춰 보고.

순서:
1. 백업: 글·페이지 전체의 `content.raw`(context=edit) 를 `D:/Temp/mungge-backup-1220/<id>.html` + 목록 json 으로 저장. 되돌리기 스크립트(`restore.mjs`)도 같이.
2. `design-kit/fix-existing.mjs`(쓰기 코드가 없다면 추가) 로 목록 «- »·«1.» 문단 → <ul>/<ol>, «# 제목» → <h2>/<h3> 변환. 이미 고친 글은 건너뛰는 표시(<!-- mg-fix-1220:md -->). dry 결과 확인 → 3편(급증 글 id 124 포함)만 실제 적용 → 공개 페이지를 ego 로 모바일·데스크톱 스크린샷 확인 → 문제없으면 나머지 전체. 계산기 페이지(/tools/)는 대상 아님.
3. `design-kit/snippet.php` 를 Code Snippets 플러그인에 **새 스니펫**으로 넣고 켠다(제목 «mg design kit 1220», 기존 스니펫은 건드리지 않음). PHP 문법은 넣기 전에 눈으로·가능하면 php -l 대체(예: 원격 저장 뒤 사이트 200 확인)로 확인, 사이트가 500 나면 즉시 끔. 첫 화면·표 가로 스크롤·FAQ 접기 확인.
4. 계산기 CTA·다음 글 카드(키트 4번)와 푸터 구독 영역에 `id="mg-newsletter"` 추가(위젯/스니펫 중 되돌리기 쉬운 쪽).
5. OG 이미지: 대표 이미지가 **없는** 글에만 `design-kit/og.mjs` 로 만든 이미지를 미디어에 올려 featured_media 로 연결(있는 글은 그대로). 개수가 많으면 조회 상위 50편 먼저.
6. 끝나면 무작위 10편 + 급증 글을 열어 이상 없는지 확인, 깨진 게 있으면 그 글만 백업에서 복원.

금지: 테마 파일 수정, 기존 스니펫·플러그인 설정 변경, 광고 설정, 글 삭제, 제목·주소 변경(제목은 SEO 레인이 따로 함), 크롬·playwright, 커밋은 ai-revenue-blog 만(design-kit 변경분, Korean conventional commit + `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, push 까지).

끝: 문서 `ssalmeok/research/44-apply-site.md`(바꾼 글 수·스니펫 id·백업 경로·되돌리는 법·전후 스크린샷) + worker_done 10줄.

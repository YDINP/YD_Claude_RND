# 44 - 뭉게 사이트에 디자인 키트·기존 글 수리 반영 (2026-12-20, 반영 레인 i2)

38번(g1) 키트의 1~5 를 사이트에 넣었다. 도구는 ego lite 관리자 세션 + REST(nonce).
코드: `ai-revenue-blog` 커밋 206f6a7 (design-kit, push 완료).

## 결과 요약
| # | 할 일 | 결과 |
|---|---|---|
| 1 | 백업 | 글 453(공개 233·임시 220)·페이지 58, 모두 `content.raw` 저장 |
| 2 | 기존 글 목록·제목 수리 | **229편** 고침(시험 3편 → 확인 → 226편). 공개 글 중 남은 4편은 바꿀 것이 없던 글 |
| 3 | 디자인 키트 스니펫 | Code Snippets **id 23** «mg design kit 1220», 프런트엔드, 켜짐, 오류 없음 |
| 4 | 계산기 CTA·다음 글 카드·구독 id | 같은 스니펫 안. CTA 24편, 다음 글 카드 233편, `id="mg-newsletter"` |
| 5 | 대표 이미지 | 대표 이미지 없는 공개 글이 **0편**이라 할 일 없음 |
| 6 | 최종 점검 | 무작위 10편 + 124번: 모두 200, «- »·«#» 문단 0, 목록 3~9개씩 나옴, PHP 오류 문구 없음. 복원한 글 없음 |

## 2. 기존 글 수리
- 방식: `context=edit` 원문에 `fixHtml`(목록 «- »/«1.» 문단 → `<ul>`/`<ol>`, `##`~`######` → `<h2>`~`<h6>`). `# 제목`(H1)은 글 제목과 겹쳐 **지운다**(키트 규칙). 이번 글들엔 `##` 문단이 없어 h2 변환은 0건, `#` 줄 삭제가 23편.
- 맨 앞에 `<!-- mg-fix-1220:md -->` 표시. 표시가 있으면 다시 돌려도 건너뛴다.
- 사전 검사: 바꾸기 전후 본문 글자(태그·목록 기호·`#` 제외)를 비교해 229편 모두 차이 0.
- 시험 3편: 124(급증 글, `# 제목` 줄 사라짐), 5585(목록 2·번호 목록 3), 5480(목록 2·번호 1). 모바일·데스크톱 확인 후 전체.
- 수정일은 바뀐다(제목·주소는 안 건드림). 계산기 페이지(/tools/)는 페이지라 대상 밖.

## 3·4. 스니펫 id 23
- 내용: `design-kit/out/snippet-apply.php` = `snippet.php`(글에서만 CSS·JS: 데스크톱 첫 화면 줄임, 표 가로 스크롤+안내, FAQ 접기) + 아래 둘.
  - 글 끝(`the_content`, 메인 쿼리의 글 화면만): 주제의 대표 계산기 CTA(그 계산기 링크가 이미 본문에 있으면 생략) + «다음에 읽을 글»(같은 첫 분류의 바로 앞 글). 글별 표를 PHP 배열로 박아 둠 → 새 글엔 안 붙는다. 다시 만들려면 `node build-apply-snippet.mjs` 후 스니펫 코드 교체.
  - 구독 칸 id: `section.mg-cta`(홈 푸터) → 없으면 글 끝 `.mg-sub` 에 `id="mg-newsletter"`. 글 화면에서 `DIV.mg-sub`, 홈에서 `SECTION.mg-cta` 로 잡히는 것 확인.
- 문법: 이 PC 에 PHP 가 없어 `php-parser`(npm)로 파싱 확인 → 저장 시 Code Snippets 검사도 `code_error: null`. 켠 뒤 홈·글 2편·/tools/ 모두 200.
- 화면 확인(글 5480): 데스크톱 첫 문단 위치 509px(전 670~1374px), 모바일 표 가로 스크롤+«표를 옆으로 밀면…» 안내, FAQ 접기 3개, 글 끝 카드.
- 기존 스니펫 1~22 는 그대로(변경 전 목록 `D:/Backups/mungge-backup-1220 (원본 D:/Temp 사본)/_snippets-before.json`).

## 전후 스크린샷
- 전: `D:/park/YD_Claude_RND/ai-revenue-blog/design-kit/shots/before-*.jpg` (38번)
- 후: 같은 폴더 `applied-t5585-m.png`(목록), `applied-t5480-d.png`(데스크톱 목록), `applied-after-top-d.png`(첫 화면), `applied-after-table-m.png`(모바일 표), `applied-after-end-m.png`(글 끝 CTA·다음 글), `applied-final124-m.png`(급증 글 첫 화면)
- 작업 중 전체: `D:/Temp/mungge-apply-1220/shots/`

## 되돌리는 법
- 화면 꾸밈·CTA·구독 id: 관리자 → 스니펫 → id 23 끄기(즉시 원복).
- 글 본문: 백업 `D:/Backups/mungge-backup-1220 (원본 D:/Temp 사본)/<id>.html`, 목록 `_list.json`.
  - 일부: `ego-browser nodejs -e "globalThis.IDS='124,5585'; await import('file:///D:/Backups/mungge-backup-1220 (원본 D:/Temp 사본)/restore.mjs')"`
  - 전부: `IDS` 를 빼고 실행 → 표시가 있는 글만 백업 원문으로 되돌림(content 만, 제목·주소 그대로).
  - 같은 스크립트가 `ai-revenue-blog/design-kit/apply/restore.mjs` 에도 있음.
- ⚠ 백업은 D:/Temp 라 정리되면 사라진다. 오래 둘 거면 옮길 것.

## 남은 것
- 발행 스크립트 패치(키트 1번, `patches/publish-wordpress.md-blocks.patch`)는 이번 범위 밖 → 다음 새 글은 여전히 «- » 문단으로 나갈 수 있다. 나가면 `applyFix` 로 다시 고치면 됨(멱등).
- 계산기 CTA 는 규칙표에 걸린 24편만. 새 글엔 CTA·다음 글 카드가 안 붙으니 37번 `appendMoneyBlock` 쪽이 맡거나 스니펫을 다시 만들어야 함.
- CSS 를 기존 `wp-chart-css.css` 에 합칠지는 며칠 지켜본 뒤.
- 글 끝 영어 «Similar Posts» 등(38번 10번)은 테마 설정이라 손대지 않음.

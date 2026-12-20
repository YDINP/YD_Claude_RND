# 43 - 글·Threads 생성기 패치 적용 (2026-12-20, 반영 레인 i1)

g1(38번)·37번·g4(41번) 패치를 적용했다. WP·Threads 에 새 글은 올리지 않았다.

## 1. 적용한 곳

| 저장소 | 커밋 | push | 비고 |
|---|---|---|---|
| `D:/park/YD_Claude_RND/ai-revenue-blog` | `26329fc` | 함(master) | 앞의 미push 커밋 `d7d42fa`(tools-news)도 함께 올라감. Vercel 자동 배포 성공 |
| `D:/Projects/Ben_Claude/ai-revenue-blog` | pull 로 `26329fc` | - | 매일 TF 글을 만드는 사본 |
| `D:/Projects/Ben_Claude/life-revenue-blog` | `2cff31c` | **안 함** | 매일 생활·재테크 글을 만드는 사본. 허락된 push 범위 밖이라 로컬 커밋만(발행은 로컬 파일을 쓰므로 바로 적용) |
| `D:/Projects/Ben_Claude` | `6091932b` | 함(main) | threads-* 만. 미push 였던 이전 커밋 47개도 함께 올라감 |

### 글 생성기 (다음 발행부터)
- 제목·키워드에 맞는 계산기 링크를 본문 끝에 넣고, 본문에서 1번 언급하게 함. 뉴스레터 안내 한 줄, 시즌 한 줄.
- 금융 글(finance 카테고리 또는 금융 규칙)은 쿠팡 카드·검색 링크·«수익 극대화» 지시를 모두 끔.
- 쿠팡 상품 매칭 정규식 버그 수정. 생활 글에 쿠팡 카드가 전보다 잘 붙을 수 있다.
- 발행기: 목록과 `#` 제목을 HTML 로 바꿈(`scripts/md-blocks.mjs`). 제목 바로 아래 목록, 굵게로 시작하는 문단 뒤 목록도 처리.

패치 초안에서 바꾼 점:
- **life-revenue-blog 에도 옮김**(원래 패치에는 ai-revenue-blog 만 있었음).
- 뉴스레터 링크 `#mg-newsletter` 는 글 화면에 대상이 없어 뺐다. 사이트 스크립트가 글 끝에 붙이는 구독 칸을 말로 가리킨다.
- 본문에만 스친 낱말로는 계산기를 붙이지 않는다(제목·키워드만 봄).

### Threads
- `api`: 발행 전 선점(`publishing`), 주제 태그, 예약 칸 7·12·21시.
- `threads-gen-run.mjs`: 훅 틀 프롬프트, 수익 우선 소재(계산기·시즌·숫자형), 하루 2건.
- 예약 칸 돌리기(추가): 하루 2건을 «다음 빈 칸»에만 넣으면 12시가 영영 비어서, 날짜에 따라 (21,7)·(21,12)·(7,12)를 돌린다.
- 1위 글 후속 3편: `automation/threads-followups.json`(12/23·12/27·12/31, 2027-01-03 자동 끝). 하루 몫 2건 중 1칸을 쓴다. 후속 글만 겹침 기준 0.15 → 0.3(0.15 로는 3번 다 걸렸다).
- 자동 답글(`threads-engage-run.mjs`): 경험담·가짜 개인사 금지 문장 + «나도·작년에·해봤» 류가 든 초안은 코드로 버림. 기존의 «정보를 주지 마라» 규칙은 남겼다(안내형 답글이 삭제된 적이 있어서). 그래서 답글은 «원글 내용에 대한 말 또는 질문»이 된다.

### 작업 스케줄러
| 작업 | 변경 |
|---|---|
| `BenClaude-ThreadsTick` (새로) | 07:01·12:01·21:01 에 `threads-publish-tick.mjs`. 놓치면 켜질 때 실행 |
| `BenClaude-ThreadsPost` | `--count 1` → `--count 2`. 18:00 그대로. 초안·예약만 하므로 발행 작업과 안 겹친다 |

GitHub Actions `threads-cron.yml` 은 그대로 두었다(예비). 선점이 있어 겹쳐도 두 번 올라가지 않는다.

### 죽은 git 잠금 2개
`ai-revenue-blog/.git/index.lock`(12/16), `life-revenue-blog/.git/index.lock`(12/17) — 0바이트, 해당 작업 프로세스 없음. `index.lock.stale-날짜` 로 이름만 바꿨다.

## 2. 시험 결과
| 시험 | 결과 |
|---|---|
| `node --check` (바꾼 파일) | 통과. `scripts/upgrade-posts.mjs` 는 원래 문법 오류가 있고 이번에 건드리지 않음 |
| `design-kit/test.mjs`, `threads-reply-clean.test.mjs` | 통과 |
| 생성기 2개, 가짜 LLM 응답으로 끝까지 실행 후 발행기 HTML 변환 4편 | `<ul>`·`<ol>` 있음, «- » 문단 0, 계산기 링크 1~3, CTA 1, 금융 2편 쿠팡 0, 생활 2편 검색 링크 2 |
| Threads 생성 `--dry` (실제 LLM, 저장 안 함) | 2건 100점, 후속 1건 100점 |
| 발행 틱(직접·작업 스케줄러) | HTTP 200, 오류 0, 발행 0건(예약된 글 없음) |

확인 못 한 것: 실제 WP 발행 화면, 실제 Threads 발행·주제 태그, 자동 답글 새 프롬프트의 실제 출력.

## 3. 되돌리는 법
```bash
# 블로그(배포까지 원복)
cd D:/park/YD_Claude_RND/ai-revenue-blog && git revert 26329fc && git push origin HEAD:master
cd D:/Projects/Ben_Claude/ai-revenue-blog && git pull --ff-only
cd ../life-revenue-blog && git revert 2cff31c
cd .. && git revert 6091932b && git push     # 블로그보다 먼저 되돌릴 것(수익 규칙 import)
```
```powershell
Unregister-ScheduledTask BenClaude-ThreadsTick -Confirm:$false
Register-ScheduledTask -TaskName BenClaude-ThreadsPost -Force -Xml (Get-Content D:\Projects\Ben_Claude\.logs\task-backup-20261220\BenClaude-ThreadsPost.xml -Raw)
```
후속 글만 끄기: `threads-followups.json` 의 `items` 를 비운다.

## 4. 남은 것
1. **네이버 백링크**(«계산기가 있으면 계산기, 없으면 뭉게 관련 글»): `naver-*` 파일이라 손대지 않았다. 네이버 담당 레인이 `pickKit(제목)`(`life-revenue-blog/scripts/money-rules.mjs`)의 `calcs[0].url` 을 백링크로 쓰면 된다.
2. life-revenue-blog push 여부.
3. 2주 뒤(1/3) Threads 조회수로 시각·후속 글 판정: 500회 넘는 글 수, `threads / social` 주간 세션(기준 143).
4. 참고: 내 글 공감글 프롬프트(`SYSTEM_EMPATHY`)도 «내 얘기로 쓴다»라 지어낸 경험담이 나올 수 있다. 지금 정기 실행에는 안 들어간다.
5. 기존 230편 마크업 고치기(38번 7절)는 이번 범위가 아니다.

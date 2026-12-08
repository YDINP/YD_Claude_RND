<!-- tab: TimeBucks 오퍼 -->
# TimeBucks·PrizeRebel·ySense 안드로이드 게임 오퍼 조사·연결 ({MD})

사용자(12/9 00:05): "아까 찾은 리워드 리스트들 구글 로그인 크롬에 있을텐데". 9301 크롬(contest 프로필)에 TimeBucks·PrizeRebel(Google 가입)·ySense 가 로그인돼 있다. 태블릿에 따로 로그인하지 않고, **PC 에서 오퍼를 열어 나온 추적 링크를 태블릿에서 열어 설치**하는 방식(Freecash 와 같은 리퍼러 귀속)이 되는지 확인하고, 할 만한 오퍼를 고른다.

## 할 일
1. `ssalmeok/rewards/offers-compare.md` 를 먼저 읽는다. TimeBucks Games 탭 안드로이드 오퍼(Sushi Parade ≈$200, Rocket Hit ≈$205 등)와 테이스티 트레블($280, iOS 표시 — 안드로이드판 있는지) 상세: 마일스톤별 금액·기한·조건(결제 필요 여부), 「Android」 표시.
2. PrizeRebel·ySense 오퍼월의 안드로이드 게임 중 Freecash 에 없는 것 상위 5개(무과금 가능, 기한 넉넉, 큰 금액).
3. **귀속 방식 확인**: 오퍼 「Start/Play」 버튼이 주는 링크(클릭 추적 URL)를 PC 에서 **열지 말고** href 만 읽어 기록할 수 있는지, 그 링크가 기기 확인(UA)을 요구하는지, 오퍼월 도움말에 «같은 기기에서 클릭해야 함» 같은 조건이 있는지. 링크를 태블릿 Chrome 에서 여는 일은 태블릿 세션이 한다 — 이 워커는 클릭·설치하지 않는다.
4. 태블릿에 이미 깔린 게임(XP Hero·Mystery Town·Disney Solitaire·갓깨비·기적의 검·고양이 마법학교·Wood Block Jam·Woodoku·레전드 오브 슬라임)은 제외.

## 규칙
- 9301 크롬 CDP, 새 탭 → 끝나면 닫기. 오퍼 클릭·설치·결제 금지(href 읽기만). 기존 탭 건드리지 않기. 개인정보 출력 금지.
- UA 위장 금지. PC 에서 안드로이드 목록이 안 보이면 그 사실을 적는다.

## 산출물
`ssalmeok/rewards/offers-tb.md`: 표 — 게임 | 오퍼월 | 최대(≈원, $1=1,400) | 마일스톤·기한 | 무과금? | 추적 링크 확보 여부 | 비고. 맨 위 «태블릿에 붙일 1순위 2개»와 귀속 방식 결론(태블릿 로그인 필요/불필요). 추적 URL 자체는 파일에 쓰지 말고 `D:/Temp/ssalmeok-ops/tb-links.txt`(저장소 밖)에.
커밋하지 않는다. worker_done 은 RULES 형식.

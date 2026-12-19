# HARU TRIP (하루트립)

로그인 없이 **10초 만에** 일자별 여행 동선과 예상 경비, 짐 싸기 체크리스트를 짜주는 정적 웹앱(PWA)입니다.

- **라이브**: https://kangdongyoen.github.io/haru-trip/
- **브랜드**: HARU TRIP · HARU PRESS
- **기술**: 순수 HTML/CSS/JS (프레임워크·빌드 도구·외부 API 없음) + PWA(manifest, service worker)

## 주요 기능

1. **도시 프리셋 6곳**: 도쿄, 오사카, 다낭, 제주, 방콕, 파리
   - 도시마다 7개 코스(도착 + 테마 5 + 출국) × 4개 타임슬롯(오전·점심·오후·저녁) = 28개 일정 항목
   - 2026년 12월 공개 정보 기준의 대표 명소, 이동 팁, 식사·입장 요금을 담았습니다.
2. **맞춤 조건**: 여행 기간 1~7일, 동행(혼자·커플·친구·아이 동반·부모님 동반), 스타일(휴양·맛집·가성비·액티비티), 1인 예산
   - **📅 달력 날짜 범위 선택기 (v1.1.3)**: 기존 1~7일 칩과 함께, 일~토 요일 헤더·월 이동 `<` `>` 버튼·오늘 이전 비활성화가 있는 달력 표에서 **출발일과 귀국일을 직접 클릭**해 범위(`start` / `in-range` / `end`)를 고릅니다. 날짜를 고르면 `YYYY.MM.DD(요일) ~ YYYY.MM.DD(요일) · N박 M일`이 자동 계산되어 표시되고, 빠른 박수 칩(당일·1박 2일~6박 7일)이나 1~7일 칩과 양방향으로 연동됩니다(최대 7일·6박, 같은 날짜 두 번이면 당일).
   - 출발일을 고른 뒤 일정을 만들면 **Day 1, Day 2… 헤더와 카톡 요약**에 `12/24(목)` 같은 실제 날짜·요일이 붙고, 공유 URL에 `start=YYYY-MM-DD`가 함께 담겨 새로고침·공유 후에도 달력 선택이 복원됩니다.
3. **일자별 타임라인 자동 편성**
   - 도착일은 고정, 출국일은 마지막 날(3일 이상)에 배치, 가운데 코스는 스타일·동행 점수로 고릅니다.
4. **편집**: 드래그 또는 ↑ ↓ 버튼 순서 변경, ✕ 삭제, 일차별 항목 직접 추가(시간대·분류·1인 경비·지역·메모)
5. **예상 경비 자동 합산**: 항공, 숙소, 식비, 교통, 입장권·액티비티, 쇼핑·기타 6개 카테고리
   - 항목 삭제·추가·편집 시 즉시 다시 계산하고 예산 대비 여유/초과를 표시합니다.
6. **짐 싸기 체크리스트**: 도시·기간·동행·스타일에 따라 자동 생성, 체크 상태는 `localStorage`에 자동 저장
7. **공유 URL**: `?dest=tokyo&days=4&who=couple&style=food&budget=1200000` (달력으로 날짜를 고르면 `&start=2026-12-24` 추가)
   - 편집한 일정은 `&p=`에 압축 인코딩되어 다른 기기에서 열어도 그대로 복원됩니다.
8. **인쇄 / PDF 저장**: `@media print` 전용 깔끔한 A4 레이아웃, 버튼은 `window.print()` 호출
9. **수익 전환 카드**: `js/config.js`의 `CONFIG.links`에 있는 실제 라이브 링크 4개로 연결합니다. HARU PRESS 무료 AI 프롬프트 아카이브, 무료 맛보기 키트($0), 크몽 5호 업무 자동화 세팅, Gumroad AI Solopreneur Kit($29). 비활성 "준비 중" 버튼은 없습니다.
10. **PWA**: `manifest.webmanifest`, `sw.js`, 아이콘 192/512/maskable, apple-touch-icon
11. **📍 현지 추천 숙소 · 맛집 실시간 정보 (v1.1.2)**: 일정 결과 화면에 도시별 **숙소 3곳 + 맛집 3곳** 탭 카드를 보여줍니다.
    - Cloudflare Worker(`https://haru-trip-places.rkdms0637.workers.dev`)의 `/places/search` (Google Places API New 프록시)를 호출해 이름, 별점 `★4.6 (1,234)`, 영업 중/영업 종료, 가격대, 주소, `구글지도 보기`, 사진 썸네일, 하단 `정보 제공: Google`을 표시합니다.
    - 일정을 만들면 백그라운드로 `/health`의 `places_configured`·`quota.remaining`을 확인한 뒤 `/places/search`를 조회하고, 사용자가 **`숙소/맛집 불러오기`** 버튼을 누르면 즉시 다시 확인합니다.
    - Worker 시크릿 `PLACES_API_KEY`가 아직 없거나(500 `server_not_configured`), 일일 한도를 다 썼거나(429 `daily_quota_exceeded`), 네트워크 오류가 나면 **콘솔 오류나 빈 화면 없이** `js/data-places.js`의 도시별 기본 추천 숙소 3곳·맛집 3곳(지역·가격대·한 줄 팁·구글지도 검색 링크)을 폴백으로 보여줍니다. 키를 Worker 시크릿에 넣으면 프론트 코드 수정 없이 자동으로 실시간 Google 데이터로 전환됩니다.
    - 직접 입력 도시는 권역(국내·근거리·장거리) 프리셋으로 도시명을 채워 3+3곳을 보여줍니다. 이 섹션은 인쇄(PDF)에서는 제외됩니다.

## 폴더 구조

```
index.html              랜딩 · 조건 입력 폼 · 결과 컨테이너
css/style.css           전체 스타일 + 반응형(390px) + 인쇄 스타일
js/config.js            브랜드 · 전환 링크(CONFIG.links)
js/data-cities.js       도시 6곳 데이터(코스 7개 × 4타임슬롯, 숙소/항공 기준 단가, 체크리스트)
js/planner.js           일정 편성·경비 합산·체크리스트·공유 URL 인코딩·날짜 범위 계산(순수 로직)
js/data-places.js       도시 20곳 기본 추천 숙소·맛집 3곳씩 + 검색 좌표, 실시간 카드 포맷 헬퍼
js/app.js               화면 렌더링 · 편집(드래그/버튼/추가/삭제) · localStorage · 공유/인쇄 · 숙소·맛집 섹션
manifest.webmanifest    PWA 매니페스트
sw.js                   서비스 워커(앱 셸 캐시)
icons/                  PWA·파비콘 아이콘
tools/make_icons.py     아이콘 생성 스크립트(Pillow)
tests/run_unit_tests.py 단위 테스트(QuickJS로 js 코어 실행)
tests/e2e_playwright.py 라이브/로컬 Playwright E2E(데스크톱 1440 + 모바일 390)
evidence/               QA 리포트·E2E 결과 JSON·스크린샷·인쇄 PDF
```

## 전환 링크 바꾸기

`js/config.js`의 `CONFIG.links` 한 곳만 바꾸면 두 전환 카드에 바로 반영됩니다.

- `archive`: HARU PRESS 무료 AI 프롬프트 아카이브 (https://kangdongyoen.github.io/harupress-archive/)
- `freeKit`: 무료 AI 맛보기 키트 ($0, https://3948226864941.gumroad.com/l/ai-starter-kit-free-kr)
- `kmong5`: 크몽 5호 업무 자동화 세팅 (https://kmong.com/gig/931224)
- `automationKit`: AI Solopreneur Kit ($29, https://3948226864941.gumroad.com/l/ai-solopreneur-kit)

## 테스트

```bash
# 1) 단위 테스트 (QuickJS + Python)
python3 tests/run_unit_tests.py

# 2) 로컬 E2E (내부에서 임시 HTTP 서버 기동, Playwright Chromium 필요)
python3 tests/e2e_playwright.py

# 3) 라이브 E2E (GitHub Pages 배포 후)
BASE_URL=https://kangdongyoen.github.io/haru-trip/ python3 tests/e2e_playwright.py --live
```

## 데이터 기준과 한계

- 요금·입장료·운영시간은 **2026년 12월 공개 정보 기준 참고값**입니다. 환율·시즌·현지 정책에 따라 달라질 수 있어 현장·공식 사이트 재확인을 안내합니다.
- 확인한 주요 요금 예: 도쿄 스카이트리 1,800엔부터, 시부야 스카이 2,700엔(15시 이전), 팀랩 플래닛 3,800엔부터, 오사카성 1,200엔(2025년 4월 인상), USJ 1일권 8,400엔부터, 다낭 바나힐 1,000,000동, 호이안 통합권 120,000동, 제주 성산일출봉 5,000원, 방콕 왕궁 500바트·왓포 300바트·왓아룬 200바트, 파리 루브르 비EEA 32유로·에펠탑 2층 23.50유로.
- 항공·숙소·식비·교통은 도시별 기준 단가로 계산한 **예상치**이며 실제 예약 가격이 아닙니다.
- 현지 추천 숙소·맛집 섹션의 실시간 평점·영업시간·사진은 Google Places API(New) 기준입니다. Worker 시크릿이 설정되기 전에는 `js/data-places.js`의 도시별 기본 추천(참고 가격대·팁)이 폴백으로 표시되며, 실제 예약 전 지도·공식 사이트에서 최신 정보를 확인해야 합니다.
- 예약·결제 기능은 없습니다. 로그인 없이 브라우저 안에서만 동작하고 입력 내용은 서버로 전송되지 않습니다. 일정 조건이 아닌 도시명만 Worker 검색어로 전송됩니다.

## 라이선스

© 2026 HARU TRIP · HARU PRESS

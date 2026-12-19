# HARU TRIP v1.1.3 · 달력 날짜 범위 선택기 QA 증빙

- **작성**: 2026-12-19
- **버전**: 1.1.3 (`work/trip-planner`, `kangdongyoen/haru-trip` main, commit `fcc2e29` + 증빙 갱신 커밋)
- **라이브**: https://kangdongyoen.github.io/haru-trip/
- **브랜드 검사**: `루센트`·`명성`·`LUCENT`·`인테리어` 0건, `—`·`–`·`──` 0건 (사이트 파일 11종 + 라이브 렌더링 본문 + 인쇄 PDF)

## 1. 결과 요약

| 항목 | 결과 |
|---|---|
| 단위 테스트 `tests/run_unit_tests.py` (QuickJS) | **76 / 76 PASS** (`unit_test_output.txt`) |
| 로컬 E2E `tests/e2e_playwright.py` (Worker 모의 고정) | **150 / 150 PASS** (`e2e_results_local.json`) |
| 라이브 E2E `BASE_URL=https://kangdongyoen.github.io/haru-trip/ python3 tests/e2e_playwright.py --live` | **144 / 144 PASS** (`e2e_results_live.json`) |
| 라이브 페이지 콘솔·페이지 오류 | 데스크톱 0건 · 모바일 390px 0건 |
| 라이브 브라우저 확인 (browser 도구) | v1.1.3 · 달력 범위 복원 · 실시간 Google Places 카드 3+3 (`status: ready`, `configured: true`) · 가로 넘침 0 · `browser_close` 완료 |

## 2. 구현 내용

1. **달력 표 UI (`index.html`, `css/style.css`, `js/app.js`)**
   - `여행 날짜 (달력에서 출발일·귀국일 선택)` 블록: 일~토 요일 헤더, 월 이동 `<` `>` 버튼(`#cal-prev`, `#cal-next`), 오늘 이전 날짜 `disabled`(지난 달로 이동 불가), 오늘 표시(`is-today`).
   - 날짜 클릭 흐름: 첫 클릭 = 출발일(`start`), 두 번째 클릭 = 귀국일(`end`), 사이는 `in-range` 하이라이트. 늦은 날짜를 먼저 누르면 자동 정렬, 같은 날짜를 두 번 누르면 당일(`당일` 태그, 0박 1일).
   - 범위 요약 `#date-summary`: `YYYY.MM.DD(요일) ~ YYYY.MM.DD(요일) · N박 M일` 자동 계산(예: `2026.12.24(목) ~ 2026.12.27(일) · 3박 4일`).
   - 최대 일수는 기존 최대인 **7일(6박)** 유지. 6박을 넘는 두 번째 클릭은 7일로 보정하고 `달력에서는 최대 7일(6박)까지 선택할 수 있어요` 토스트 표시.
   - **양방향 연동**: 빠른 박수 칩(`당일`, `1박 2일` ~ `6박 7일`, `#nights-group`)을 누르면 출발일(없으면 오늘) 기준으로 귀국일을 자동 계산. 기존 `며칠` 칩(`#days-group`, 1일~7일)을 누르면 출발일 기준으로 귀국일이 자동 연장/축소. 달력에서 날짜를 고르면 `며칠` 칩과 박수 칩의 선택 상태도 함께 바뀝니다.
2. **일정표·요약·카톡·공유 URL 연동 (`js/planner.js`, `js/app.js`)**
   - `TripCore` 날짜 유틸: `isValidDateStr`, `addDays`, `diffDays`, `weekdayKo`, `formatDotDate`, `formatShortDate`, `rangeSummary`, `dayDateLabel`, `todayStr`, `clampRangeDays`, `MAX_DAYS = 7` (UTC 기준 순수 계산).
   - 상태·URL에 `startDate` 추가(`start=YYYY-MM-DD`). 새로고침·공유 링크로 열어도 달력의 `start`/`in-range`/`end`와 날짜 헤더가 복원됩니다.
   - 일정표 `Day 1~N` 헤더에 실제 날짜·요일 칩 표시(예: `DAY 1` + `12/24(목)`), 요약 보딩패스에 `📅 2026.12.24(목) ~ 2026.12.27(일) · 3박 4일` 메타 추가.
   - 카톡 요약 복사: 날짜 범위 줄 + `DAY 1 · 12/24(목) · {제목}` 형식. 날짜를 고르지 않으면 기존 형식 그대로.
3. **버전·캐시**: `js/config.js` `version: '1.1.3'`, `sw.js` 캐시 `haru-trip-v1.1.3` + 자산 쿼리 `?v=1.1.3`, `manifest.webmanifest` `version: 1.1.3`, `index.html` 자산 `?v=1.1.3`.
4. **테스트 추가**
   - 단위 13건: 날짜 검증·요일/형식·연도 넘김/윤년 덧셈·박수 차이·범위 요약·최대 7일 보정·Day 라벨·todayStr·state/URL 왕복·잘못된 start 무시.
   - E2E 28건(로컬 150, 라이브 144): 요일 헤더 7열, 이번 달 일수, 지난 날짜 비활성·이번 달에서 `<` 비활성, 월 이동, start/in-range/end 하이라이트, 3박 4일 계산, 칩 양방향 동기화, 빠른 박수 칩, `며칠` 칩 연장, 역순 클릭 정렬, 7일 초과 보정+토스트, 같은 날짜 두 번(당일), 일정 생성·URL `start=`·Day 헤더 날짜·요약 날짜·카톡 요약·새로고침 복원, 모바일 390px 가로 넘침 0·달력 터치 선택·결과 날짜 헤더.

## 3. 라이브 검증 상세

- 라이브 URL `https://kangdongyoen.github.io/haru-trip/?dest=tokyo&days=4&who=couple&style=food&budget=1200000&start=2026-12-24` 열어 확인:
  - `window.HaruTrip.version` = `1.1.3`, `getDateRange()` = `2026-12-24` ~ `2026-12-27` · `3박 4일`
  - Day 헤더 날짜: `12/24(목)`, `12/25(금)`, `12/26(토)`, `12/27(일)`
  - 달력: `24` 버튼 `출발`(pressed), `27` 버튼 `귀국`(pressed), 1~18일 전부 비활성, `<` 버튼 비활성
  - 실시간 Google Places: `getPlaces()` = `status: ready`, `configured: true`, `live: { lodging: 3, food: 3 }`, `place-card[data-place-source="google"]` 6장(예: `Hamacho Hotel ★4.5 (1,143)`, `호텔 로즈가든 신주쿠 ★4.0 (1,622)`, `호텔 토마리야 우에노 ★4.5 (668)`), 상태 배지 `실시간 Google 정보`
  - 가로 넘침 `scrollWidth - innerWidth = -15` (없음), 콘솔·페이지 오류 0건(라이브 E2E 리스너 기준)
  - Worker `/health`: `places_configured: true`, 잔여 한도 13/30 (검증 후)
- 브라우저 도구 세션은 확인 후 `browser_close` 완료.

## 4. 증빙 파일

- `18_desktop_calendar.png`: 데스크톱 달력 범위 선택(2026.12.22~25, 3박 4일, `start`·`in-range`·`end` 하이라이트)
- `19a_desktop_summary_dates.png`: 요약 보딩패스 날짜 범위 + Day 1 날짜 칩
- `19_desktop_result_dates.png`: 일정표 Day 헤더 날짜 칩
- `20_mobile390_calendar.png`: 모바일 390px 달력(가로 넘침 없음)
- `21a_mobile390_summary_dates.png`, `21_mobile390_result_dates.png`: 모바일 결과 날짜 표시
- `22_live_v1.1.3_browser.png`: 라이브 페이지 browser 도구 캡처
- `e2e_results_local.json`(150/150), `e2e_results_live.json`(144/144), `unit_test_output.txt`(76/76)

## 5. 참고·남은 일

- 달력 최대 범위는 기존 최대 일수(7일·6박)에 맞췄습니다. 도시 데이터가 7일 기준 코스(도착 + 테마 5 + 출국)라 8일 이상은 별도 데이터 확장이 필요합니다.
- `start` 파라미터가 없는 기존 공유 URL은 예전과 동일하게 날짜 없이 동작합니다(하위 호환).

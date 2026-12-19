# HARU TRIP v1.1.2 · 현지 추천 숙소·맛집 실시간 정보 QA 증빙

- **작성**: 2026-12-19
- **버전**: 1.1.2 (`work/trip-planner`, `kangdongyoen/haru-trip` main)
- **라이브**: https://kangdongyoen.github.io/haru-trip/
- **연동 Worker**: https://haru-trip-places.rkdms0637.workers.dev (v1.0.2, `work/haru-trip-places/worker.js`)
- **브랜드 검사**: `루센트`·`명성`·`LUCENT`·`인테리어` 0건, `—`·`–`·`──` 0건 (사이트 파일 11종 + 라이브 렌더링 본문 + 인쇄 PDF)

## 1. 결과 요약

| 항목 | 결과 |
|---|---|
| 단위 테스트 `tests/run_unit_tests.py` (QuickJS) | **63 / 63 PASS** (`unit_test_output.txt`) |
| 로컬 E2E `tests/e2e_playwright.py` (Worker 모의 고정) | **122 / 122 PASS** (`e2e_results_local.json`) |
| 라이브 E2E `BASE_URL=https://kangdongyoen.github.io/haru-trip/ python3 tests/e2e_playwright.py --live` | **116 / 116 PASS** (`e2e_results_live.json`) |
| 라이브 페이지 콘솔·페이지 오류 | 데스크톱 0건 · 모바일 390px 0건 |
| 라이브 브라우저 확인 (browser 도구) | v1.1.2 · 섹션 표시 · 숙소 3 + 맛집 3 폴백 카드 · 가로 넘침 0 · `browser_close` 완료 |

## 2. 구현 내용

1. **`js/config.js`**: `version: '1.1.2'`, `placesApiBase: 'https://haru-trip-places.rkdms0637.workers.dev'`.
2. **결과 화면 섹션**: `📍 현지 추천 숙소 · 맛집 실시간 정보` (일자별 일정 아래, 예상 경비 위, 인쇄에서는 제외)
   - 탭: `🏨 숙소 3곳` / `🍽️ 맛집 3곳`, 버튼: `숙소/맛집 불러오기`, 상태 배지 `기본 추천 가이드` / `실시간 확인 중` / `실시간 Google 정보`
   - 실시간 카드: 이름, `★4.6 (1,234)`, `영업 중`·`영업 종료`·`영업시간 확인 필요`·`폐업`, 가격대(`₩ 가성비`~`₩₩₩₩ 프리미엄`), 주소, `구글지도 보기`, 사진 썸네일(`/places/photo?w=400&name=...`, 실패 시 엠블럼 폴백), 하단 `정보 제공: Google`
   - 폴백 카드: 도시별 기본 추천 3곳의 이름·지역·참고 가격대·한 줄 팁·`구글지도 보기`(구글지도 검색 URL), 하단 `실시간 정보 출처: Google`
3. **호출 흐름(콘솔 오류 0건 설계)**
   - 일정 생성 시 백그라운드로 `/health` 확인 → `places_configured === true`이고 `quota.remaining > 0`일 때만 `/places/search?q={도시} 호텔|맛집&limit=3&lang=ko&lat&lng` 2회 호출
   - 키 미설정(`server_not_configured`)이면 `/places/search`를 부르지 않아 500 콘솔 오류 없이 폴백 표시
   - `quota.remaining === 0`이면 429를 부르지 않고 폴백, `remaining === 1`이면 숙소만 조회하고 맛집은 폴백으로 채움
   - 키가 등록되면 프론트 코드 수정 없이 `/health`가 `places_configured: true`로 바뀌며 자동 실시간 전환(모의 응답 E2E로 검증)
   - `숙소/맛집 불러오기` 클릭 시 `/health`를 강제 재확인 후 조회. 미설정 상태면 "실시간 정보는 아직 준비 중이에요. 기본 추천 3곳을 보여드릴게요" 토스트와 폴백 유지
4. **`js/data-places.js`**: 도시 20곳 기본 추천 숙소 3·맛집 3(총 120개 항목) + 검색 좌표 20쌍, 직접 입력 도시용 권역(국내/근거리/장거리) 프리셋 3+3, 실시간 카드 포맷 헬퍼(`ratingText`, `openStatus`, `priceLabel`, `photoUrl`, `mapsLink`, `liveQuery`, `searchUrl`)
5. **Worker v1.0.2 보강**(`work/haru-trip-places/worker.js`, API 재배포 완료): `/health`에 `places_configured`(boolean)와 `quota: {used, limit, remaining}` 추가(키 값 비노출). 검색 엔드포인트 계약·캐싱·일일 상한 30건은 변화 없음
6. **버전·캐시**: `sw.js` 캐시 `haru-trip-v1.1.2` + `data-places.js?v=1.1.2` 앱 셸, `manifest.webmanifest` `version: 1.1.2`, `index.html` 자산 쿼리 `?v=1.1.2`

## 3. 검증 시나리오 (E2E)

- 라이브(실제 Worker v1.0.2, 현재 `places_configured:false`): 섹션 제목·탭·카드 3+3·버튼 클릭 토스트, 콘솔·페이지 오류 0
- 모의 실시간(`places_configured:true`): `/places/search` 2회 → 실시간 카드 3+3, `★4.6 (1,234)`·`영업 중`·`영업 종료`·`영업시간 확인 필요`·가격대·주소·`구글지도 보기`·사진 `<img src>`, `정보 제공: Google`, 콘솔 오류 0 (`15_desktop_places_live_mock.png`)
- 모의 한도 소진(`quota.remaining:0`): `/places/search` 요청 0건, 폴백 3+3, 한도 안내 문구, 콘솔 오류 0
- 모의 Worker 500(`server_not_configured`): 페이지 예외 0, 폴백 3+3 유지
- 모바일 390px: 다낭 폴백 3+3, 맛집 탭 전환, 가로 넘침 0 (`16_mobile390_places.png`)
- 인쇄 PDF: 숙소·맛집 섹션 `no-print` 제외, 4일 일정 6쪽 이내 유지

## 4. 증빙 파일

- `14_desktop_places_food.png`, `14b_desktop_places_lodging.png`: 로컬 폴백 카드(맛집/숙소 탭)
- `15_desktop_places_live_mock.png`: 실시간 카드 모의 렌더링
- `16_mobile390_places.png`: 모바일 390px 폴백 섹션
- `17_live_places_browser.png`: 라이브 페이지 browser 도구 캡처(도쿄 3일, 폴백)
- `e2e_results_local.json`(122/122), `e2e_results_live.json`(116/116), `unit_test_output.txt`(63/63)

## 5. 참고·남은 일

- Worker 시크릿 `PLACES_API_KEY` 등록 후 `/health`가 `places_configured:true`면 프론트는 별도 수정·재배포 없이 실시간 카드로 전환됩니다.
- `quota.remaining`이 1일 때는 숙소만 실시간, 맛집은 폴백으로 표시합니다(429 예방).
- 첫 로드에서 이전 캐시된 `/health` 응답을 받은 경우 60초 내 재확인 또는 버튼 클릭 시 최신 `quota`가 반영됩니다.

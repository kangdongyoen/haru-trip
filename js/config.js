/* HARU TRIP 전환 링크 설정
   제휴 링크가 생기면 아래 null 자리에 실제 URL만 넣으면 사이트 카드가 자동으로 링크로 바뀝니다.
   준비되지 않은 링크는 가짜 주소 없이 "준비 중" 상태로 안전하게 안내됩니다. */
(function (global) {
  'use strict';

  var CONFIG = {
    brand: 'HARU TRIP',
    brandKo: '하루트립',
    version: '1.0.0',
    siteUrl: 'https://kangdongyoen.github.io/haru-trip/',
    links: {
      /* 실제 오픈된 HARU PRESS 무료 AI 프롬프트 아카이브 (검증 완료) */
      archive: 'https://kangdongyoen.github.io/harupress-archive/',
      /* 선택: 추후 검로드·크몽 여행 가이드북 상품 URL (미등록 상태라 null 유지) */
      travelGuide: null,
      /* 선택: 제휴(어필리에이트) 링크 자리. 확정된 파트너가 생기면 URL 입력 */
      flightAffiliate: null,
      hotelAffiliate: null,
      tourAffiliate: null,
      /* 선택: 무료 AI 맛보기 키트 (HARU PRESS 검로드, $0 공개 확인) */
      freeKit: 'https://3948226864941.gumroad.com/l/ai-starter-kit-free-kr'
    }
  };

  global.HARU_TRIP_CONFIG = CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);

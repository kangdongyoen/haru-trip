/* HARU TRIP 전환 링크 설정
   실제로 열려 있는 HARU PRESS 페이지와 상품만 연결합니다. */
(function (global) {
  'use strict';

  var CONFIG = {
    brand: 'HARU TRIP',
    brandKo: '하루트립',
    version: '1.1.3',
    siteUrl: 'https://kangdongyoen.github.io/haru-trip/',
    /* Cloudflare Worker: Google Places API(New) 프록시 (키는 Worker 시크릿에만 보관) */
    placesApiBase: 'https://haru-trip-places.rkdms0637.workers.dev',
    links: {
      /* HARU PRESS 무료 AI 프롬프트 아카이브 (프롬프트 50개, 로그인 없음) */
      archive: 'https://kangdongyoen.github.io/harupress-archive/',
      /* 무료 AI 맛보기 키트 (Gumroad, $0) */
      freeKit: 'https://3948226864941.gumroad.com/l/ai-starter-kit-free-kr',
      /* 크몽 5호 업무 자동화 세팅 (판매 중) */
      kmong5: 'https://kmong.com/gig/931224',
      /* AI Solopreneur Automation Kit (Gumroad, $29) */
      automationKit: 'https://3948226864941.gumroad.com/l/ai-solopreneur-kit'
    }
  };

  global.HARU_TRIP_CONFIG = CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);

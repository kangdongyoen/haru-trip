/* HARU TRIP 도시별 기본 추천 숙소·맛집 가이드 + 실시간(Google Places) 검색 보조
   실시간 API를 아직 불러오지 못할 때(키 미설정·일일 한도 초과·네트워크 오류)도
   결과 화면이 텅 비지 않도록 도시별 폴백 카드 3곳씩과 지도 검색 링크를 제공한다. */
(function (global) {
  'use strict';

  /* Google Places priceLevel(enum) -> 화면 표시용 가격대 */
  var PRICE_TEXT = {
    PRICE_LEVEL_FREE: '무료',
    PRICE_LEVEL_INEXPENSIVE: '₩ 가성비',
    PRICE_LEVEL_MODERATE: '₩₩ 보통',
    PRICE_LEVEL_EXPENSIVE: '₩₩₩ 고급',
    PRICE_LEVEL_VERY_EXPENSIVE: '₩₩₩₩ 프리미엄'
  };

  /* 20개 도시 기본 추천: 숙소 3곳 + 맛집 3곳 (대표 장소·지역 중심, 가격은 참고 범위) */
  var GUIDES = {
    tokyo: {
      coords: { lat: 35.6812, lng: 139.7671 },
      lodging: [
        { name: '아만 도쿄', area: '오테마치', price: '1박 90~150만 원대', tip: '도쿄역·긴자 도보권. 조용한 오테마치라 이동이 편해요.' },
        { name: '미쓰이 가든 호텔 긴자 프리미어', area: '긴자', price: '1박 25~40만 원대', tip: '긴자역 도보 5분. 쇼핑과 미식 동선의 중심이에요.' },
        { name: '신주쿠 워싱턴 호텔', area: '신주쿠', price: '1박 12~22만 원대', tip: '신주쿠역 동쪽 출구 근처. 가성비 좋은 비즈니스 호텔이에요.' }
      ],
      food: [
        { name: '스시다이 본점', area: '츠키지', price: '1인 6,000~12,000엔', tip: '츠키지 장외시장의 대표 스시. 오픈 전 줄 서기와 현금 준비가 필수예요.' },
        { name: '아후리 에비스 본점', area: '에비스', price: '1인 1,500~2,500엔', tip: '유자소금 라멘 원조. 오후 늦은 시간대가 비교적 한산해요.' },
        { name: '이치란 라멘 신주쿠점', area: '신주쿠', price: '1인 1,200~1,800엔', tip: '1인 부스라 혼자서도 편해요. 주문은 발권기로 먼저 하세요.' }
      ]
    },
    osaka: {
      coords: { lat: 34.6937, lng: 135.5023 },
      lodging: [
        { name: '스위스호텔 난카이 오사카', area: '난바', price: '1박 25~40만 원대', tip: '난카이 난바역 직결. 간사이공항 라피트로 바로 연결돼요.' },
        { name: '호텔 닛코 오사카', area: '미나미센바', price: '1박 25~35만 원대', tip: '고층 객실에서 오사카성·도심 전망. 우메다와 난바의 중간이에요.' },
        { name: '크로스 호텔 오사카', area: '신사이바시', price: '1박 20~35만 원대', tip: '신사이바시·난바 도보권. 도톤보리 구경하기 좋아요.' }
      ],
      food: [
        { name: '이치란 도톤보리 본점', area: '도톤보리', price: '1인 1,200~1,800엔', tip: '도톤보리 한복판. 회전이 빨라 관광 중 들르기 좋아요.' },
        { name: '쿠시카츠 다루마 신세카이 본점', area: '신세카이', price: '1인 1,500~3,000엔', tip: '신세카이 명물 쿠시카츠. 소스는 두 번 찍지 않아요.' },
        { name: '타코야키 와나카 도톤보리점', area: '도톤보리', price: '1인 600~1,200엔', tip: '줄 서는 타코야키 노점. 뜨거우니 천천히 드세요.' }
      ]
    },
    danang: {
      coords: { lat: 16.0544, lng: 108.2022 },
      lodging: [
        { name: '인터컨티넨탈 다낭 선펜 브리지', area: '선짜반도', price: '1박 40~70만 원대', tip: '용다리·미케비치 접근이 좋은 리조트. 허니문·기념일에 좋아요.' },
        { name: '하얏트 리젠시 다낭 리조트 앤 스파', area: '미케비치 북측', price: '1박 35~60만 원대', tip: '전용 해변과 넓은 풀장. 아이 동반 가족에게 좋아요.' },
        { name: '풀만 다낭 비치 리조트', area: '미케비치', price: '1박 25~45만 원대', tip: '해변 바로 앞. 시내 식당가까지 도보로 갈 수 있어요.' }
      ],
      food: [
        { name: '반쎄오 바즈엉', area: '다낭 시내', price: '1인 3만~6만 동', tip: '바삭한 베트남식 크레페 반쎄오와 고기 꼬치. 인기 집이라 대기가 있어요.' },
        { name: '미꽝 1A', area: '다낭 시내', price: '1인 3만~6만 동', tip: '강황 국수 미꽝 전문점. 현지인 아침 식사로 인기예요.' },
        { name: '미케비치 해산물 거리', area: '미케비치', price: '1인 20만~40만 동대', tip: '게·새우·조개 구이를 무게로 골라 먹는 해변 식당가예요.' }
      ]
    },
    jeju: {
      coords: { lat: 33.4996, lng: 126.5312 },
      lodging: [
        { name: '롯데호텔 제주', area: '중문', price: '1박 25~45만 원대', tip: '중문 관광단지 리조트. 실내외 풀장과 쇼핑몰이 연결돼요.' },
        { name: '신라호텔 제주', area: '중문', price: '1박 35~60만 원대', tip: '중문 해변 정면. 야외 수영장과 정원이 잘 가꾸어져 있어요.' },
        { name: '호텔 해비치 제주', area: '표선', price: '1박 25~40만 원대', tip: '표선 해변 바로 앞. 성산일출봉·제주 민속촌 동선과 가까워요.' }
      ],
      food: [
        { name: '자매국수', area: '제주시', price: '1인 1만~1.3만 원대', tip: '고기국수·비빔국수로 유명한 제주시 식당. 재료 소진 시 일찍 닫아요.' },
        { name: '돈사돈', area: '제주시', price: '1인 2.5만~3.5만 원대', tip: '흑돼지 오겹살 전문점. 저녁에는 대기가 길어요.' },
        { name: '명진전복', area: '함덕', price: '1인 2만~3만 원대', tip: '전복죽·전복구이. 함덕 해변을 구경하고 들르기 좋아요.' }
      ]
    },
    bangkok: {
      coords: { lat: 13.7563, lng: 100.5018 },
      lodging: [
        { name: '만다린 오리엔탈 방콕', area: '차오프라야 강변', price: '1박 45~90만 원대', tip: '1876년 개업한 클래식 리버사이드 호텔. 셔틀 보트가 다녀요.' },
        { name: '아난타라 시암 방콕', area: '라차담리', price: '1박 30~55만 원대', tip: '시암·룸피니 공원 도보권. 태국 전통 장식과 가구가 아름다워요.' },
        { name: '시암@시암 디자인 호텔', area: '내셔널 스타디움', price: '1박 12~22만 원대', tip: 'BTS 내셔널 스타디움역 도보권. 개성 있는 디자인 호텔이에요.' }
      ],
      food: [
        { name: '팁싸마이', area: '프라나콘', price: '1인 150~300바트', tip: '팟타이 노포. 저녁에는 줄이 길어 포장도 가능해요.' },
        { name: '쏨분 씨푸드', area: '수라웡', price: '1인 600~1,200바트', tip: '커리 게살(푸팟퐁커리) 전문점. 예약하면 기다림이 짧아요.' },
        { name: '제이팻 (Jay Fai)', area: '프라나콘', price: '1인 1,000~2,000바트', tip: '미슐랭 길거리 음식으로 유명한 크랩 오믈렛. 예약과 대기 필수예요.' }
      ]
    },
    paris: {
      coords: { lat: 48.8566, lng: 2.3522 },
      lodging: [
        { name: '호텔 르 마레', area: '르마레', price: '1박 30~55만 원대', tip: '마레 지구 한복판 부티크 호텔. 노트르담·퐁피두 도보권이에요.' },
        { name: '파리 오페라 힐튼', area: '오페라', price: '1박 35~60만 원대', tip: '오페라 가르니에·갤러리 라파예트 도보권. 공항버스 정류장이 가까워요.' },
        { name: '호텔 드 루브르', area: '파리 1구', price: '1박 35~60만 원대', tip: '루브르 박물관·팔레 루아얄 바로 앞. 튀일리 정원 산책이 좋아요.' }
      ],
      food: [
        { name: '부이용 샤르티에', area: '그랑 불바르', price: '1인 20~35유로', tip: '1896년 문을 연 가성비 프랑스 고전 식당. 현금이 편해요.' },
        { name: '슈잔 (Chez Janou)', area: '마레', price: '1인 30~50유로', tip: '프로방스 요리와 초콜릿 무스. 저녁은 예약을 권장해요.' },
        { name: '카페 드 플로르', area: '생제르맹', price: '1인 15~30유로', tip: '생제르맹 대표 카페. 테라스에서 사람 구경하기 좋아요.' }
      ]
    },
    busan: {
      coords: { lat: 35.1796, lng: 129.0756 },
      lodging: [
        { name: '파크 하얏트 부산', area: '해운대', price: '1박 35~60만 원대', tip: '해운대 해변 정면. 야외 수영장에서 바다 전망을 볼 수 있어요.' },
        { name: '롯데호텔 부산', area: '서면', price: '1박 20~35만 원대', tip: '서면역·롯데백화점과 바로 연결. 쇼핑과 교통이 편해요.' },
        { name: '신라스테이 해운대', area: '해운대', price: '1박 12~22만 원대', tip: '해운대역 도보권. 가성비 좋은 비즈니스 호텔이에요.' }
      ],
      food: [
        { name: '자갈치시장', area: '자갈치', price: '1인 2만~4만 원대', tip: '활어회·해산물. 2층 식당에서 시장에서 고른 해산물을 조리해 먹어요.' },
        { name: '쌍둥이 돼지국밥', area: '서면', price: '1인 1만~1.3만 원대', tip: '서면의 오래된 돼지국밥집. 아침부터 늦은 밤까지 붐벼요.' },
        { name: '개미집 서면본점', area: '전포·서면', price: '1인 1.5만~2.5만 원대', tip: '낙지·새우 볶음으로 유명한 부산 토속 음식점이에요.' }
      ]
    },
    gyeongju: {
      coords: { lat: 35.8562, lng: 129.2247 },
      lodging: [
        { name: '라한셀렉트 경주', area: '보문단지', price: '1박 15~28만 원대', tip: '보문호 호수 전망. 경주 시내와 불국사 사이에 있어요.' },
        { name: '현대호텔 경주', area: '보문단지', price: '1박 12~22만 원대', tip: '보문단지의 오래된 리조트형 호텔. 넓은 정원이 있어요.' },
        { name: '황리단길 한옥 스테이', area: '황리단길', price: '1박 8~18만 원대', tip: '한옥 개조 게스트하우스·스테이가 모여 있어요. 미리 예약하세요.' }
      ],
      food: [
        { name: '황리단길 식당가', area: '황남동', price: '1인 1.2만~2.5만 원대', tip: '한옥 카페와 식당이 이어진 골목. 주말 저녁은 대기가 길어요.' },
        { name: '성동시장', area: '성건동', price: '1인 5천~1.5만 원대', tip: '십원빵·쌈밥·시장 먹거리. 저녁 시간대가 활기차요.' },
        { name: '황남빵 본점', area: '황남동', price: '10개들이 1.5만 원대', tip: '경주 대표 콩팥빵. 선물용 상자 포장이 가능해요.' }
      ]
    },
    gangneung: {
      coords: { lat: 37.7519, lng: 128.8761 },
      lodging: [
        { name: '세인트존스 호텔', area: '강문해변', price: '1박 18~35만 원대', tip: '해변 정면 인피니티풀. 야경이 예뻐요.' },
        { name: '씨마크 호텔', area: '정동진', price: '1박 20~35만 원대', tip: '정동진 해변 바로 앞. 일출을 객실에서 볼 수 있어요.' },
        { name: '스카이베이 호텔 경포', area: '경포해변', price: '1박 15~28만 원대', tip: '경포호와 경포해변 사이. 오션뷰 객실이 인기예요.' }
      ],
      food: [
        { name: '초당할머니 순두부', area: '초당동', price: '1인 1만~1.5만 원대', tip: '짭조름한 초당 순두부 식당. 두부조림과 순두부찌개가 함께 나와요.' },
        { name: '강릉 중앙시장', area: '중앙시장', price: '1인 5천~1.5만 원대', tip: '닭강정·오징어순대·커피까지 한 번에. 저녁까지 활기차요.' },
        { name: '안목해변 커피거리', area: '안목', price: '1인 6천~1.2만 원대', tip: '바다를 보며 커피를 마시는 카페 거리. 주말 주차가 어려워요.' }
      ]
    },
    fukuoka: {
      coords: { lat: 33.5902, lng: 130.4017 },
      lodging: [
        { name: '그랜드 하얏트 후쿠오카', area: '하카타', price: '1박 35~65만 원대', tip: '하카타역 직결 럭셔리 호텔. 공항에서 지하철로 5분이에요.' },
        { name: '하카타 오리엔탈 호텔', area: '하카타', price: '1박 15~28만 원대', tip: '하카타역 도보 1분. 캐널시티·나카스도 가까워요.' },
        { name: '하카타 캐널시티 워싱턴 호텔', area: '나카스', price: '1박 14~25만 원대', tip: '캐널시티 복합몰 안에 있어 쇼핑과 분수쇼 관람이 편해요.' }
      ],
      food: [
        { name: '이치란 라멘 하카타점', area: '하카타', price: '1인 1,000~1,600엔', tip: '돈코츠 라멘. 하카타역·나카스 주변에 점포가 많아요.' },
        { name: '나카스 야타이 거리', area: '나카스', price: '1인 1,500~3,000엔', tip: '나카스강변 포장마차. 라멘·오뎅·숯불구이를 가볍게 즐겨요.' },
        { name: '하카타 모츠나베 거리', area: '하카타역 주변', price: '1인 1,500~2,500엔', tip: '모츠나베 전문점이 하카타역·텐진 주변에 밀집해 있어요.' }
      ]
    },
    sapporo: {
      coords: { lat: 43.0618, lng: 141.3545 },
      lodging: [
        { name: 'JR 타워 호텔 닛코 삿포로', area: '삿포로역', price: '1박 18~32만 원대', tip: '삿포로역 직결. 지하상가와 버스터미널 이동이 편해요.' },
        { name: '삿포로 그랜드 호텔', area: '오도리', price: '1박 22~40만 원대', tip: '오도리 공원 맞은편. 삿포로 TV탑·스스키노 도보권이에요.' },
        { name: '호텔 몬토레 삿포로', area: '오도리', price: '1박 18~30만 원대', tip: '오도리·다누키코지 도보권. 조식 뷔페가 인기예요.' }
      ],
      food: [
        { name: '삿포로 맥주원', area: '히가시구', price: '1인 2,500~4,500엔', tip: '홋카이도 생맥주와 징기스칸. 넓은 홀이라 단체도 편해요.' },
        { name: '가류 (GARAKU)', area: '스스키노', price: '1인 1,200~1,800엔', tip: '줄 서는 스프카레 전문점. 11시 오픈 전 도착을 권장해요.' },
        { name: '다루마 본점', area: '스스키노', price: '1인 2,500~4,000엔', tip: '양고기 징기스칸 노포. 홀은 금연이고 시간제로 운영해요.' }
      ]
    },
    okinawa: {
      coords: { lat: 26.2124, lng: 127.6809 },
      lodging: [
        { name: '하얏트 리젠시 나하', area: '나하', price: '1박 30~55만 원대', tip: '국제거리·나하 공항 접근이 좋은 리조트. 오션뷰 인피니티풀이 있어요.' },
        { name: 'ANA 인터컨티넨탈 만자 비치 리조트', area: '만자모', price: '1박 35~70만 원대', tip: '만자 비치 전용 해변. 스노클링과 골프를 즐기기 좋아요.' },
        { name: '부세나 테라스', area: '온나손', price: '1박 45~90만 원대', tip: '부세나 해변의 클래식 리조트. 오키나와 중북부 이동의 거점이에요.' }
      ],
      food: [
        { name: '국제거리 (고쿠사이도리)', area: '나하', price: '1인 1,000~2,500엔', tip: '나하 대표 상점가. 오키나와 소바·타코라이스·기념품이 한곳에 모여요.' },
        { name: '스테이크하우스 88', area: '나하', price: '1인 2,000~4,000엔', tip: '오키나와 스테이크 전문 체인. 국제거리 점포가 찾기 쉬워요.' },
        { name: '마키시 공설시장', area: '나하', price: '1인 1,000~3,000엔', tip: '해산물과 오키나와 가정식을 만나는 시장. 2층 식당에서 시식도 해요.' }
      ]
    },
    nhatrang: {
      coords: { lat: 12.2388, lng: 109.1967 },
      lodging: [
        { name: '하얏트 리젠시 나트랑 리조트 앤 스파', area: '쩐푸 해변', price: '1박 30~60만 원대', tip: '쩐푸 해변 리조트. 공항까지 차로 약 40분이에요.' },
        { name: '인터컨티넨탈 나트랑 리조트 앤 스파', area: '쩐푸 해변', price: '1박 25~50만 원대', tip: '해변 도보권 리조트. 시내 식당가로도 걸어갈 수 있어요.' },
        { name: '노보텔 나트랑', area: '나트랑 시내', price: '1박 12~24만 원대', tip: '시내 중심·해변 도보권. 가성비 좋은 4성급이에요.' }
      ],
      food: [
        { name: 'Nem Nướng Đặng Vân', area: '나트랑 시내', price: '1인 5만~15만 동', tip: '숯불 돼지고기롤과 라이스페이퍼. 현지인에게 인기 있는 집이에요.' },
        { name: '나트랑 야시장', area: '쩐푸', price: '1인 5만~15만 동', tip: '저녁마다 열리는 재래시장. 해산물·과일·분짜를 맛볼 수 있어요.' },
        { name: '쩐푸 해산물 식당가', area: '쩐푸 해변', price: '1인 20만~40만 동대', tip: '해변 산책 후 바비큐 해산물을 먹기 좋은 거리예요.' }
      ]
    },
    bali: {
      coords: { lat: -8.6905, lng: 115.1723 },
      lodging: [
        { name: '아야나 리조트 발리', area: '짐바란', price: '1박 40~90만 원대', tip: '짐바란 만의 대형 리조트. 록바와 해변 산책로가 유명해요.' },
        { name: '파드마 리조트 우붓', area: '우붓', price: '1박 30~60만 원대', tip: '우붓 숲속 리조트. 원숭이 숲과 우붓 시장이 가까워요.' },
        { name: '소피텔 발리 눼사두아', area: '눼사두아', price: '1박 25~50만 원대', tip: '눼사두아 해변의 프렌치 럭셔리 리조트. 공항까지 차로 약 20분이에요.' }
      ],
      food: [
        { name: '짐바란 해산물 카페', area: '짐바란 만', price: '1인 20만~40만 루피아', tip: '모래 위 테이블에서 해산물 구이와 석양을 즐겨요. 예약 권장.' },
        { name: '록 바 (Rock Bar)', area: '짐바란', price: '1인 30만~60만 루피아', tip: '절벽 위 선셋 바. 오후 4시쯤 줄을 서야 자리를 잡아요.' },
        { name: '우붓 로컬 식당가', area: '우붓', price: '1인 5만~15만 루피아', tip: '바비 굴링·나시 짬뽀르·미고렝. 현지 가격 식당이 우붓 시장 주변에 많아요.' }
      ]
    },
    singapore: {
      coords: { lat: 1.3521, lng: 103.8198 },
      lodging: [
        { name: '마리나 베이 샌즈', area: '마리나베이', price: '1박 45~90만 원대', tip: '루프탑 인피니티 수영장. 가든스 바이 더 베이와 머라이언 사자상이 근처예요.' },
        { name: '라플스 싱가포르', area: '시티홀', price: '1박 45~90만 원대', tip: '1887년 개업한 식민지풍 호텔. 롱바의 칵테일이 유명해요.' },
        { name: '요텔 싱가포르 오차드', area: '오차드', price: '1박 15~28만 원대', tip: '오차드로드 쇼핑권. 스마트 객실 구조로 가성비가 좋아요.' }
      ],
      food: [
        { name: '맥스웰 푸드센터', area: '차이나타운', price: '1인 5~12싱가포르달러', tip: '천천찬 닭라이스 등 호커센터 명점이 모여 있어요. 점심 피크에는 자리 잡기 경쟁이에요.' },
        { name: '라우파삿', area: 'CBD', price: '1인 5~12싱가포르달러', tip: '직장인으로 붐비는 호커센터. 저녁에는 문 닫는 점포가 많아요.' },
        { name: '뉴턴 서커스 푸드센터', area: '뉴턴', price: '1인 8~20싱가포르달러', tip: '야간 영업 호커센터. 칠리크랩과 사테를 즐기기 좋아요.' }
      ]
    },
    taipei: {
      coords: { lat: 25.0330, lng: 121.5654 },
      lodging: [
        { name: '그랜드 하얏트 타이베이', area: '신이', price: '1박 25~45만 원대', tip: '타이베이 101 도보권. 신이 쇼핑과 지하철 환승이 편해요.' },
        { name: '시저 메트로폴리탄 호텔 타이베이', area: '반화', price: '1박 10~20만 원대', tip: '시먼딩·용산사 도보권. 타이베이역에서 한 정거장이에요.' },
        { name: '중산·시먼딩 부티크 호텔 거리', area: '중산·시먼딩', price: '1박 8~18만 원대', tip: '디자인 호텔과 게스트하우스가 밀집한 지역이에요. 예약 전 위치를 확인하세요.' }
      ],
      food: [
        { name: '딘타이펑 타이베이 101 본점', area: '신이', price: '1인 300~600타이완달러', tip: '샤오롱바오 원조 체인. 주말에는 대기가 길어요.' },
        { name: '스린 야시장', area: '스린', price: '1인 200~500타이완달러', tip: '타이베이 최대 규모 야시장. 버블티와 닭가슴살 튀김이 유명해요.' },
        { name: '루허 야시장', area: '다안', price: '1인 200~500타이완달러', tip: '관광하기 편한 구조의 야시장. 딤섬·스테이크·빙수를 맛봐요.' }
      ]
    },
    hongkong: {
      coords: { lat: 22.3193, lng: 114.1694 },
      lodging: [
        { name: '페닌슐라 홍콩', area: '침사추이', price: '1박 60~120만 원대', tip: '1928년 개업한 클래식 호텔. 스타페리와 1881헤리티지가 도보권이에요.' },
        { name: '그랜드 하얏트 홍콩', area: '완차이', price: '1박 40~80만 원대', tip: '빅토리아 하버 전망. 스타페리 완차이 선착장이 가까워요.' },
        { name: '이비스 홍콩 센트럴 & 셰웅완', area: '셰웅완', price: '1박 15~28만 원대', tip: '셰웅완역 도보권. 센트럴까지 트램·지하철로 금방이에요.' }
      ],
      food: [
        { name: '팀호완 (Tim Ho Wan)', area: '셰웅완·홍콩역', price: '1인 80~150홍콩달러', tip: '미슐랭 딤섬. 바비큐포크번과 하가우가 시그니처예요.' },
        { name: '막스누들 (Mak\'s Noodle)', area: '센트럴', price: '1인 60~120홍콩달러', tip: '완탕면 노포. 그릇이 작아 두 그릇 시키는 경우가 많아요.' },
        { name: '템플스트리트 야시장', area: '야우마테이', price: '1인 50~150홍콩달러', tip: '저녁부터 열리는 노천 야시장. 길거리 간식과 기념품을 구경해요.' }
      ]
    },
    london: {
      coords: { lat: 51.5074, lng: -0.1278 },
      lodging: [
        { name: '더 사보이', area: '코번트가든', price: '1박 70~150만 원대', tip: '1889년 개업한 클래식 럭셔리. 템스강 전망 객실이 유명해요.' },
        { name: '호텔 카페 로얄', area: '피카딜리', price: '1박 50~100만 원대', tip: '피카딜리 서커스 바로 옆. 애프터눈 티가 유명해요.' },
        { name: '프리미어 인 런던 카운티 홀', area: '워털루', price: '1박 15~28만 원대', tip: '템스강·런던아이 도보권. 가성비 좋은 체인 호텔이에요.' }
      ],
      food: [
        { name: '보로 마켓', area: '런던 브리지', price: '1인 10~25파운드', tip: '수백 년 된 푸드 마켓. 평일 점심 시간대가 가장 활기차요.' },
        { name: '브릭레인 커리 하우스', area: '브릭레인', price: '1인 15~30파운드', tip: '방글라데시계 커리 식당 거리. 비리야니와 탄두리 요리가 대표예요.' },
        { name: '차이나타운', area: '소호', price: '1인 15~30파운드', tip: '소호 차이나타운. 딤섬·로스트덕·마라탕 식당이 모여 있어요.' }
      ]
    },
    rome: {
      coords: { lat: 41.9028, lng: 12.4964 },
      lodging: [
        { name: '호텔 아르테미데', area: '테르미니', price: '1박 20~40만 원대', tip: '테르미니역 도보 5분. 옥상 테라스 조식이 인기예요.' },
        { name: '호텔 하슬러 로마', area: '스페인광장', price: '1박 60~130만 원대', tip: '스페인 계단 바로 위 클래식 호텔. 옥상 레스토랑 뷰가 좋아요.' },
        { name: '트라스테베레 부티크 호텔', area: '트라스테베레', price: '1박 15~30만 원대', tip: '골목마다 트라토리아가 있는 동네. 작은 부티크 호텔이 많아요.' }
      ],
      food: [
        { name: '다 엔조 알 29', area: '트라스테베레', price: '1인 25~40유로', tip: '카르보나라·깔리오 에 페페 전문. 저녁은 줄이 길어요.' },
        { name: '트라피치노', area: '트라스테베레', price: '1인 8~15유로', tip: '피자 도우 속에 로마 가정식을 채운 길거리 음식이에요.' },
        { name: '지올리티', area: '판테온', price: '1인 5~10유로', tip: '1900년 개업한 젤라토 명점. 판테온 구경 후 들르기 좋아요.' }
      ]
    },
    newyork: {
      coords: { lat: 40.7128, lng: -74.0060 },
      lodging: [
        { name: '더 플라자', area: '미드타운', price: '1박 60~120만 원대', tip: '5번가·센트럴파크 남단. 영화에 나온 클래식 호텔이에요.' },
        { name: '페닌슐라 뉴욕', area: '미드타운', price: '1박 80~150만 원대', tip: '5번가 쇼핑권 럭셔리 호텔. 루프탑 바 전망이 좋아요.' },
        { name: '프리핸드 뉴욕', area: '플랫아이언', price: '1박 20~40만 원대', tip: '유니언스퀘어·그리니치빌리지 도보권. 감각적인 디자인 호텔이에요.' }
      ],
      food: [
        { name: '카츠 델리카테슨', area: '로어이스트사이드', price: '1인 25~40달러', tip: '1888년 개업한 델리. 파스트라미 샌드위치가 대표 메뉴예요.' },
        { name: '조스 피자', area: '그리니치빌리지', price: '1인 4~8달러(조각)', tip: '뉴욕 스타일 피자 명점. 한 조각씩 계산해요.' },
        { name: '첼시마켓', area: '첼시', price: '1인 15~35달러', tip: '옛 공장을 개조한 푸드홀. 피자·스테이크·타코를 골라 먹어요.' }
      ]
    }
  };

  /* 목록에 없는 직접 입력 도시용 권역 프리셋 ({city} 자리에 도시명이 들어감) */
  var REGION_FALLBACK = {
    kr: {
      lodging: [
        { name: '{city} 시내 비즈니스 호텔', area: '중심가', price: '2인 1박 8~15만 원대', tip: '역·터미널에서 도보권인 호텔을 고르면 이동이 편해요. 주차 가능 여부를 확인하세요.', query: '{city} 호텔' },
        { name: '{city} 역·터미널 근처 호텔', area: '교통 허브', price: '2인 1박 7~13만 원대', tip: '첫날과 마지막 날 짐을 줄이기 좋은 위치예요.', query: '{city} 역 근처 호텔' },
        { name: '{city} 가족 리조트·펜션', area: '근교', price: '2인 1박 10~25만 원대', tip: '아이 동반이라면 온돌·키즈 시설이 있는 숙소가 편해요.', query: '{city} 가족 펜션 리조트' }
      ],
      food: [
        { name: '{city} 재래시장 먹거리', area: '재래시장', price: '1인 5천~1.5만 원대', tip: '시장 안쪽 식당이 현지 가격에 가까워요. 현금을 챙기세요.', query: '{city} 재래시장' },
        { name: '{city} 향토 음식 전문점', area: '시내', price: '1인 1만~2.5만 원대', tip: '그 지역 대표 음식을 검색해 보고 평점 높은 식당을 골라 보세요.', query: '{city} 향토 음식 맛집' },
        { name: '{city} 카페 거리', area: '중심가', price: '1인 6천~1.2만 원대', tip: '오후 일정 사이에 쉬어 가기 좋은 카페 밀집 거리예요.', query: '{city} 카페 거리' }
      ]
    },
    near: {
      lodging: [
        { name: '{city} 중심가 비즈니스 호텔', area: '중심가', price: '2인 1박 8~15만 원대', tip: '지하철·버스 허브 근처 호텔이 이동에 유리해요. 위치와 최근 후기를 확인하세요.', query: '{city} 중심가 호텔' },
        { name: '{city} 공항·역 근처 호텔', area: '공항·역', price: '2인 1박 7~14만 원대', tip: '도착일과 출국일 짐이 많다면 공항철도·리무진 정류장 근처가 편해요.', query: '{city} 공항 근처 호텔' },
        { name: '{city} 4성급 조식 포함 호텔', area: '중심가', price: '2인 1박 15~30만 원대', tip: '조식이 포함되면 아침 시간을 아낄 수 있어요. 조식 포함 여부를 확인하세요.', query: '{city} 4성급 호텔' }
      ],
      food: [
        { name: '{city} 현지 시장 먹자골목', area: '시장', price: '1인 5천~1.5만 원대', tip: '현지 시장 안쪽 식당이 관광지보다 저렴해요.', query: '{city} 시장 먹거리' },
        { name: '{city} 현지 인기 로컬 식당', area: '시내', price: '1인 1만~2만 원대', tip: '리뷰 수가 많고 평점 4.2 이상인 식당을 지도에서 골라 보세요.', query: '{city} 로컬 맛집' },
        { name: '{city} 야시장·카페 거리', area: '번화가', price: '1인 5천~1.5만 원대', tip: '저녁에는 야시장과 카페 거리가 활기차요. 영업시간을 미리 확인하세요.', query: '{city} 야시장' }
      ]
    },
    far: {
      lodging: [
        { name: '{city} 중심가 비즈니스 호텔', area: '중심가', price: '2인 1박 18~35만 원대', tip: '지하철·트램 환승역 근처 호텔이 이동에 유리해요. 위치와 최근 후기를 확인하세요.', query: '{city} 중심가 호텔' },
        { name: '{city} 공항·중앙역 근처 호텔', area: '공항·중앙역', price: '2인 1박 15~30만 원대', tip: '장거리 비행 후에는 공항철도·공항버스 정류장 근처가 편해요.', query: '{city} 공항 근처 호텔' },
        { name: '{city} 4성급 조식 포함 호텔', area: '중심가', price: '2인 1박 25~50만 원대', tip: '조식이 포함되면 아침 시간을 아낄 수 있어요. 조식 포함 여부를 확인하세요.', query: '{city} 4성급 호텔' }
      ],
      food: [
        { name: '{city} 현지 시장·푸드홀', area: '시장', price: '1인 1.5만~3.5만 원대', tip: '현지 시장과 푸드홀이 관광지 식당보다 저렴해요.', query: '{city} 시장 푸드홀' },
        { name: '{city} 현지 인기 로컬 식당', area: '시내', price: '1인 2만~4만 원대', tip: '리뷰 수가 많고 평점 4.2 이상인 식당을 지도에서 골라 보세요.', query: '{city} 로컬 맛집' },
        { name: '{city} 카페·야시장 거리', area: '번화가', price: '1인 1.5만~3만 원대', tip: '저녁에는 야시장과 카페 거리가 활기차요. 영업시간을 미리 확인하세요.', query: '{city} 야시장' }
      ]
    }
  };

  function cityKey(city) {
    if (!city) { return 'unknown'; }
    if (city.custom) { return 'custom:' + String(city.name || '') + ':' + String(city.region || 'near'); }
    return String(city.id || 'unknown');
  }

  function fill(tpl, cityName) {
    return String(tpl == null ? '' : tpl).replace(/\{city\}/g, cityName);
  }

  function resolveList(list, cityName) {
    return (list || []).map(function (item) {
      var name = fill(item.name, cityName);
      return {
        name: name,
        area: fill(item.area, cityName),
        price: fill(item.price, cityName),
        tip: fill(item.tip, cityName),
        query: fill(item.query || name, cityName)
      };
    });
  }

  /* 도시(프리셋/직접 입력)에 맞는 기본 추천 3곳씩 반환 */
  function guideFor(city) {
    if (!city) { return { key: 'unknown', coords: null, lodging: [], food: [] }; }
    var key = cityKey(city);
    var cityName = String(city.name || '');
    if (city.custom) {
      var region = REGION_FALLBACK[city.region] ? city.region : 'near';
      var base = REGION_FALLBACK[region];
      return {
        key: key,
        coords: null,
        lodging: resolveList(base.lodging, cityName),
        food: resolveList(base.food, cityName)
      };
    }
    var g = GUIDES[city.id] || REGION_FALLBACK.near;
    return {
      key: key,
      coords: g.coords || null,
      lodging: resolveList(g.lodging, cityName),
      food: resolveList(g.food, cityName)
    };
  }

  /* 실시간 검색어: 도시명 + 호텔 / 맛집 */
  function liveQuery(city, kind) {
    var name = String((city && city.name) || '').trim();
    if (!name) { return ''; }
    return kind === 'lodging' ? (name + ' 호텔') : (name + ' 맛집');
  }

  function searchUrl(query) {
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(String(query || '').trim());
  }

  function photoUrl(base, photo, w) {
    if (!base || !photo) { return ''; }
    var clean = String(base).replace(/\/+$/, '');
    return clean + '/places/photo?w=' + (w || 400) + '&name=' + encodeURIComponent(photo);
  }

  function comma(n) {
    var s = String(Math.round(Number(n) || 0));
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /* ★4.6 (1,234) 형태. 평점이 없으면 빈 문자열 */
  function ratingText(place) {
    if (!place || typeof place.rating !== 'number' || !isFinite(place.rating) || place.rating <= 0) { return ''; }
    var text = '★' + place.rating.toFixed(1);
    if (typeof place.reviews === 'number' && isFinite(place.reviews) && place.reviews > 0) {
      text += ' (' + comma(place.reviews) + ')';
    }
    return text;
  }

  function openStatus(place) {
    if (!place) { return { cls: 'is-unknown', text: '영업시간 확인 필요' }; }
    if (place.status === 'CLOSED_PERMANENTLY') { return { cls: 'is-closed', text: '폐업' }; }
    if (place.status === 'CLOSED_TEMPORARILY') { return { cls: 'is-closed', text: '임시 휴무' }; }
    if (place.openNow === true) { return { cls: 'is-open', text: '영업 중' }; }
    if (place.openNow === false) { return { cls: 'is-closed', text: '영업 종료' }; }
    return { cls: 'is-unknown', text: '영업시간 확인 필요' };
  }

  function priceLabel(level) {
    return PRICE_TEXT[level] || '';
  }

  function mapsLink(place) {
    if (place && typeof place.mapsUrl === 'string' && /^https:\/\//.test(place.mapsUrl)) { return place.mapsUrl; }
    var q = place ? [place.name || '', place.address || ''].join(' ').trim() : '';
    return searchUrl(q);
  }

  function priceOptions() { return PRICE_TEXT; }

  global.TripPlaces = {
    GUIDES: GUIDES,
    REGION_FALLBACK: REGION_FALLBACK,
    PRICE_TEXT: PRICE_TEXT,
    cityKey: cityKey,
    guideFor: guideFor,
    liveQuery: liveQuery,
    searchUrl: searchUrl,
    photoUrl: photoUrl,
    ratingText: ratingText,
    openStatus: openStatus,
    priceLabel: priceLabel,
    priceOptions: priceOptions,
    mapsLink: mapsLink,
    comma: comma
  };
})(typeof window !== 'undefined' ? window : globalThis);

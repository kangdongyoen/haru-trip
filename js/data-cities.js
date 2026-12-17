/* HARU TRIP 도시 데이터 (2026-12 기준 공개 요금·정보 확인, 환율·시즌에 따라 변동 가능) */
(function (global) {
  'use strict';

  var PARTY = {
    solo: { label: '혼자', sub: '1인', size: 1 },
    couple: { label: '커플·친구', sub: '2인', size: 2 },
    kids: { label: '아이 동반', sub: '2인+아이 1인', size: 3 },
    parents: { label: '부모님 동반', sub: '2인+부모님 1인', size: 3 }
  };

  var STYLES = {
    relax: { label: '휴양', emoji: '🌴', desc: '여유롭게 카페, 해변, 스파 중심' },
    food: { label: '맛집', emoji: '🍜', desc: '현지 맛집과 시장을 따라' },
    budget: { label: '가성비', emoji: '💸', desc: '무료 명소와 알뜰 동선 중심' },
    activity: { label: '액티비티', emoji: '🎢', desc: '체험, 테마파크, 자연 활동' }
  };

  var SLOTS = ['morning', 'lunch', 'afternoon', 'evening'];
  var SLOT_LABELS = { morning: '오전', lunch: '점심', afternoon: '오후', evening: '저녁' };
  var TYPE_LABELS = { sight: '관광', food: '식사', activity: '액티비티', transport: '교통', shop: '쇼핑', other: '기타' };

  var CITIES = [
    {
      id: 'tokyo',
      name: '도쿄',
      country: '일본',
      flag: '🇯🇵',
      code: 'JP',
      tagline: '전통과 트렌드가 공존하는 대도시 미식 여행',
      highlights: ['센소지', '시부야 스카이', '스시', '스카이트리'],
      bestFor: '4~5일',
      gradient: ['#22304a', '#5d6f8f'],
      flightKRW: 380000,
      lodging: { solo: 85000, couple: 135000, kids: 175000, parents: 165000 },
      transitPassPerDay: 6500,
      airportTransfer: 30000,
      dailyFood: 18000,
      miscPerDay: 6000,
      defaultBudget: 1200000,
      currencyNote: '100엔 약 940원 기준',
      transitNote: '도쿄메트로 24시간권 약 600~800엔, 하네다·나리타 공항 이동 왕복 포함',
      checklist: [
        'Suica·PASMO 교통카드 또는 모바일 Suica',
        '엔화 현금 2~3만 엔',
        'A타입 변환 플러그(일본 100V)',
        '우산(갑작스러운 소나기 대비)',
        '편한 운동화(하루 1.5만 보 대비)'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 첫걸음', area: '공항·숙소 주변', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '하네다·나리타 공항 도착 & 시내 이동', type: 'transport', cost: 0, area: '공항', note: '스카이라이너·모노레일로 40~90분. 왕복 공항 이동비는 교통비에 자동 포함돼요.' },
            { slot: 'lunch', name: '숙소 근처 소바·우동 첫 끼', type: 'food', cost: 12000, area: '숙소 주변', note: '긴 이동 뒤 가볍게. 한 그릇 800~1,200엔.' },
            { slot: 'afternoon', name: '호텔 체크인 & 주변 거리 산책', type: 'sight', cost: 0, area: '신주쿠·시부야', note: '짐을 풀고 주변 지하상가 구경. 체크인은 보통 15시 이후.' },
            { slot: 'evening', name: '첫날 저녁: 이자카야·라멘', type: 'food', cost: 25000, area: '신주쿠·시부야', note: '오모이데 요코초·센터가이 골목. 인기 가게는 18시 전 입장.' }
          ]
        },
        {
          id: 'asakusa', title: '아사쿠사 & 스카이트리', area: '아사쿠사·오시아게', styles: ['relax', 'food'], fits: ['parents', 'couple', 'kids', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '센소지 & 나카미세', type: 'sight', cost: 0, area: '아사쿠사', note: '긴자선 아사쿠사역. 오전 8시 전이 한산해 사진 찍기 좋아요.' },
            { slot: 'lunch', name: '아사쿠사 덴푸라·소바', type: 'food', cost: 15000, area: '아사쿠사', note: '나카미세 안쪽 수제 소바·덴푸라집. 11:30 전 입장.' },
            { slot: 'afternoon', name: '도쿄 스카이트리 덴보데크', type: 'activity', cost: 17000, area: '오시아게', note: '아사쿠사에서 도부선 5분. 웹 예매 1,800엔부터, 현장 창구는 500엔 추가.' },
            { slot: 'evening', name: '스미다강 야경 & 몬쟈야키', type: 'food', cost: 22000, area: '아사쿠사', note: '스카이트리 라이트업 산책 후 몬쟈야키 골목에서 저녁.' }
          ]
        },
        {
          id: 'shibuya', title: '하라주쿠 & 시부야', area: '하라주쿠·시부야', styles: ['activity', 'relax'], fits: ['couple', 'solo', 'kids'], priority: 5,
          items: [
            { slot: 'morning', name: '메이지 신궁 숲길', type: 'sight', cost: 0, area: '하라주쿠', note: '하라주쿠역 바로 앞. 도심 속 숲길, 이른 아침이 쾌적해요.' },
            { slot: 'lunch', name: '하라주쿠 카페 오므라이스', type: 'food', cost: 16000, area: '하라주쿠', note: '다케시타 거리 주변 카페. 12시 전 입장 권장.' },
            { slot: 'afternoon', name: '시부야 스카이 전망대', type: 'activity', cost: 25000, area: '시부야', note: '웹 2,700엔(15시 이전), 3,400엔(15시 이후). 일몰 시간대는 2주 전 예약 필수.' },
            { slot: 'evening', name: '시부야 스크램블 교차로 & 야키니쿠', type: 'food', cost: 30000, area: '시부야', note: '전망대에서 내려와 교차로 야경. 저녁은 시부야 골목 야키니쿠.' }
          ]
        },
        {
          id: 'ginza', title: '아오야마 & 긴자', area: '아오야마·긴자', styles: ['food'], fits: ['couple', 'parents', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '메이지진구 외원·아오야마 가로수길', type: 'sight', cost: 0, area: '아오야마', note: '오모테산도역. 편집숍 쇼윈도 구경과 카페 산책.' },
            { slot: 'lunch', name: '긴자 스시 런치', type: 'food', cost: 25000, area: '긴자', note: '긴자 오찬 스시 세트 3,000~5,000엔대. 12시 전 줄 서기.' },
            { slot: 'afternoon', name: '도쿄 국립신미술관 또는 긴자 백화점', type: 'activity', cost: 5000, area: '롯폰기·긴자', note: '기획전 약 1,800엔. 긴자 미쓰코시·긴자식스 구경.' },
            { slot: 'evening', name: '유라쿠초 이자카야 골목', type: 'food', cost: 28000, area: '유라쿠초', note: '고가 밑 노포 골목. 금요일은 예약 권장.' }
          ]
        },
        {
          id: 'ueno', title: '우에노 & 아키하바라', area: '우에노·아키하바라', styles: ['budget'], fits: ['solo', 'kids', 'parents', 'couple'], priority: 3,
          items: [
            { slot: 'morning', name: '우에노 공원 & 도쿄 국립박물관', type: 'sight', cost: 0, area: '우에노', note: 'JR 우에노역. 공원 산책 무료, 국립박물관 상설 약 1,000엔.' },
            { slot: 'lunch', name: '아메요코 시장 길거리 간식', type: 'food', cost: 10000, area: '우에노', note: '메론빵·타코야키·규카쓰. 1인 1,500원대부터.' },
            { slot: 'afternoon', name: '아키하바라 전자·애니메이션 거리', type: 'shop', cost: 8000, area: '아키하바라', note: '전자상가·캐릭터 굿즈. 면세는 여권 지참.' },
            { slot: 'evening', name: '규동 체인 저녁', type: 'food', cost: 8000, area: '우에노', note: '가성비 한 끼. 요시노야·마츠야 등 24시간 체인.' }
          ]
        },
        {
          id: 'odaiba', title: '도요스 & 오다이바', area: '도요스·오다이바', styles: ['activity'], fits: ['kids', 'couple', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '팀랩 플래닛 TOKYO', type: 'activity', cost: 36000, area: '도요스', note: '3,800엔부터. 온라인 시간지정 사전예매 필수, 현장 판매는 없어요.' },
            { slot: 'lunch', name: '도요스 쇼핑몰 푸드코트', type: 'food', cost: 14000, area: '도요스', note: '라라포트 도요스 푸드코트. 아이와 먹기 편한 메뉴가 많아요.' },
            { slot: 'afternoon', name: '오다이바 바다 산책 & 건담 베이스', type: 'sight', cost: 0, area: '오다이바', note: '유리카모메 모노레일로 이동. 자유의 여신상·만삭 베이스 구경.' },
            { slot: 'evening', name: '오다이바 야경 & 저녁', type: 'food', cost: 24000, area: '오다이바', note: '해질 무렵 레인보우 브리지 야경. 저녁은 아쿠아시티 오다이바.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '도쿄역·공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '도쿄역 캐릭터 스트리트·기념품 쇼핑', type: 'shop', cost: 10000, area: '도쿄역', note: '이치방가이·캐릭터 스트리트. 기념품 마지막 쇼핑.' },
            { slot: 'lunch', name: '도쿄역 주변 마지막 식사', type: 'food', cost: 15000, area: '도쿄역', note: '역내 에키벤을 사서 공항에서 먹는 것도 방법이에요.' },
            { slot: 'afternoon', name: '공항으로 이동 & 면세점', type: 'transport', cost: 0, area: '공항', note: '국제선 2시간 30분 전 공항 도착 권장. 이동비는 교통비에 포함.' },
            { slot: 'evening', name: '귀국', type: 'transport', cost: 0, area: '공항', note: '탑승 수속·보안검색 후 탑승. 남은 엔화는 공항에서 정리.' }
          ]
        }
      ]
    },
    {
      id: 'osaka',
      name: '오사카',
      country: '일본',
      flag: '🇯🇵',
      code: 'JP',
      tagline: '먹고 걷는 재미가 가득한 간사이 미식 도시',
      highlights: ['도톤보리', '교토 당일치기', 'USJ', '오사카성'],
      bestFor: '3~4일',
      gradient: ['#3a2430', '#a35d4e'],
      flightKRW: 360000,
      lodging: { solo: 70000, couple: 115000, kids: 155000, parents: 140000 },
      transitPassPerDay: 5500,
      airportTransfer: 16000,
      dailyFood: 16000,
      miscPerDay: 5500,
      defaultBudget: 1100000,
      currencyNote: '100엔 약 940원 기준',
      transitNote: '오사카 주유패스(1일 3,300엔), 난카이 라피트 등 공항 왕복 포함',
      checklist: [
        'ICOCA·Suica 또는 모바일 교통카드',
        '오사카 주유패스(선택)',
        '엔화 현금 2~3만 엔',
        'A타입 변환 플러그(일본 100V)',
        '편한 운동화'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 난바', area: '공항·난바', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '간사이 공항 도착 & 난바로 이동', type: 'transport', cost: 0, area: '공항', note: '난카이 라피트 약 40분. 왕복 공항 이동비는 교통비에 자동 포함돼요.' },
            { slot: 'lunch', name: '난바 다코야키·소바 첫 끼', type: 'food', cost: 10000, area: '난바', note: '다코야키 6개 500~600엔. 골목 노포에 도전해 보세요.' },
            { slot: 'afternoon', name: '호텔 체크인 & 신사이바시 산책', type: 'sight', cost: 0, area: '신사이바시', note: '신사이바시 상점가를 따라 도보 산책. 난바와 이어져요.' },
            { slot: 'evening', name: '도톤보리 야경 & 첫 저녁', type: 'food', cost: 22000, area: '도톤보리', note: '글리코 간판·에비스교 야경. 콩쿠라멘·호르몬집.' }
          ]
        },
        {
          id: 'kyoto', title: '교토 당일치기', area: '교토·우메다', styles: ['relax', 'food'], fits: ['parents', 'couple', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: '한큐 전철로 교토 이동 & 기요미즈데라', type: 'activity', cost: 20000, area: '교토', note: '우메다에서 한큐 특급 약 45분. 왕복 약 1,600엔 + 기요미즈데라 500엔.' },
            { slot: 'lunch', name: '니시키 시장 길거리 점심', type: 'food', cost: 12000, area: '교토', note: '교토 니시키 시장. 타마고동·두유도넛 등 소소하게.' },
            { slot: 'afternoon', name: '후시미 이나리 & 교토역 쇼핑', type: 'sight', cost: 0, area: '교토', note: '후시미 이나리는 무료, 24시간 개방. 센본도리 상점가 경유.' },
            { slot: 'evening', name: '우메다로 돌아와 마지막 저녁', type: 'food', cost: 22000, area: '우메다', note: '교토역에서 JR·한큐로 이동. 저녁은 우메다 지하 백화점.' }
          ]
        },
        {
          id: 'kuromon', title: '구로몬 & 도톤보리 미식', area: '난바·신세카이', styles: ['food', 'budget'], fits: ['solo', 'couple', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '구로몬 시장 아침 식사', type: 'food', cost: 12000, area: '난바', note: '오사카 최대 시장. 참치·성게알 덮밥집이 오전 9시부터 열어요.' },
            { slot: 'lunch', name: '신세카이 쿠시카츠', type: 'food', cost: 14000, area: '신세카이', note: '쓰텐카쿠 아래 쿠시카츠. 소스 이중 찍기는 금지.' },
            { slot: 'afternoon', name: '쓰텐카쿠 & 신세카이 산책', type: 'sight', cost: 5000, area: '신세카이', note: '쓰텐카쿠 전망대 약 500엔. 레트로 골목 산책.' },
            { slot: 'evening', name: '도톤보리 고기·라멘 저녁', type: 'food', cost: 24000, area: '도톤보리', note: '도톤보리 골목 노포. 웨이팅 되는 곳은 전화 예약 가능.' }
          ]
        },
        {
          id: 'usj', title: '유니버설 스튜디오 재팬', area: '유니버설시티', styles: ['activity'], fits: ['kids', 'couple', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: 'USJ 입장 & 인기 어트랙션', type: 'activity', cost: 85000, area: '유니버설시티', note: '1일권 8,400엔부터(날짜별 변동, 성수기 약 11,900엔). 앱 정리권 확인.' },
            { slot: 'lunch', name: 'USJ 파크 내 점심', type: 'food', cost: 18000, area: 'USJ', note: '해리포터 마법 마을·미니언 랜드 푸드. 모바일 오더 활용.' },
            { slot: 'afternoon', name: '해리포터·슈퍼 닌텐도 월드', type: 'activity', cost: 0, area: 'USJ', note: '닌텐도 월드는 확약권 또는 정리권 필수. 저녁 퍼레이드 시간도 확인.' },
            { slot: 'evening', name: '난바로 돌아와 저녁', type: 'food', cost: 20000, area: '난바', note: '유니버설시티역에서 오사카역까지 11분. 저녁은 우동·오코노미야키.' }
          ]
        },
        {
          id: 'osakacastle', title: '오사카성 & 우메다', area: '오사카성·우메다', styles: ['budget', 'relax'], fits: ['parents', 'couple', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '오사카성 공원 & 천수각', type: 'sight', cost: 11000, area: '오사카성', note: '오사카 주유패스면 무료. 천수각 성인 1,200엔(2025년 4월 인상).' },
            { slot: 'lunch', name: '우메다 백화점 식당가', type: 'food', cost: 15000, area: '우메다', note: '백화점 디너 아닌 오찬 세트. 11:30 전 입장.' },
            { slot: 'afternoon', name: '우메다 공중정원 & 쇼핑', type: 'sight', cost: 10000, area: '우메다', note: '요도바시·헵파파이브 구경. 공중정원 전망대 약 1,200엔대.' },
            { slot: 'evening', name: '우메다 지하상가·야키토리', type: 'food', cost: 22000, area: '우메다', note: '지하상가 쇼핑 후 야키토리 골목에서 저녁.' }
          ]
        },
        {
          id: 'kaiyukan', title: '가이유칸 & 덴포잔', area: '오사카항·신사이바시', styles: ['activity', 'budget'], fits: ['kids', 'solo', 'couple'], priority: 4,
          items: [
            { slot: 'morning', name: '가이유칸 수족관', type: 'activity', cost: 24000, area: '오사카항', note: '성인 2,400~2,700엔. 10시 개장, 오전 입장이 여유로워요.' },
            { slot: 'lunch', name: '덴포잔 마켓 푸드코트', type: 'food', cost: 12000, area: '덴포잔', note: '가이유칸 옆 상업시설. 오코노미야키·라멘 푸드코트.' },
            { slot: 'afternoon', name: '덴포잔 대관람차 & 오사카항 산책', type: 'sight', cost: 8000, area: '덴포잔', note: '대관람차 약 900엔. 항구 산책로와 레트로 커피숍.' },
            { slot: 'evening', name: '신사이바시 쇼핑 & 마지막 저녁', type: 'shop', cost: 15000, area: '신사이바시', note: '약국·잡화 쇼핑. 저녁은 난바 골목에서.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '난바·공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '난바 파르코·다이마루 기념품 쇼핑', type: 'shop', cost: 12000, area: '난바', note: '다이마루 지하 기념품. 택스리펀은 여권 지참.' },
            { slot: 'lunch', name: '난바역 주변 마지막 점심', type: 'food', cost: 12000, area: '난바', note: '역내 에키벤·우동. 30분 여유를 두고 이동하세요.' },
            { slot: 'afternoon', name: '간사이 공항으로 이동 & 면세점', type: 'transport', cost: 0, area: '공항', note: '난카이 라피트 40분. 탑승 2시간 전 공항 도착 권장.' },
            { slot: 'evening', name: '귀국', type: 'transport', cost: 0, area: '공항', note: '탑승 수속 후 출국. 남은 동전은 공항 자판기에서 정리.' }
          ]
        }
      ]
    },
    {
      id: 'danang',
      name: '다낭',
      country: '베트남',
      flag: '🇻🇳',
      code: 'VN',
      tagline: '해변과 호이안, 바나힐을 한 번에 즐기는 휴양지',
      highlights: ['바나힐', '호이안', '미케비치', '미선 유적'],
      bestFor: '4~5일',
      gradient: ['#1f3d3a', '#4f9082'],
      flightKRW: 520000,
      lodging: { solo: 45000, couple: 75000, kids: 110000, parents: 95000 },
      transitPassPerDay: 6000,
      airportTransfer: 12000,
      dailyFood: 10000,
      miscPerDay: 4000,
      defaultBudget: 800000,
      currencyNote: '1,000,000동 약 55,000원 기준',
      transitNote: '그랩·택시 이동 평균과 공항 왕복 포함',
      checklist: [
        '여권·베트남 45일 무비자 확인(출국 전 재확인)',
        '그랩 앱 설치·카드 등록',
        '선크림·모기 기피제',
        '수영복·슬리퍼·방수팩',
        '동(VND) 현금 소액권',
        '얇은 긴팔(사원·실내 냉방 대비)'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 미케비치', area: '공항·미케비치', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '다낭 국제공항 도착 & 호텔 이동', type: 'transport', cost: 0, area: '공항', note: '그랩·호텔 픽업으로 15~20분. 왕복 공항 이동비는 교통비에 포함돼요.' },
            { slot: 'lunch', name: '미케비치 근처 쌀국수·분보', type: 'food', cost: 8000, area: '미케비치', note: '쌀국수 한 그릇 40,000~60,000동(약 2,500~3,500원).' },
            { slot: 'afternoon', name: '호텔 체크인 & 미케비치 산책', type: 'sight', cost: 0, area: '미케비치', note: '해변 산책. 선베드·비치 체어는 음료 주문 시 무료인 곳이 많아요.' },
            { slot: 'evening', name: '한강변 야경 & 해산물 저녁', type: 'food', cost: 18000, area: '한강', note: '한강 다리 야경. 해산물은 무게·시세를 확인한 뒤 주문.' }
          ]
        },
        {
          id: 'banahills', title: '바나힐 & 골든브릿지', area: '바나힐', styles: ['activity'], fits: ['kids', 'couple', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: '썬월드 바나힐 & 골든브릿지', type: 'activity', cost: 55000, area: '바나힐', note: '성인 1,000,000동(케이블카·골든브릿지 포함). 8~9시 탑승이 안개가 적어요.' },
            { slot: 'lunch', name: '바나힐 뷔페 또는 푸드코트', type: 'food', cost: 15000, area: '바나힐', note: '뷔페 콤보 +300,000동 또는 푸드코트. 정상은 기온이 낮아 겉옷 준비.' },
            { slot: 'afternoon', name: '프렌치 빌리지 & 판타지 파크', type: 'sight', cost: 0, area: '바나힐', note: '입장권에 포함된 판타지 파크·트램. 일부 루지는 별도 요금.' },
            { slot: 'evening', name: '시내 복귀 & 한시장 주변 저녁', type: 'food', cost: 16000, area: '다낭 시내', note: '셔틀·그랩으로 약 45분. 저녁은 한시장 주변 로컬 식당.' }
          ]
        },
        {
          id: 'hoian', title: '호이안 올드타운', area: '호이안', styles: ['relax', 'food'], fits: ['couple', 'parents', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: '호이안 올드타운 & 내원교', type: 'sight', cost: 7000, area: '호이안', note: '외국인 통합권 120,000동. 유적 내부는 17시 전에 관람.' },
            { slot: 'lunch', name: '호이안 까오러우·화이트로즈', type: 'food', cost: 9000, area: '호이안', note: '호이안 3대 음식. 까오러우·화이트로즈·반쎄오.' },
            { slot: 'afternoon', name: '안방 해변 산책 또는 까우아이 다리', type: 'sight', cost: 0, area: '안방', note: '다낭에서 차로 약 40분. 일몰 전 해변 산책이 좋아요.' },
            { slot: 'evening', name: '호이안 등불 거리 & 야시장', type: 'food', cost: 15000, area: '호이안', note: '저녁 6시 전 등불 점등. 야시장 길거리 음식과 등 제작 체험.' }
          ]
        },
        {
          id: 'myson', title: '미선 유적 & 오행산', area: '미선·오행산', styles: ['budget', 'activity'], fits: ['parents', 'solo', 'couple'], priority: 4,
          items: [
            { slot: 'morning', name: '미선 유적지', type: 'activity', cost: 8000, area: '미선', note: '외국인 150,000동. 오전 일찍 가야 덥지 않아요.' },
            { slot: 'lunch', name: '미선 주변 현지 식당', type: 'food', cost: 8000, area: '미선', note: '관광지 밖 노상 식당이 저렴. 미엔·반미 30,000~50,000동.' },
            { slot: 'afternoon', name: '오행산(마블 마운틴) & 목어굴', type: 'activity', cost: 3000, area: '오행산', note: '입장 40,000동 + 엘리베이터 편도 15,000동. 동굴 사원과 전망대.' },
            { slot: 'evening', name: '미케비치 맥주·수산시장 저녁', type: 'food', cost: 18000, area: '미케비치', note: '미케비치 바 거리와 수산시장에서 조개·새우 구이.' }
          ]
        },
        {
          id: 'beach', title: '해변 & 스파 휴양', area: '미케비치', styles: ['relax'], fits: ['couple', 'solo', 'parents', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '미케비치 아침 해변 산책·수영', type: 'sight', cost: 0, area: '미케비치', note: '해돋이 시간대 공기가 상쾌해요. 호텔 조식 뒤 가볍게.' },
            { slot: 'lunch', name: '미케비치 브런치 카페', type: 'food', cost: 12000, area: '미케비치', note: '베트남 커피·반미 브런치. 코코넛 커피 40,000동 전후.' },
            { slot: 'afternoon', name: '호텔 수영장 & 스파 마사지', type: 'activity', cost: 15000, area: '미케비치', note: '60분 마사지 250,000~400,000동. 팁은 별도.' },
            { slot: 'evening', name: '해변 레스토랑 저녁', type: 'food', cost: 20000, area: '미케비치', note: '해질 무렵 해변 레스토랑. 그랩으로 안전하게 이동.' }
          ]
        },
        {
          id: 'local', title: '한시장 & 로컬 미식', area: '다낭 시내', styles: ['food', 'budget'], fits: ['solo', 'couple', 'parents'], priority: 3,
          items: [
            { slot: 'morning', name: '한시장 아침 시장 투어', type: 'food', cost: 8000, area: '한시장', note: '현지인 아침 시장. 베트남 커피와 바게트 샌드위치.' },
            { slot: 'lunch', name: '다낭 로컬 미꽌·분보후에', type: 'food', cost: 8000, area: '다낭 시내', note: '한 그릇 30,000~50,000동. 현지인 많은 곳을 고르세요.' },
            { slot: 'afternoon', name: '참 조각 박물관 & 한강 산책', type: 'sight', cost: 3000, area: '한강', note: '참 조각 박물관 60,000동. 한강변 산책 후 노을.' },
            { slot: 'evening', name: '한강 야시장·길거리 저녁', type: 'food', cost: 15000, area: '한강', note: '한강 야시장 길거리 음식. 22시 이후 서서히 정리해요.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '미케비치·공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '마지막 해변 산책 & 체크아웃 준비', type: 'sight', cost: 0, area: '미케비치', note: '체크아웃 전 해변 산책. 짐은 프런트에 맡겨 두세요.' },
            { slot: 'lunch', name: '호텔 근처 마지막 쌀국수', type: 'food', cost: 8000, area: '미케비치', note: '공항 가기 전 가볍게. 포장 가능한 곳도 있어요.' },
            { slot: 'afternoon', name: '한시장 기념품 쇼핑', type: 'shop', cost: 8000, area: '한시장', note: '커피·캐슈넛·건망고. 가격을 흥정하고 구매.' },
            { slot: 'evening', name: '다낭 공항에서 귀국', type: 'transport', cost: 0, area: '공항', note: '국제선 2시간 전 도착. e티켓·여권 확인.' }
          ]
        }
      ]
    },
    {
      id: 'jeju',
      name: '제주',
      country: '대한민국',
      flag: '🇰🇷',
      code: 'KR',
      tagline: '바다와 오름, 카페와 미식이 모두 있는 섬',
      highlights: ['성산일출봉', '한라산', '애월', '우도'],
      bestFor: '3~4일',
      gradient: ['#1d3247', '#5b8aa8'],
      flightKRW: 180000,
      lodging: { solo: 70000, couple: 110000, kids: 150000, parents: 140000 },
      transitPassPerDay: 25000,
      airportTransfer: 6000,
      dailyFood: 20000,
      miscPerDay: 6000,
      defaultBudget: 600000,
      currencyNote: '원화 기준, 렌터카 유류비 포함',
      transitNote: '렌터카 1대 분담 또는 버스·택시 기준, 공항 왕복 포함',
      checklist: [
        '신분증·운전면허증(렌터카 예약 시)',
        '렌터카 예약 확인증',
        '우산·바람막이(강한 해풍 대비)',
        '선크림·모자',
        '교통카드 또는 후불 교통 기능 카드',
        '등산화·아이젠(겨울 한라산)'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 제주시', area: '공항·제주시', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '제주국제공항 도착 & 렌터카 인수', type: 'transport', cost: 0, area: '공항', note: '렌터카 셔틀 10분. 국내 면허 필요. 이동비는 교통비에 포함돼요.' },
            { slot: 'lunch', name: '공항 근처 고기국수', type: 'food', cost: 12000, area: '제주시', note: '제주 고기국수 한 그릇 10,000~13,000원.' },
            { slot: 'afternoon', name: '용두암·이호테우 해변 산책', type: 'sight', cost: 0, area: '제주시', note: '공항에서 15분. 바람이 강하니 겉옷을 챙기세요.' },
            { slot: 'evening', name: '동문시장·흑돼지 첫 저녁', type: 'food', cost: 22000, area: '제주시', note: '동문시장 야시장·흑돼지 구이. 인기 집은 예약 필수.' }
          ]
        },
        {
          id: 'seongsan', title: '성산일출봉 & 우도', area: '동부', styles: ['activity', 'relax'], fits: ['couple', 'parents', 'kids'], priority: 5,
          items: [
            { slot: 'morning', name: '성산일출봉', type: 'activity', cost: 5000, area: '성산', note: '어른 5,000원, 첫째 월요일 휴무. 정상까지 20~30분.' },
            { slot: 'lunch', name: '성산 해녀촌 해물라면', type: 'food', cost: 15000, area: '성산', note: '성산항 주변 해녀촌. 해물라면·전복죽.' },
            { slot: 'afternoon', name: '우도 배 타고 섬 한 바퀴', type: 'activity', cost: 11000, area: '우도', note: '성산포항에서 우도 도항선 왕복 약 11,000원. 전기자전거 대여 별도.' },
            { slot: 'evening', name: '광치기해변 일몰 & 저녁', type: 'food', cost: 22000, area: '성산·고성', note: '광치기해변 일몰 후 고성리 해변 식당에서 저녁.' }
          ]
        },
        {
          id: 'hallasan', title: '한라산 & 서귀포', area: '한라산·서귀포', styles: ['activity', 'budget'], fits: ['parents', 'solo', 'couple'], priority: 5,
          items: [
            { slot: 'morning', name: '한라산 영실·어리목 코스', type: 'activity', cost: 0, area: '한라산', note: '무료. 윗세오름까지 영실 5.8km·어리목 6.8km. 정상(백록담)은 성판악·관음사 예약 필수.' },
            { slot: 'lunch', name: '산행 후 보말칼국수', type: 'food', cost: 13000, area: '서귀포', note: '서귀포·중산간 식당. 보말칼국수·몸국.' },
            { slot: 'afternoon', name: '천지연폭포 & 새연교', type: 'sight', cost: 2000, area: '서귀포', note: '천지연폭포 어른 2,000원. 새연교는 무료, 바다 전망.' },
            { slot: 'evening', name: '서귀포 매일올레시장 저녁', type: 'food', cost: 18000, area: '서귀포', note: '야시장·감귤주스. 저녁 후 칠십리 야경 산책.' }
          ]
        },
        {
          id: 'aewol', title: '애월 & 한림·협재', area: '서부', styles: ['relax', 'food'], fits: ['couple', 'kids', 'parents'], priority: 4,
          items: [
            { slot: 'morning', name: '애월 해안도로 드라이브 & 카페', type: 'sight', cost: 0, area: '애월', note: '해안 드라이브와 카페 거리. 오전 바다가 맑아요.' },
            { slot: 'lunch', name: '한림 해물뚝배기·전복죽', type: 'food', cost: 15000, area: '한림', note: '한림항 주변 해물뚝배기·전복죽.' },
            { slot: 'afternoon', name: '협재해변 & 한림공원', type: 'sight', cost: 4000, area: '협재', note: '협재해변 무료. 한림공원 어른 4,000원대.' },
            { slot: 'evening', name: '애월 일몰 & 해변 저녁', type: 'food', cost: 24000, area: '애월', note: '애월 카페에서 일몰을 보고 해변 레스토랑으로.' }
          ]
        },
        {
          id: 'jejucity', title: '제주시 원도심 & 흑돼지', area: '제주시', styles: ['food', 'budget'], fits: ['solo', 'couple', 'parents'], priority: 4,
          items: [
            { slot: 'morning', name: '제주목 관아·산지천 산책', type: 'sight', cost: 0, area: '제주시', note: '제주시 원도심. 산지천 카페 거리와 구제주 감성.' },
            { slot: 'lunch', name: '동문시장 먹자골목 점심', type: 'food', cost: 12000, area: '동문시장', note: '빙떡·순대·고기국수. 시장 안쪽이라 가격이 착해요.' },
            { slot: 'afternoon', name: '제주민속자연사박물관 & 시내 카페', type: 'sight', cost: 1200, area: '제주시', note: '성인 1,200원. 카페 거리에서 편백·감귤 디저트.' },
            { slot: 'evening', name: '제주 흑돼지 저녁', type: 'food', cost: 25000, area: '제주시', note: '흑돼지 1인 200g 20,000원대. 오겹살·목살 조합.' }
          ]
        },
        {
          id: 'gimnyeong', title: '김녕·월정리 해변 액티비티', area: '동부 해변', styles: ['activity', 'relax'], fits: ['kids', 'couple', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '김녕 요트투어·해변 카약', type: 'activity', cost: 35000, area: '김녕', note: '요트·카약 체험은 사전 예약. 바다 날씨를 꼭 확인.' },
            { slot: 'lunch', name: '월정리 해변 카페 점심', type: 'food', cost: 14000, area: '월정리', note: '바다 전망 카페. 해물 파스타·수제 버거.' },
            { slot: 'afternoon', name: '비자림 숲길 산책', type: 'sight', cost: 2000, area: '비자림', note: '어른 입장 약 1,500~2,000원. 삼나무 숲길 산책.' },
            { slot: 'evening', name: '평대리·세화 해변 저녁', type: 'food', cost: 20000, area: '세화', note: '세화항·평대리 식당. 해녀 물회·고기 구이.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '제주시·공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '마지막 해변 산책 & 기념품 쇼핑', type: 'shop', cost: 10000, area: '제주시', note: '감귤 초콜릿·차. 공항 면세점보다 로컬 가게가 저렴해요.' },
            { slot: 'lunch', name: '공항 근처 마지막 점심', type: 'food', cost: 12000, area: '제주시', note: '제주시 국수·보말칼국수.' },
            { slot: 'afternoon', name: '제주공항 이동 & 렌터카 반납', type: 'transport', cost: 0, area: '공항', note: '반납 후 셔틀버스로 터미널 이동. 1시간 30분 전 도착 권장.' },
            { slot: 'evening', name: '제주공항에서 귀국', type: 'transport', cost: 0, area: '공항', note: '국내선 탑승. 신분증 지참.' }
          ]
        }
      ]
    },
    {
      id: 'bangkok',
      name: '방콕',
      country: '태국',
      flag: '🇹🇭',
      code: 'TH',
      tagline: '사원과 야시장, 루프탑이 어우러진 활기찬 도시',
      highlights: ['왕궁', '왓아룬', '짜뚜짝', '루프탑 바'],
      bestFor: '4~5일',
      gradient: ['#3d2a1f', '#b37a3e'],
      flightKRW: 620000,
      lodging: { solo: 55000, couple: 95000, kids: 140000, parents: 125000 },
      transitPassPerDay: 8000,
      airportTransfer: 14000,
      dailyFood: 12000,
      miscPerDay: 4500,
      defaultBudget: 1000000,
      currencyNote: '1바트 약 43원 기준',
      transitNote: 'BTS·MRT·공항철도와 그랩 분담, 공항 왕복 포함',
      checklist: [
        '태국 입국신고(TDAC) 온라인 제출(도착 3일 전)',
        '그랩·Bolt 앱 설치',
        '얇은 긴팔·긴바지(사원 복장: 어깨·무릎 가리기)',
        '모기 기피제·상비약',
        '바트 소액권(200~2,000바트)',
        '선크림·모자'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 첫 저녁', area: '공항·시암', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '수완나품 공항 도착 & 공항철도로 시내 이동', type: 'transport', cost: 0, area: '공항', note: 'ARL로 약 30분. 왕복 공항 이동비는 교통비에 자동 포함돼요.' },
            { slot: 'lunch', name: '호텔 근처 팟타이·쏨땀', type: 'food', cost: 8000, area: '숙소 주변', note: '길거리 한 접시 60~100바트(약 2,500~4,500원).' },
            { slot: 'afternoon', name: '호텔 체크인 & 룸피니 공원 산책', type: 'sight', cost: 0, area: '룸피니', note: '더위를 피해 오후 늦게 산책. 룸피니 공원은 무료.' },
            { slot: 'evening', name: '아시아티크 리버프론트 야시장', type: 'food', cost: 18000, area: '아시아티크', note: '짜오프라야강 무료 셔틀보트. 관람차·기념품·저녁.' }
          ]
        },
        {
          id: 'temples', title: '왕궁·왓포·왓아룬', area: '랏따나꼬신', styles: ['food', 'relax'], fits: ['parents', 'couple', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: '짜오프라야 보트 & 왕궁·왓프라깨우', type: 'sight', cost: 22000, area: '왕궁', note: '외국인 500바트(약 21,500원). 매표 8:30~15:30, 어깨·무릎 가리기.' },
            { slot: 'lunch', name: '왓포 주변 타이 식당', type: 'food', cost: 10000, area: '타티안', note: '왓포 근처 국수집. 12시 전 입장.' },
            { slot: 'afternoon', name: '왓포 와불 & 왓아룬', type: 'sight', cost: 22000, area: '톤부리', note: '왓포 300바트(약 13,000원) + 왓아룬 200바트(약 8,600원). 건너는 배 5바트.' },
            { slot: 'evening', name: '차이나타운 야시장 저녁', type: 'food', cost: 16000, area: '야오와랏', note: '해산물·팟타이·망고밥. 18시 이후 가장 활기차요.' }
          ]
        },
        {
          id: 'chatuchak', title: '짜뚜짝 & 시암 쇼핑', area: '짜뚜짝·시암', styles: ['budget', 'food'], fits: ['solo', 'couple', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '짜뚜짝 주말시장', type: 'shop', cost: 10000, area: '짜뚜짝', note: '토·일 개장(금요일 일부 야시장). MRT 깜펭펫역 2번 출구.' },
            { slot: 'lunch', name: '짜뚜짝 푸드코트', type: 'food', cost: 8000, area: '짜뚜짝', note: '조개구이·팟타이·망고밥. 현금을 준비하세요.' },
            { slot: 'afternoon', name: '시암·아이콘시암 쇼핑', type: 'shop', cost: 15000, area: '시암', note: 'BTS 시암역. 아이콘시암은 강변 무료 셔틀보트 이용.' },
            { slot: 'evening', name: '시암 야시장 저녁', type: 'food', cost: 16000, area: '시암', note: '지파시 야시장. BTS 마지막 열차 시간을 확인하세요.' }
          ]
        },
        {
          id: 'rooftop', title: '룸피니 & 루프탑 야경', area: '룸피니·실롬', styles: ['relax', 'food'], fits: ['couple', 'parents', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: '룸피니 공원 아침 산책', type: 'sight', cost: 0, area: '룸피니', note: '도심 속 공원. 아침 조깅과 습지 구경.' },
            { slot: 'lunch', name: '룸피니 주변 푸드 스트리트', type: 'food', cost: 9000, area: '룸피니', note: '현지 직장인 점심 맛집 밀집. 70~120바트.' },
            { slot: 'afternoon', name: '타이 마사지 & 카페', type: 'activity', cost: 15000, area: '실롬', note: '1시간 마사지 400~600바트. 팁은 별도.' },
            { slot: 'evening', name: '짜오프라야 디너 크루즈 또는 루프탑', type: 'food', cost: 35000, area: '짜오프라야강', note: '크루즈 1,000바트대·루프탑 칵테일 400바트대. 일몰 18시 전후.' }
          ]
        },
        {
          id: 'khaosan', title: '올드시티 & 카오산', area: '올드시티', styles: ['activity', 'budget'], fits: ['solo', 'couple'], priority: 3,
          items: [
            { slot: 'morning', name: '왓 사껫(황금산) 전망대', type: 'sight', cost: 4000, area: '올드시티', note: '입장 100바트. 344계단 위 금탑과 도시 전망.' },
            { slot: 'lunch', name: '카오산 주변 로컬 식당', type: 'food', cost: 8000, area: '카오산', note: '팟씨유·카오팟·과일 스무디. 60~120바트.' },
            { slot: 'afternoon', name: '무아이타이 입문 클래스', type: 'activity', cost: 12000, area: '올드시티', note: '1시간 입문 클래스 500바트대. 사전 예약 권장.' },
            { slot: 'evening', name: '카오산 거리 야시장 저녁', type: 'food', cost: 14000, area: '카오산', note: '길거리 바비큐·스무디. 소지품 관리에 주의.' }
          ]
        },
        {
          id: 'safari', title: '사파리 월드 & 씨라이프', area: '시암·캔차나부리', styles: ['activity', 'relax'], fits: ['kids', 'couple', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '사파리 월드', type: 'activity', cost: 25000, area: '캔차나부리', note: '입장+사파리 버스 약 1,500바트대. 시내에서 차로 1시간.' },
            { slot: 'lunch', name: '사파리 월드 푸드코트', type: 'food', cost: 10000, area: '사파리 월드', note: '공원 내 푸드코트. 아이 간식을 챙기세요.' },
            { slot: 'afternoon', name: '씨라이프 방콕 수족관', type: 'activity', cost: 20000, area: '시암 파라곤', note: '성인 약 1,000바트대. 온라인 할인권을 확인.' },
            { slot: 'evening', name: '시암 파라곤 저녁 & 야경', type: 'food', cost: 18000, area: '시암', note: '푸드코트·레스토랑. BTS 시암역과 바로 연결.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '시암·공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '마지막 마사지·기념품 쇼핑', type: 'shop', cost: 12000, area: '시암', note: '향초·타이차·마카롱. 빅C·테르미널21.' },
            { slot: 'lunch', name: '테르미널21 푸드코트', type: 'food', cost: 8000, area: '아속', note: '1층 식권제 푸드코트. 저렴하고 종류가 많아요.' },
            { slot: 'afternoon', name: '공항철도로 수완나품 공항 이동', type: 'transport', cost: 0, area: '공항', note: 'ARL 약 30분. 국제선 3시간 전 도착 권장.' },
            { slot: 'evening', name: '수완나품 공항에서 귀국', type: 'transport', cost: 0, area: '공항', note: '출국심사·면세점. 남은 바트는 커피·기념품으로 정리.' }
          ]
        }
      ]
    },
    {
      id: 'paris',
      name: '파리',
      country: '프랑스',
      flag: '🇫🇷',
      code: 'FR',
      tagline: '미술관과 카페, 센강 야경이 흐르는 낭만 도시',
      highlights: ['루브르', '에펠탑', '몽마르트르', '베르사유'],
      bestFor: '5~7일',
      gradient: ['#2b2438', '#7d6b92'],
      flightKRW: 1250000,
      lodging: { solo: 150000, couple: 230000, kids: 320000, parents: 290000 },
      transitPassPerDay: 12000,
      airportTransfer: 32000,
      dailyFood: 25000,
      miscPerDay: 10000,
      defaultBudget: 2500000,
      currencyNote: '1유로 약 1,420원 기준',
      transitNote: '메트로·RER 티켓 평균, CDG 공항 왕복 포함',
      checklist: [
        '여권 유효기간 6개월 이상 확인',
        '유럽 플러그 어댑터(둥근 C·E 타입, 230V)',
        'EU 여행자보험(의료비 보장)',
        '교통카드 Navigo Easy 또는 t+ 티켓',
        '소매치기 방지 크로스백',
        '우산·얇은 겉옷(일교차 큼)'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 세느강', area: '공항·시테섬', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '샤를드골 공항 도착 & RER B로 시내 이동', type: 'transport', cost: 0, area: '공항', note: 'RER B 약 35분. 왕복 공항 이동비는 교통비에 자동 포함돼요.' },
            { slot: 'lunch', name: '호텔 근처 카페 점심', type: 'food', cost: 18000, area: '숙소 주변', note: '크루아상·스테이크 프리트 세트 15~20유로대.' },
            { slot: 'afternoon', name: '호텔 체크인 & 세느강 산책', type: 'sight', cost: 0, area: '센강', note: '고서점·퐁뇌프 다리 산책. 체크인은 15시 이후.' },
            { slot: 'evening', name: '동네 비스트로 첫 저녁', type: 'food', cost: 32000, area: '숙소 주변', note: '코스 요리 25~35유로. 19시 전 예약 권장.' }
          ]
        },
        {
          id: 'louvre', title: '루브르 & 오르세', area: '루브르·생제르맹', styles: ['food'], fits: ['parents', 'couple', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: '루브르 박물관', type: 'activity', cost: 46000, area: '루브르', note: '비EEA 성인 32유로(약 45,400원). 화요일 휴관, 시간지정 예약 필수.' },
            { slot: 'lunch', name: '팔레루아얄 정원 카페', type: 'food', cost: 18000, area: '팔레루아얄', note: '루브르 북쪽 정원. 샌드위치·수프 가볍게.' },
            { slot: 'afternoon', name: '오르세 미술관 또는 오랑주리', type: 'activity', cost: 23000, area: '생제르맹', note: '오르세 성인 약 16유로. 인상파 작품 중심.' },
            { slot: 'evening', name: '생제르맹 카페·비스트로 저녁', type: 'food', cost: 30000, area: '생제르맹', note: '레 되 마고·카페 드 플로르 거리 산책 후 저녁.' }
          ]
        },
        {
          id: 'eiffel', title: '에펠탑 & 센강', area: '트로카데로·에펠탑', styles: ['relax', 'activity'], fits: ['couple', 'parents', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: '트로카데로 광장 & 에펠탑 사진', type: 'sight', cost: 0, area: '트로카데로', note: '아침 햇살 아래 에펠탑. 샤요궁 방향이 사진 명소.' },
            { slot: 'lunch', name: '트로카데로 크레페', type: 'food', cost: 15000, area: '트로카데로', note: '갈레트·크레페 10~15유로. 테이크아웃해 공원에서.' },
            { slot: 'afternoon', name: '에펠탑 2층 전망대', type: 'activity', cost: 33000, area: '에펠탑', note: '2층 엘리베이터 23.50유로(약 33,400원). 정상은 36.70유로, 시간지정 예약 권장.' },
            { slot: 'evening', name: '센강 야경 크루즈 & 저녁', type: 'food', cost: 38000, area: '센강', note: '저녁 유람선 약 20유로대 또는 바토무슈. 일몰 시간에 맞추기.' }
          ]
        },
        {
          id: 'montmartre', title: '몽마르트르 & 마레', area: '몽마르트르·마레', styles: ['budget', 'relax'], fits: ['solo', 'couple', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '몽마르트르 언덕 & 사크레쾨르', type: 'sight', cost: 0, area: '몽마르트르', note: '사크레쾨르 대성당 무료. 계단이 많아 편한 신발.' },
            { slot: 'lunch', name: '몽마르트르 골목 크레페·달팽이', type: 'food', cost: 16000, area: '몽마르트르', note: '아베스 광장 주변. 관광객 메뉴 가격을 먼저 확인.' },
            { slot: 'afternoon', name: '마레 지구·보주 광장 산책', type: 'sight', cost: 0, area: '마레', note: '낭만 지구 골목·부티크. 퐁피두 센터 무료 전망대.' },
            { slot: 'evening', name: '마레 와인바 또는 센강 피크닉', type: 'food', cost: 26000, area: '마레', note: '슈퍼에서 빵·치즈·와인을 사서 센강변 피크닉.' }
          ]
        },
        {
          id: 'versailles', title: '베르사유 궁전', area: '베르사유', styles: ['activity'], fits: ['parents', 'couple', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '베르사유 궁전 & 거울의 방', type: 'activity', cost: 35000, area: '베르사유', note: 'RER C로 약 40분. 비EEA 성인 약 32유로, 화요일 휴관.' },
            { slot: 'lunch', name: '베르사유 시내 식당 점심', type: 'food', cost: 18000, area: '베르사유', note: '궁전 앞 광장 식당. 12시 전 입장.' },
            { slot: 'afternoon', name: '트리아농 & 마리 앙투아네트 농장', type: 'sight', cost: 0, area: '베르사유', note: '입장권 포함 구역. 정원 산책·전기차 대여는 별도.' },
            { slot: 'evening', name: '파리 복귀 & 몽파르나스 저녁', type: 'food', cost: 28000, area: '몽파르나스', note: 'RER C로 복귀. 저녁은 몽파르나스 골목 크레페·비스트로.' }
          ]
        },
        {
          id: 'latin', title: '라탱 & 팡테옹', area: '라탱·시테섬', styles: ['budget', 'food'], fits: ['solo', 'parents', 'couple'], priority: 4,
          items: [
            { slot: 'morning', name: '팡테옹 & 라탱 지구 골목', type: 'activity', cost: 18500, area: '라탱', note: '팡테옹 성인 약 13유로. 외관 산책만으로도 좋아요.' },
            { slot: 'lunch', name: '라탱 팔라펠·유대인 거리', type: 'food', cost: 12000, area: '라탱', note: '뤼 데 로지에 팔라펠 샌드위치 8~10유로.' },
            { slot: 'afternoon', name: '룩셈부르크 공원·생쉬피스 광장', type: 'sight', cost: 0, area: '룩셈부르크', note: '공원 산책 후 서점·카페 구경.' },
            { slot: 'evening', name: '노트르담 야경 & 브라스리 저녁', type: 'food', cost: 24000, area: '시테섬', note: '노트르담 대성당 외관과 시테섬 야경, 브라스리 저녁.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '오페라·공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '갤러리 라파예트·마들렌 기념품 쇼핑', type: 'shop', cost: 15000, area: '오페라', note: '택스리펀 여권 지참. 마카롱·버터·와인.' },
            { slot: 'lunch', name: '오페라 지구 카페 점심', type: 'food', cost: 18000, area: '오페라', note: '카페에서 크루아상·오니옹 수프.' },
            { slot: 'afternoon', name: 'RER B로 샤를드골 공항 이동', type: 'transport', cost: 0, area: '공항', note: '약 35분. 국제선 3시간 전 공항 도착 권장.' },
            { slot: 'evening', name: '샤를드골 공항에서 귀국', type: 'transport', cost: 0, area: '공항', note: '출국심사·면세점. 액체류 100ml 규정 확인.' }
          ]
        }
      ]
    }
  ];

  var CITIES_BY_ID = {};
  CITIES.forEach(function (c) { CITIES_BY_ID[c.id] = c; });

  global.TripData = {
    PARTY: PARTY,
    STYLES: STYLES,
    SLOTS: SLOTS,
    SLOT_LABELS: SLOT_LABELS,
    TYPE_LABELS: TYPE_LABELS,
    CITIES: CITIES,
    CITIES_BY_ID: CITIES_BY_ID
  };
})(typeof window !== 'undefined' ? window : globalThis);

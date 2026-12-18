/* HARU TRIP 도시 데이터 (2026-12 기준 공개 요금·정보 확인, 환율·시즌에 따라 변동 가능) */
(function (global) {
  'use strict';

  var PARTY = {
    solo: { label: '혼자', sub: '기본 성인 1명', size: 1, adults: 1, children: 0 },
    couple: { label: '커플·친구', sub: '기본 성인 2명', size: 2, adults: 2, children: 0 },
    kids: { label: '아이 동반', sub: '기본 성인 2명+아이 1명', size: 3, adults: 2, children: 1 },
    parents: { label: '부모님 동반', sub: '기본 성인 3명', size: 3, adults: 3, children: 0 }
  };

  var REGIONS = {
    kr: '한국',
    jp: '일본',
    asia: '동남아·중화권',
    west: '유럽·미주'
  };

  /* 목록에 없는 도시를 직접 입력할 때 권역별 기본 경비·일정 프레임 */
  var CUSTOM_REGIONS = {
    kr: {
      label: '국내', flag: '🇰🇷', code: 'KR', country: '국내',
      flightKRW: 110000, lodging: { solo: 80000, couple: 125000, kids: 165000, parents: 150000 },
      transitPassPerDay: 16000, airportTransfer: 8000, dailyFood: 23000, miscPerDay: 6500, defaultBudget: 650000,
      currencyNote: '원화(KRW) 기준', transitNote: 'KTX·고속버스·항공 왕복과 시내 대중교통·렌터카 기본 이동 포함',
      info: { timezone: '시차 없음', currency: '원화(KRW)', plug: '220V · C·F 타입', apps: '카카오맵·카카오T·현지 교통 앱' },
      checklist: ['신분증·운전면허증(렌터카 대여 시)', '교통카드·현지 교통 앱 설치', '우산·얇은 겉옷(일교차 대비)', '편한 운동화']
    },
    near: {
      label: '근거리(일본·아시아)', flag: '🌏', code: 'ASIA', country: '아시아',
      flightKRW: 520000, lodging: { solo: 70000, couple: 115000, kids: 155000, parents: 140000 },
      transitPassPerDay: 8000, airportTransfer: 18000, dailyFood: 16000, miscPerDay: 5500, defaultBudget: 1000000,
      currencyNote: '현지 통화·환율은 출국 전 은행·카드사 고시 기준 확인', transitNote: '공항 왕복과 대중교통·택시 평균 이동 포함',
      info: { timezone: '현지 시차 확인(동남아·동아시아 대부분 -1~-2시간)', currency: '현지 통화', plug: '국가별 상이(일본 100V A타입·동남아 220V A·C타입)', apps: '그랩·현지 교통 앱·구글맵' },
      checklist: ['여권·무비자 체류 기간 확인', '현지 통화 소액권·카드', 'A·C 타입 변환 플러그(국가별 확인)', '선크림·모기 기피제', '편한 운동화·우산']
    },
    far: {
      label: '장거리(유럽·미주·오세아니아)', flag: '🌍', code: 'WW', country: '해외 장거리',
      flightKRW: 1450000, lodging: { solo: 140000, couple: 220000, kids: 300000, parents: 275000 },
      transitPassPerDay: 14000, airportTransfer: 36000, dailyFood: 27000, miscPerDay: 10000, defaultBudget: 3000000,
      currencyNote: '현지 통화·환율은 출국 전 은행·카드사 고시 기준 확인', transitNote: '공항 왕복과 시내 대중교통·택시 평균 이동 포함',
      info: { timezone: '현지 시차 확인(유럽 -7~-9시간·미주 -13~-17시간)', currency: '현지 통화', plug: '국가별 상이(유럽 230V C·F타입·미국 120V A·B타입)', apps: '현지 교통 앱·구글맵·우버' },
      checklist: ['여권 유효기간 6개월 이상 확인', '전자 여행허가(ESTA·ETA 등) 확인', '컨택리스 카드·현지 통화 소액권', '변환 플러그(국가별 규격 확인)', '여행자보험·우산']
    }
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
      region: 'jp',
      flag: '🇯🇵',
      code: 'JP',
      info: { timezone: '시차 없음', currency: '엔화(JPY)', plug: '100V · A타입', apps: 'Suica·PASMO · 구글맵' },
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
      region: 'jp',
      flag: '🇯🇵',
      code: 'JP',
      info: { timezone: '시차 없음', currency: '엔화(JPY)', plug: '100V · A타입', apps: 'ICOCA·Suica · 구글맵' },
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
      region: 'asia',
      flag: '🇻🇳',
      code: 'VN',
      info: { timezone: '서울보다 -2시간', currency: '동(VND)', plug: '220V · A·C 타입(110V 변환기 일부 필요)', apps: '그랩·구글맵' },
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
      region: 'kr',
      flag: '🇰🇷',
      code: 'KR',
      info: { timezone: '시차 없음', currency: '원화(KRW)', plug: '220V · C·F 타입', apps: '카카오맵·카카오T·렌터카' },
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
      region: 'asia',
      flag: '🇹🇭',
      code: 'TH',
      info: { timezone: '서울보다 -2시간', currency: '바트(THB)', plug: '220V · A·B·C 타입', apps: 'BTS·MRT·그랩·구글맵' },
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
      region: 'west',
      flag: '🇫🇷',
      code: 'FR',
      info: { timezone: '서울보다 -8시간(12월 기준)', currency: '유로(EUR)', plug: '230V · C·E 타입', apps: '메트로·RER·구글맵' },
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
    },
    {
      id: 'busan',
      name: '부산',
      country: '대한민국',
      region: 'kr',
      flag: '🇰🇷',
      code: 'KR',
      info: { timezone: '시차 없음', currency: '원화(KRW)', plug: '220V · C·F 타입', apps: '카카오맵·티머니·카카오T' },
      tagline: '바다와 시장, 언덕 마을이 한 도시에',
      highlights: ['해운대', '감천문화마을', '광안리', '자갈치시장'],
      bestFor: '2~3일',
      gradient: ['#1b3a4b', '#3d8fa8'],
      flightKRW: 140000,
      lodging: { solo: 80000, couple: 130000, kids: 170000, parents: 155000 },
      transitPassPerDay: 15000,
      airportTransfer: 10000,
      dailyFood: 24000,
      miscPerDay: 7000,
      defaultBudget: 700000,
      currencyNote: '원화(KRW) 기준',
      transitNote: '지하철·버스·택시와 김해공항 리무진 왕복 포함',
      checklist: [
        '교통카드(티머니·캐시비)',
        '우산·바람막이(바다 바람 대비)',
        '해운대·광안리 야경용 얇은 겉옷',
        '편한 운동화(언덕·계단)',
        '휴대폰 방수팩(해변)'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 해운대', area: '공항·해운대', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '김해공항 도착 & 해운대로 이동', type: 'transport', cost: 0, area: '공항', note: '리무진버스 약 60분. 왕복 공항 이동비는 교통비에 자동 포함돼요.' },
            { slot: 'lunch', name: '해운대 돼지국밥 첫 끼', type: 'food', cost: 12000, area: '해운대', note: '부산 대표 돼지국밥 한 그릇 9,000~12,000원.' },
            { slot: 'afternoon', name: '호텔 체크인 & 해운대 백사장 산책', type: 'sight', cost: 0, area: '해운대', note: '해변 산책 후 동백섬 산책로까지 이어서 걷기 좋아요.' },
            { slot: 'evening', name: '광안리 야경 & 해산물 저녁', type: 'food', cost: 25000, area: '광안리', note: '광안대교 야경 명소. 저녁은 광안리 횟집·조개구이.' }
          ]
        },
        {
          id: 'haeundae', title: '블루라인파크 & 달맞이길', area: '청사포·달맞이', styles: ['relax', 'activity'], fits: ['couple', 'kids', 'parents', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: '해운대 블루라인파크 스카이캡슐', type: 'activity', cost: 22000, area: '청사포', note: '해변열차 약 12,000원, 스카이캡슐 2인 약 44,000원. 온라인 예약 권장.' },
            { slot: 'lunch', name: '청사포 해녀촌 해물라면', type: 'food', cost: 14000, area: '청사포', note: '해녀촌 라면·해물찜. 바다 전망 자리가 인기예요.' },
            { slot: 'afternoon', name: '달맞이길 카페거리 산책', type: 'sight', cost: 0, area: '달맞이', note: '언덕길 카페에서 바다 전망. 마을버스로 이동 가능.' },
            { slot: 'evening', name: '해운대 밀면·수육 저녁', type: 'food', cost: 18000, area: '해운대', note: '부산 밀면 한 그릇 9,000~11,000원. 수육과 함께.' }
          ]
        },
        {
          id: 'gamcheon', title: '감천문화마을 & 송도', area: '감천·송도', styles: ['activity', 'budget'], fits: ['couple', 'kids', 'solo', 'parents'], priority: 5,
          items: [
            { slot: 'morning', name: '감천문화마을 골목 투어', type: 'sight', cost: 0, area: '감천동', note: '주민 거주 지역이라 조용히 관람. 9시~18시 운영.' },
            { slot: 'lunch', name: '송도 조개구이 점심', type: 'food', cost: 16000, area: '송도', note: '송도 해변 식당가. 계절 해산물 가격을 먼저 확인하세요.' },
            { slot: 'afternoon', name: '송도 해상케이블카 & 용궁구름다리', type: 'activity', cost: 15000, area: '송도', note: '일반 캐빈 기준. 크리스탈 캐빈은 약 25,000원.' },
            { slot: 'evening', name: '남포동·자갈치 야시장 저녁', type: 'food', cost: 22000, area: '남포동', note: 'BIFF 광장 길거리 음식과 자갈치 야시장.' }
          ]
        },
        {
          id: 'jagalchi', title: '자갈치시장 & 흰여울문화마을', area: '자갈치·영도', styles: ['food', 'relax'], fits: ['solo', 'couple', 'parents', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '자갈치시장 아침 구경', type: 'sight', cost: 0, area: '자갈치', note: '2층 손질 후 초장에 먹는 방식. 시세 확인이 필수예요.' },
            { slot: 'lunch', name: '자갈치 회·매운탕 점심', type: 'food', cost: 25000, area: '자갈치', note: '2인 기준 5~7만 원대. 활어 시세를 먼저 물어보세요.' },
            { slot: 'afternoon', name: '흰여울문화마을 & 절영해안산책로', type: 'sight', cost: 0, area: '영도', note: '바다 절벽 마을. 계단이 많아 편한 신발이 좋아요.' },
            { slot: 'evening', name: '태종대 해안 산책 & 카페', type: 'sight', cost: 0, area: '태종대', note: '해안 절벽 산책 후 카페에서 일몰 감상.' }
          ]
        },
        {
          id: 'gwangalli', title: '광안리 & 황령산 전망', area: '광안리·황령산', styles: ['relax'], fits: ['couple', 'parents', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '민락수변공원 아침 산책', type: 'sight', cost: 0, area: '민락동', note: '광안대교를 마주 보는 수변 산책로.' },
            { slot: 'lunch', name: '광안리 브런치 카페', type: 'food', cost: 17000, area: '광안리', note: '해변 카페에서 브런치. 주말 웨이팅이 있어요.' },
            { slot: 'afternoon', name: '황령산 봉수대 전망대', type: 'sight', cost: 0, area: '황령산', note: '도시와 바다 전망. 봉수대까지 도보 20분.' },
            { slot: 'evening', name: '광안리 조개구이 저녁', type: 'food', cost: 28000, area: '광안리', note: '바다 전망 식당은 예약을 권장해요.' }
          ]
        },
        {
          id: 'seomyeon', title: '서면 미식 & 전포카페거리', area: '서면·전포', styles: ['food', 'budget'], fits: ['solo', 'couple', 'kids'], priority: 3,
          items: [
            { slot: 'morning', name: '부산시민공원 산책', type: 'sight', cost: 0, area: '부산시민공원', note: '옛 하야리아 부대 자리 대형 공원. 무료 입장.' },
            { slot: 'lunch', name: '서면 삼겹살·밀면 점심', type: 'food', cost: 16000, area: '서면', note: '서면 골목 식당가. 점심 세트가 저렴해요.' },
            { slot: 'afternoon', name: '전포카페거리 & 서면 쇼핑', type: 'shop', cost: 15000, area: '전포동', note: '레트로 카페 거리와 서면 지하상가 쇼핑.' },
            { slot: 'evening', name: '서면 포차·야식 저녁', type: 'food', cost: 20000, area: '서면', note: '서면 밤거리 포차. 2차는 카페에서.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '해운대·김해공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '해운대 시장 기념품 쇼핑', type: 'shop', cost: 12000, area: '해운대', note: '건어물·기념품. 택배 접수 가능.' },
            { slot: 'lunch', name: '해운대 돼지국밥 마지막 식사', type: 'food', cost: 12000, area: '해운대', note: '공항 이동 전 든든하게 먹기 좋아요.' },
            { slot: 'afternoon', name: '김해공항으로 이동 & 면세점', type: 'transport', cost: 0, area: '공항', note: '리무진 60분. 국내선 1시간 전 공항 도착 권장.' },
            { slot: 'evening', name: '귀가', type: 'transport', cost: 0, area: '공항', note: '짐 정리 후 탑승.' }
          ]
        }
      ]
    },
    {
      id: 'gyeongju',
      name: '경주',
      country: '대한민국',
      region: 'kr',
      flag: '🇰🇷',
      code: 'KR',
      info: { timezone: '시차 없음', currency: '원화(KRW)', plug: '220V · C·F 타입', apps: '카카오맵·시내버스·카카오T' },
      tagline: '천년 신라의 흔적을 걷는 역사 여행',
      highlights: ['불국사', '첨성대', '동궁과 월지', '교촌한옥마을'],
      bestFor: '2~3일',
      gradient: ['#3d2f1f', '#9a7b4f'],
      flightKRW: 110000,
      lodging: { solo: 70000, couple: 110000, kids: 145000, parents: 135000 },
      transitPassPerDay: 12000,
      airportTransfer: 8000,
      dailyFood: 22000,
      miscPerDay: 6000,
      defaultBudget: 600000,
      currencyNote: '원화(KRW) 기준',
      transitNote: 'KTX·고속버스 왕복과 시내버스·택시 이동 포함',
      checklist: [
        'KTX·고속버스 모바일 승차권',
        '교통카드·시내버스 노선 확인',
        '편한 신발(유적지 도보 많음)',
        '우산·모자(햇빛 차단)',
        '야간 조명 관람용 보조배터리'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 봉리단길', area: '경주역·시내', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '경주역·터미널 도착 & 시내 이동', type: 'transport', cost: 0, area: '경주역', note: 'KTX 신경주역에서 시내버스 약 30분. 왕복 이동비는 교통비에 포함.' },
            { slot: 'lunch', name: '경주 쌈밥 첫 끼', type: 'food', cost: 14000, area: '시내', note: '쌈밥 한 상 13,000~16,000원. 반찬이 풍성해요.' },
            { slot: 'afternoon', name: '호텔 체크인 & 봉리단길 산책', type: 'sight', cost: 0, area: '봉리단길', note: '옛 골목을 바꾼 카페·소품숍 거리.' },
            { slot: 'evening', name: '황리단길 저녁', type: 'food', cost: 20000, area: '황리단길', note: '한옥 개조 식당·카페가 모여 있어요.' }
          ]
        },
        {
          id: 'bulguksa', title: '불국사 & 석굴암', area: '불국사·토함산', styles: ['activity'], fits: ['parents', 'couple', 'solo', 'kids'], priority: 5,
          items: [
            { slot: 'morning', name: '불국사 & 다보탑', type: 'activity', cost: 6000, area: '불국사', note: '성인 6,000원. 오전 9시 이전 입장이 한산해요.' },
            { slot: 'lunch', name: '불국사 초원 국수 점심', type: 'food', cost: 11000, area: '불국사', note: '불국사 입구 식당가. 국수·산채비빔밥.' },
            { slot: 'afternoon', name: '석굴암 & 토함산 산책', type: 'activity', cost: 0, area: '석굴암', note: '불국사 입장권 포함. 셔틀버스로 약 10분.' },
            { slot: 'evening', name: '보문호 야경 산책', type: 'sight', cost: 0, area: '보문호', note: '호수 둘레 산책로와 야경.' }
          ]
        },
        {
          id: 'cheomseongdae', title: '첨성대 & 동궁과 월지', area: '중부 유적지', styles: ['budget', 'relax'], fits: ['parents', 'couple', 'solo', 'kids'], priority: 5,
          items: [
            { slot: 'morning', name: '첨성대 & 대릉원 고분군', type: 'sight', cost: 0, area: '중부', note: '무료 개방 유적지. 이른 아침 산책이 좋아요.' },
            { slot: 'lunch', name: '경주 한정식 점심', type: 'food', cost: 18000, area: '시내', note: '한정식 1인 18,000~25,000원. 예약 권장.' },
            { slot: 'afternoon', name: '국립경주박물관', type: 'sight', cost: 0, area: '인왕동', note: '상설전시 무료. 월요일 휴관.' },
            { slot: 'evening', name: '동궁과 월지 야경', type: 'activity', cost: 3000, area: '동궁과 월지', note: '성인 3,000원. 일몰 직후 조명이 켜져요.' }
          ]
        },
        {
          id: 'woljeonggyo', title: '월정교 & 교촌한옥마을', area: '교촌·낭산', styles: ['relax', 'food'], fits: ['couple', 'parents', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '월정교 & 교촌한옥마을', type: 'sight', cost: 0, area: '교촌', note: '월정교 야간 조명이 유명. 한옥 골목 산책.' },
            { slot: 'lunch', name: '교촌 한옥 카페 점심', type: 'food', cost: 12000, area: '교촌', note: '한옥 카페에서 간단한 점심과 전통차.' },
            { slot: 'afternoon', name: '한복 대여 & 유적지 사진 산책', type: 'activity', cost: 20000, area: '황남동', note: '대여 2시간 기준 15,000~25,000원.' },
            { slot: 'evening', name: '황리단길 한우·육회 저녁', type: 'food', cost: 25000, area: '황리단길', note: '한우·육회 1인 25,000원대.' }
          ]
        },
        {
          id: 'bomun', title: '보문호 & 경주월드', area: '보문단지', styles: ['activity', 'relax'], fits: ['kids', 'couple', 'solo', 'parents'], priority: 4,
          items: [
            { slot: 'morning', name: '보문호수 자전거 산책', type: 'activity', cost: 12000, area: '보문호', note: '자전거 대여 1시간 약 10,000원. 호수 둘레가 평탄해요.' },
            { slot: 'lunch', name: '보문단지 푸드코트 점심', type: 'food', cost: 13000, area: '보문단지', note: '호텔·리조트 푸드코트가 모여 있어요.' },
            { slot: 'afternoon', name: '경주월드 자유이용권', type: 'activity', cost: 42000, area: '경주월드', note: '성인 종일권 약 42,000원. 온라인 예매가 저렴.' },
            { slot: 'evening', name: '보문단지 레스토랑 저녁', type: 'food', cost: 22000, area: '보문단지', note: '한식·양식 레스토랑. 주말 예약 권장.' }
          ]
        },
        {
          id: 'yangdong', title: '양동마을 & 문무대왕릉', area: '안강·감포', styles: ['budget', 'activity'], fits: ['parents', 'solo', 'couple'], priority: 3,
          items: [
            { slot: 'morning', name: '양동마을 & 설총묘', type: 'sight', cost: 4000, area: '양동마을', note: '성인 4,000원. 유네스코 세계유산 전통마을.' },
            { slot: 'lunch', name: '안강 시장 국밥 점심', type: 'food', cost: 10000, area: '안강', note: '시장 국밥·막국수 한 그릇 8,000~10,000원.' },
            { slot: 'afternoon', name: '감포항 & 문무대왕릉', type: 'sight', cost: 0, area: '감포', note: '바다에 잠긴 수중릉. 일몰 시간대가 좋아요.' },
            { slot: 'evening', name: '감포 해산물 저녁', type: 'food', cost: 24000, area: '감포', note: '회·매운탕 1인 20,000원대.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀가', area: '경주시내·역', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '경주 중앙시장 기념품 쇼핑', type: 'shop', cost: 10000, area: '중앙시장', note: '경주빵·기념품. 간단한 아침 노점도 있어요.' },
            { slot: 'lunch', name: '터미널 주변 마지막 점심', type: 'food', cost: 11000, area: '시내', note: '출발 전 가볍게 먹기 좋은 국밥·분식.' },
            { slot: 'afternoon', name: '신경주역 이동 & 열차 탑승', type: 'transport', cost: 0, area: '경주역', note: 'KTX 탑승 30분 전 도착 권장.' },
            { slot: 'evening', name: '귀가', type: 'transport', cost: 0, area: '경주역', note: '열차 안에서 짐 정리.' }
          ]
        }
      ]
    },
    {
      id: 'gangneung',
      name: '강릉',
      country: '대한민국',
      region: 'kr',
      flag: '🇰🇷',
      code: 'KR',
      info: { timezone: '시차 없음', currency: '원화(KRW)', plug: '220V · C·F 타입', apps: '카카오맵·카카오T·렌터카' },
      tagline: '동해안 바다와 커피, KTX로 떠나는 힐링',
      highlights: ['경포해변', '안목 커피거리', '정동진', '오죽헌'],
      bestFor: '2~3일',
      gradient: ['#173a4d', '#5b9bb8'],
      flightKRW: 80000,
      lodging: { solo: 75000, couple: 120000, kids: 160000, parents: 145000 },
      transitPassPerDay: 18000,
      airportTransfer: 6000,
      dailyFood: 23000,
      miscPerDay: 6500,
      defaultBudget: 650000,
      currencyNote: '원화(KRW) 기준',
      transitNote: 'KTX·고속버스 왕복과 렌터카·택시 이동 포함',
      checklist: [
        'KTX·고속버스 모바일 승차권',
        '렌터카 예약증 또는 교통카드',
        '우산·바람막이(동해 바람)',
        '선크림·선글라스(해변)',
        '커피거리 산책용 편한 신발'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 경포호', area: '강릉역·경포', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '강릉역 도착 & 렌터카 수령', type: 'transport', cost: 0, area: '강릉역', note: '렌터카는 사전 예약이 저렴. 왕복 이동비는 교통비에 포함.' },
            { slot: 'lunch', name: '강릉 초당 순두부 첫 끼', type: 'food', cost: 11000, area: '초당동', note: '짭짤한 초당 순두부 한 모 10,000원 전후.' },
            { slot: 'afternoon', name: '호텔 체크인 & 경포호 산책', type: 'sight', cost: 0, area: '경포호', note: '호수 둘레 산책로와 경포대 구경.' },
            { slot: 'evening', name: '경포해변 저녁', type: 'food', cost: 22000, area: '경포해변', note: '해변 식당가에서 회·물회.' }
          ]
        },
        {
          id: 'gyeongpo', title: '경포대 & 해변 액티비티', area: '경포·사천', styles: ['relax', 'activity'], fits: ['couple', 'kids', 'solo', 'parents'], priority: 5,
          items: [
            { slot: 'morning', name: '경포대 & 경포호 자전거', type: 'activity', cost: 10000, area: '경포호', note: '자전거 대여 1시간 약 10,000원. 평탄한 코스.' },
            { slot: 'lunch', name: '경포해변 카페 점심', type: 'food', cost: 16000, area: '경포해변', note: '오션뷰 카페 브런치와 파스타.' },
            { slot: 'afternoon', name: '경포해변 서핑 체험', type: 'activity', cost: 35000, area: '경포해변', note: '초보 강습 2시간 약 35,000원. 여름 성수기 예약 필수.' },
            { slot: 'evening', name: '안목 해변 레스토랑 저녁', type: 'food', cost: 23000, area: '안목', note: '바다 전망 레스토랑. 일몰 시간대 인기.' }
          ]
        },
        {
          id: 'anmok', title: '안목 커피거리 & 중앙시장', area: '안목·강릉시내', styles: ['food', 'budget'], fits: ['solo', 'couple', 'parents', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '안목해변 커피거리', type: 'food', cost: 9000, area: '안목', note: '카페 거리에서 아메리카노 4,000~6,000원과 바다 전망.' },
            { slot: 'lunch', name: '강릉 중앙시장 닭강정·모둠전', type: 'food', cost: 15000, area: '중앙시장', note: '시장 대표 간식. 즉석 모둠전은 줄이 길어요.' },
            { slot: 'afternoon', name: '안목해변 산책 & 커피 투어', type: 'sight', cost: 0, area: '안목', note: '로스터리 카페 구경과 해변 산책.' },
            { slot: 'evening', name: '솔향기길 해변 저녁', type: 'food', cost: 22000, area: '솔향기길', note: '소나무 숲길 산책 후 해변 식당에서 저녁.' }
          ]
        },
        {
          id: 'ojukheon', title: '오죽헌 & 선교장', area: '강릉시내', styles: ['relax', 'budget'], fits: ['parents', 'couple', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '오죽헌 & 시립박물관', type: 'activity', cost: 5000, area: '죽헌동', note: '성인 3,000원(오죽헌·박물관 통합).' },
            { slot: 'lunch', name: '강릉 한정식 점심', type: 'food', cost: 18000, area: '시내', note: '한정식 1인 18,000원 전후.' },
            { slot: 'afternoon', name: '선교장 한옥마을 산책', type: 'sight', cost: 5000, area: '운정동', note: '조선시대 한옥과 연못. 관람료 성인 5,000원.' },
            { slot: 'evening', name: '강릉 감자옹심이 저녁', type: 'food', cost: 15000, area: '시내', note: '감자옹심이·강릉식 닭볶음탕 한 상.' }
          ]
        },
        {
          id: 'jeongdongjin', title: '정동진 & 바다 열차', area: '정동진', styles: ['activity', 'relax'], fits: ['couple', 'parents', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: '정동진 해돋이 & 해안 산책', type: 'sight', cost: 0, area: '정동진', note: '일출 시간 확인. 겨울 해돋이가 특히 유명해요.' },
            { slot: 'lunch', name: '정동진 해변 짬뽕 점심', type: 'food', cost: 13000, area: '정동진', note: '해변 식당가 짬뽕·해물라면.' },
            { slot: 'afternoon', name: '정동진 썬크루즈 & 통일공원', type: 'sight', cost: 5000, area: '정동진', note: '썬크루즈 전망대 입장료 성인 5,000원.' },
            { slot: 'evening', name: '정동진 카페 & 일몰', type: 'food', cost: 12000, area: '정동진', note: '바다 카페에서 일몰 감상 후 숙소로.' }
          ]
        },
        {
          id: 'daegwallyeong', title: '대관령 양떼목장 & 삼양목장', area: '대관령', styles: ['activity', 'relax'], fits: ['kids', 'couple', 'solo', 'parents'], priority: 5,
          items: [
            { slot: 'morning', name: '대관령 양떼목장', type: 'activity', cost: 13000, area: '대관령', note: '성인 입장료 약 13,000원. 먹이주기 체험 가능.' },
            { slot: 'lunch', name: '대관령 고기국수 점심', type: 'food', cost: 13000, area: '대관령', note: '강원도 고기국수 한 그릇 12,000원 전후.' },
            { slot: 'afternoon', name: '삼양목장 & 풍력단지', type: 'activity', cost: 15000, area: '대관령', note: '성인 입장료 약 15,000원. 고원 풍경과 풍력발전기.' },
            { slot: 'evening', name: '강릉역 주변 숯불 닭갈비 저녁', type: 'food', cost: 19000, area: '강릉역', note: '숯불 닭갈비 1인 18,000원 전후.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀가', area: '강릉시내·역', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '강릉 중앙시장 기념품 쇼핑', type: 'shop', cost: 10000, area: '중앙시장', note: '건어물·커피 기념품. 택배 접수 가능.' },
            { slot: 'lunch', name: '강릉역 주변 마지막 점심', type: 'food', cost: 12000, area: '강릉역', note: '역 주변 국밥·분식.' },
            { slot: 'afternoon', name: '렌터카 반납 & KTX 탑승', type: 'transport', cost: 0, area: '강릉역', note: '주유 후 반납. 열차 30분 전 도착.' },
            { slot: 'evening', name: '귀가', type: 'transport', cost: 0, area: '강릉역', note: '열차 안에서 짐 정리.' }
          ]
        }
      ]
    },
    {
      id: 'fukuoka',
      name: '후쿠오카',
      country: '일본',
      region: 'jp',
      flag: '🇯🇵',
      code: 'JP',
      info: { timezone: '시차 없음', currency: '엔화(JPY)', plug: '100V · A타입', apps: '후쿠오카 지하철·ICOCA·구글맵' },
      tagline: '라멘과 야타이, 바다까지 가까운 가성비 일본 여행',
      highlights: ['하카타', '다자이후', '오호리공원', '모모치해변'],
      bestFor: '2~3일',
      gradient: ['#2b2635', '#8f6f5a'],
      flightKRW: 280000,
      lodging: { solo: 65000, couple: 105000, kids: 140000, parents: 125000 },
      transitPassPerDay: 6000,
      airportTransfer: 8000,
      dailyFood: 15000,
      miscPerDay: 5000,
      defaultBudget: 950000,
      currencyNote: '100엔 약 940원 기준',
      transitNote: '지하철·버스·니시테츠 이동과 공항 왕복 포함',
      checklist: [
        'ICOCA·Suica 또는 모바일 교통카드',
        '엔화 현금 2~3만 엔',
        'A타입 변환 플러그(일본 100V)',
        '우산(갑작스러운 소나기)',
        '편한 운동화(하카타·텐진 도보)'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 하카타', area: '공항·하카타', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '후쿠오카공항 도착 & 하카타로 이동', type: 'transport', cost: 0, area: '공항', note: '지하철 2정거장 약 5분. 공항이 시내와 가까워요.' },
            { slot: 'lunch', name: '하카타 라멘 첫 끼', type: 'food', cost: 10000, area: '하카타', note: '돈코츠 라멘 한 그릇 800~1,100엔.' },
            { slot: 'afternoon', name: '호텔 체크인 & 캐널시티 구경', type: 'sight', cost: 0, area: '하카타', note: '캐널시티 분수쇼와 쇼핑몰 구경.' },
            { slot: 'evening', name: '나카스 야타이 포장마차 저녁', type: 'food', cost: 22000, area: '나카스', note: '야타이 라멘·구운 조개. 현금 준비가 편해요.' }
          ]
        },
        {
          id: 'dazaifu', title: '다자이후 & 규슈박물관', area: '다자이후', styles: ['activity', 'relax'], fits: ['parents', 'couple', 'solo', 'kids'], priority: 5,
          items: [
            { slot: 'morning', name: '다자이후 텐만구', type: 'sight', cost: 0, area: '다자이후', note: '학문의 신을 모신 신사. 경내 무료.' },
            { slot: 'lunch', name: '다자이후 우메가에모치·명란', type: 'food', cost: 12000, area: '다자이후', note: '참배길 매화떡과 명란젓 오니기리.' },
            { slot: 'afternoon', name: '규슈 국립박물관', type: 'activity', cost: 10000, area: '다자이후', note: '교류전 입장료 약 1,000엔대. 월요일 휴관.' },
            { slot: 'evening', name: '텐진 미식 거리 저녁', type: 'food', cost: 18000, area: '텐진', note: '모츠나베·스시 1인 1,500~2,000엔대.' }
          ]
        },
        {
          id: 'tenjin', title: '텐진 & 오호리공원', area: '텐진·오호리', styles: ['relax', 'food'], fits: ['couple', 'parents', 'solo', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '오호리공원 산책', type: 'sight', cost: 0, area: '오호리', note: '호수 둘레 2km 산책로. 봄에는 벚꽃 명소.' },
            { slot: 'lunch', name: '텐진 백화점 식당가 점심', type: 'food', cost: 14000, area: '텐진', note: '이와타야·다이묘 백화점 식당가.' },
            { slot: 'afternoon', name: '텐진 지하상가 쇼핑', type: 'shop', cost: 12000, area: '텐진', note: '텐진 지하상가와 파르코 구경.' },
            { slot: 'evening', name: '텐진 교자·모츠나베 저녁', type: 'food', cost: 18000, area: '텐진', note: '교자 1인 1,000엔 전후. 모츠나베는 예약 권장.' }
          ]
        },
        {
          id: 'yanagawa', title: '야나가와 뱃놀이', area: '야나가와', styles: ['relax', 'activity'], fits: ['parents', 'couple', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '야나가와 수로 뱃놀이', type: 'activity', cost: 18000, area: '야나가와', note: '니시테츠 특급 약 50분. 뱃삯 성인 약 1,800엔.' },
            { slot: 'lunch', name: '야나가와 장어덮밥 점심', type: 'food', cost: 25000, area: '야나가와', note: '우나기 세이로무시 1인 3,000~4,000엔.' },
            { slot: 'afternoon', name: '야나가와 수향 산책', type: 'sight', cost: 0, area: '야나가와', note: '물의 도시 골목과 오쿠라 저택.' },
            { slot: 'evening', name: '하카타로 돌아와 마지막 저녁', type: 'food', cost: 18000, area: '하카타', note: '하카타역 주변 라멘·스시.' }
          ]
        },
        {
          id: 'momochi', title: '모모치해변 & 후쿠오카타워', area: '모모치·마린월드', styles: ['activity', 'relax'], fits: ['kids', 'couple', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '모모치해변 산책', type: 'sight', cost: 0, area: '모모치', note: '시내에서 지하철로 15분. 해변과 후쿠오카타워 전경.' },
            { slot: 'lunch', name: '마린월드 푸드코트 점심', type: 'food', cost: 13000, area: '모모치', note: '해변 상업시설 푸드코트.' },
            { slot: 'afternoon', name: '후쿠오카타워 전망대', type: 'activity', cost: 8000, area: '모모치', note: '전망대 성인 약 800엔. 저녁 야경도 좋아요.' },
            { slot: 'evening', name: '하카타 야키토리 저녁', type: 'food', cost: 18000, area: '하카타', note: '야키토리 1인 1,500엔대.' }
          ]
        },
        {
          id: 'canal', title: '하카타 미식 & 쇼핑', area: '하카타·캐널시티', styles: ['food', 'budget'], fits: ['solo', 'couple', 'kids', 'parents'], priority: 3,
          items: [
            { slot: 'morning', name: '하카타 시장 아침 구경', type: 'sight', cost: 0, area: '하카타', note: '명란·건어물·과일 시장. 아침 겸 간식.' },
            { slot: 'lunch', name: '하카타 멘타이코·우동 점심', type: 'food', cost: 10000, area: '하카타', note: '명란 우동·온천 달걀.' },
            { slot: 'afternoon', name: '캐널시티 & 아미플라자 쇼핑', type: 'shop', cost: 12000, area: '하카타', note: '드럭스토어·기념품 쇼핑. 면세 가능.' },
            { slot: 'evening', name: '하카타 역 주변 이자카야 저녁', type: 'food', cost: 20000, area: '하카타', note: '하카타역 골목 이자카야. 오후 6시 전 입장 권장.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '하카타·공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '하카타역 명란·기념품 쇼핑', type: 'shop', cost: 10000, area: '하카타', note: '하카타역 이치란·명란 기념품. 면세점 위치 확인.' },
            { slot: 'lunch', name: '하카타역 주변 마지막 점심', type: 'food', cost: 10000, area: '하카타', note: '역내 에키벤·라멘.' },
            { slot: 'afternoon', name: '후쿠오카공항으로 이동 & 면세점', type: 'transport', cost: 0, area: '공항', note: '지하철 5분. 국제선 2시간 전 도착 권장.' },
            { slot: 'evening', name: '귀국', type: 'transport', cost: 0, area: '공항', note: '남은 엔화는 공항에서 정리.' }
          ]
        }
      ]
    },
    {
      id: 'sapporo',
      name: '삿포로',
      country: '일본',
      region: 'jp',
      flag: '🇯🇵',
      code: 'JP',
      info: { timezone: '시차 없음', currency: '엔화(JPY)', plug: '100V · A타입', apps: '지하철·IC카드·구글맵' },
      tagline: '눈과 라멘, 맥주와 오타루까지 겨울 감성 가득',
      highlights: ['오도리공원', '스스키노', '오타루', '시로이코이비토'],
      bestFor: '3~4일',
      gradient: ['#22344a', '#8ab0d0'],
      flightKRW: 520000,
      lodging: { solo: 75000, couple: 125000, kids: 165000, parents: 150000 },
      transitPassPerDay: 6500,
      airportTransfer: 22000,
      dailyFood: 17000,
      miscPerDay: 5500,
      defaultBudget: 1300000,
      currencyNote: '100엔 약 940원 기준',
      transitNote: '지하철·전철·버스와 신치토세공항 JR 왕복 포함',
      checklist: [
        '방한 장갑·목도리·핫팩(겨울 기준)',
        '방수 부츠·미끄럼 방지 신발',
        'A타입 변환 플러그(일본 100V)',
        'IC카드(Kitaca·Suica)',
        '보습 크림·립밤(건조한 공기)'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 삿포로역', area: '공항·삿포로역', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '신치토세공항 도착 & 삿포로역 이동', type: 'transport', cost: 0, area: '공항', note: 'JR 쾌속 에어포트 약 37분. 왕복 이동비는 교통비에 포함.' },
            { slot: 'lunch', name: '삿포로역 라멘 공화국 첫 끼', type: 'food', cost: 11000, area: '삿포로역', note: '역내 라멘집 8곳. 미소 라멘 900~1,200엔.' },
            { slot: 'afternoon', name: '호텔 체크인 & 오도리공원 산책', type: 'sight', cost: 0, area: '오도리', note: '겨울에는 눈 조명·오도리 파크가 열려요.' },
            { slot: 'evening', name: '스스키노 징기스칸 저녁', type: 'food', cost: 22000, area: '스스키노', note: '징기스칸 1인 2,000~3,000엔. 인기집은 예약.' }
          ]
        },
        {
          id: 'otaru', title: '오타루 운하 & 사카이마치', area: '오타루', styles: ['relax', 'food'], fits: ['couple', 'parents', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: '오타루 운하 산책', type: 'sight', cost: 0, area: '오타루', note: 'JR 쾌속 약 35분. 운하 사진 명소.' },
            { slot: 'lunch', name: '오타루 스시·해산물덮밥 점심', type: 'food', cost: 22000, area: '오타루', note: '산시로 상점가 스시 1인 2,500엔대.' },
            { slot: 'afternoon', name: '사카이마치 카페·유리 공방', type: 'sight', cost: 5000, area: '오타루', note: '오르골당·키타이치 가라스 홋카이도 본점.' },
            { slot: 'evening', name: '삿포로 복귀 & 스프카레 저녁', type: 'food', cost: 18000, area: '삿포로', note: '스프카레 1인 1,300엔 전후.' }
          ]
        },
        {
          id: 'odori', title: '오도리 & 삿포로 시계탑', area: '오도리·삿포로역', styles: ['budget', 'activity'], fits: ['parents', 'couple', 'solo', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '삿포로 시간대 시계탑', type: 'sight', cost: 4000, area: '오도리', note: '관람료 성인 200엔. 도심 속 역사 건물.' },
            { slot: 'lunch', name: '오도리 백화점 식당가 점심', type: 'food', cost: 13000, area: '오도리', note: '오도리 백화점 세이카·파르코 식당가.' },
            { slot: 'afternoon', name: '홋카이도청사 & 오도리 파크', type: 'sight', cost: 0, area: '오도리', note: '구 홋카이도청사 정원 산책. 무료.' },
            { slot: 'evening', name: '스스키노 라멘 골목 저녁', type: 'food', cost: 15000, area: '스스키노', note: '라멘요코초 좁은 골목 라멘집.' }
          ]
        },
        {
          id: 'shiroi', title: '시로이코이비토 & 맥주박물관', area: '시오토이·히가시구', styles: ['activity', 'food'], fits: ['kids', 'couple', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '시로이코이비토 파크', type: 'activity', cost: 15000, area: '시오토이', note: '입장료 성인 약 1,000엔. 쿠키 만들기 체험 별도.' },
            { slot: 'lunch', name: '시오토이 아울렛 점심', type: 'food', cost: 14000, area: '시오토이', note: '아울렛 푸드코트.' },
            { slot: 'afternoon', name: '삿포로 맥주박물관', type: 'activity', cost: 10000, area: '히가시구', note: '견학 무료, 시음권은 유료(약 1,000엔).' },
            { slot: 'evening', name: '스프카레·스시 저녁', type: 'food', cost: 20000, area: '삿포로', note: '스프카레 한 그릇 1,300엔대.' }
          ]
        },
        {
          id: 'moerenuma', title: '모에레누마 & 징기스칸', area: '모에레누마·스스키노', styles: ['relax', 'budget'], fits: ['couple', 'parents', 'solo', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '모에레누마 공원', type: 'sight', cost: 0, area: '모에레누마', note: '이사무 노구치 설계 공원. 무료, 지하철 환승 버스.' },
            { slot: 'lunch', name: '히가시구 카페 점심', type: 'food', cost: 13000, area: '히가시구', note: '공원 근처 카페에서 간단히.' },
            { slot: 'afternoon', name: '삿포로 팩토리 & 기념품 쇼핑', type: 'shop', cost: 10000, area: '히가시구', note: '홋카이도 과자·기념품 쇼핑.' },
            { slot: 'evening', name: '스스키노 양고기 구이 저녁', type: 'food', cost: 22000, area: '스스키노', note: '양고기 구이 1인 2,000엔 전후.' }
          ]
        },
        {
          id: 'winter', title: '홋카이도 겨울 액티비티', area: '삿포로 근교', styles: ['activity'], fits: ['kids', 'couple', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: '삿포로 국제 스키장·눈놀이', type: 'activity', cost: 32000, area: '삿포로 근교', note: '리프트 1일권 약 5,000엔대. 초보 강습 별도.' },
            { slot: 'lunch', name: '스키장 산장 카레 점심', type: 'food', cost: 13000, area: '스키장', note: '산장 카레·라멘. 따뜻한 육수.' },
            { slot: 'afternoon', name: '조잔케이 온천 당일 체험', type: 'activity', cost: 12000, area: '조잔케이', note: '삿포로 근교 온천. 당일 입욕료 약 1,000엔.' },
            { slot: 'evening', name: '스스키노 야키니쿠 저녁', type: 'food', cost: 25000, area: '스스키노', note: '홋카이도산 소고기 야키니쿠.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '삿포로역·공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '삿포로역 홋카이도 기념품 쇼핑', type: 'shop', cost: 12000, area: '삿포로역', note: '롯카테이·이시야·백색연인 기념품.' },
            { slot: 'lunch', name: '삿포로역 주변 마지막 점심', type: 'food', cost: 11000, area: '삿포로역', note: '역내 에키벤·라멘.' },
            { slot: 'afternoon', name: '신치토세공항으로 이동 & 면세점', type: 'transport', cost: 0, area: '공항', note: 'JR 쾌속 37분. 국제선 2시간 30분 전 도착 권장.' },
            { slot: 'evening', name: '귀국', type: 'transport', cost: 0, area: '공항', note: '공항 온천·라멘 거리에서 마무리.' }
          ]
        }
      ]
   },
    {
      id: 'okinawa',
      name: '오키나와',
      country: '일본',
      region: 'jp',
      flag: '🇯🇵',
      code: 'JP',
      info: { timezone: '시차 없음', currency: '엔화(JPY)', plug: '100V · A타입', apps: '유조이렌터카·모노레일·구글맵' },
      tagline: '에메랄드 바다와 류큐 문화, 렌터카로 누비는 섬',
      highlights: ['추라우미 수족관', '만자모', '슈리성', '국제거리'],
      bestFor: '3~4일',
      gradient: ['#15495a', '#4fc3c7'],
      flightKRW: 480000,
      lodging: { solo: 70000, couple: 120000, kids: 160000, parents: 145000 },
      transitPassPerDay: 8000,
      airportTransfer: 10000,
      dailyFood: 16000,
      miscPerDay: 5500,
      defaultBudget: 1200000,
      currencyNote: '100엔 약 940원 기준',
      transitNote: '모노레일·렌터카·택시 이동과 공항 왕복 포함',
      checklist: [
        '운전면허증·렌터카 예약증(우측운전)',
        '선크림·모자·선글라스',
        '수영복·래시가드·방수팩',
        'A타입 변환 플러그(일본 100V)',
        '모기 기피제(우림 지역)'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 국제거리', area: '나하공항·국제거리', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '나하공항 도착 & 렌터카 수령', type: 'transport', cost: 0, area: '공항', note: '모노레일로 시내 약 15분. 렌터카는 공항 영업소 셔틀.' },
            { slot: 'lunch', name: '오키나와 소바 첫 끼', type: 'food', cost: 10000, area: '국제거리', note: '오키나와 소바 한 그릇 800~1,000엔.' },
            { slot: 'afternoon', name: '호텔 체크인 & 국제거리 산책', type: 'sight', cost: 0, area: '국제거리', note: '기념품 거리와 유명 식당 밀집.' },
            { slot: 'evening', name: '국제거리 이자카야 저녁', type: 'food', cost: 20000, area: '국제거리', note: '고야참프루·아구 등 오키나와 향토 음식.' }
          ]
        },
        {
          id: 'churaumi', title: '추라우미 수족관 & 나고', area: '모토부·나고', styles: ['activity', 'relax'], fits: ['kids', 'couple', 'parents', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: '추라우미 수족관', type: 'activity', cost: 22000, area: '모토부', note: '성인 2,180엔. 고래상어 수조는 오전이 한산해요.' },
            { slot: 'lunch', name: '모토부 해변 카페 점심', type: 'food', cost: 15000, area: '모토부', note: '오션뷰 카페 타코라이스.' },
            { slot: 'afternoon', name: '나고 미국 마을과 등', type: 'activity', cost: 15000, area: '나고', note: '데고등 전망대 성인 약 1,000엔.' },
            { slot: 'evening', name: '나고 해변 레스토랑 저녁', type: 'food', cost: 20000, area: '나고', note: '해변 레스토랑 스테이크·해산물.' }
          ]
        },
        {
          id: 'shurijo', title: '슈리성 & 국제거리', area: '슈리·나하', styles: ['budget', 'food'], fits: ['parents', 'couple', 'solo', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '슈리성 공원 & 슈리 조에', type: 'sight', cost: 0, area: '슈리', note: '모노레일 슈리역 하차. 공원 무료 산책.' },
            { slot: 'lunch', name: '슈리성 주변 류큐 소바 점심', type: 'food', cost: 11000, area: '슈리', note: '오키나와 소바와 사타안다기.' },
            { slot: 'afternoon', name: '국제거리 기념품 쇼핑', type: 'shop', cost: 12000, area: '국제거리', note: '조랭이떡·아와모리·홍형과자.' },
            { slot: 'evening', name: '나하 공설시장 해산물 저녁', type: 'food', cost: 20000, area: '나하', note: '공설시장 1층에서 해산물을 사서 2층에서 조리해 먹을 수 있어요.' }
          ]
        },
        {
          id: 'manza', title: '만자모 & 푸른동굴', area: '에나·만자모', styles: ['activity', 'relax'], fits: ['couple', 'solo', 'kids'], priority: 5,
          items: [
            { slot: 'morning', name: '푸른동굴 스노클링', type: 'activity', cost: 30000, area: '마에다곶', note: '투어 2시간 약 4,000~5,000엔. 수영복·방수팩 준비.' },
            { slot: 'lunch', name: '마에다곶 해변 식당 점심', type: 'food', cost: 13000, area: '마에다', note: '해변 식당 타코라이스·스테이크.' },
            { slot: 'afternoon', name: '만자모 비치 산책', type: 'sight', cost: 0, area: '만자모', note: '드래곤 하트 암벽과 에메랄드바다.' },
            { slot: 'evening', name: '온나손 카페 저녁', type: 'food', cost: 18000, area: '온나손', note: '오션뷰 카페·식당.' }
          ]
        },
        {
          id: 'american', title: '아메리칸 빌리지 & 선셋비치', area: '차탄·기노자', styles: ['relax', 'activity'], fits: ['couple', 'kids', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '선셋비치 산책', type: 'sight', cost: 0, area: '차탄', note: '모래사장과 해안 산책로.' },
            { slot: 'lunch', name: '아메리칸 빌리지 점심', type: 'food', cost: 15000, area: '차탄', note: '스테이크·버거 식당가.' },
            { slot: 'afternoon', name: '아메리칸 빌리지 쇼핑', type: 'shop', cost: 15000, area: '차탄', note: '미국풍 상점가와 관람차.' },
            { slot: 'evening', name: '선셋비치 일몰 & 저녁', type: 'food', cost: 22000, area: '차탄', note: '일몰 시간 확인 후 해변 식당 저녁.' }
          ]
        },
        {
          id: 'okinawaworld', title: '오키나와 월드 & 비세 지역', area: '난조·비세', styles: ['activity', 'budget'], fits: ['kids', 'parents', 'couple'], priority: 4,
          items: [
            { slot: 'morning', name: '오키나와 월드 유료 구역', type: 'activity', cost: 20000, area: '난조', note: '입장료 성인 약 2,000엔. 류큐 성곽 재현.' },
            { slot: 'lunch', name: '난조 시내 오키나와 소바', type: 'food', cost: 11000, area: '난조', note: '현지인 가게 소바·주시.' },
            { slot: 'afternoon', name: '비세 후쿠기 정원 카페', type: 'sight', cost: 5000, area: '비세', note: '후쿠기 목련이 유명. 입장료 약 500엔.' },
            { slot: 'evening', name: '나하 복귀 & 마지막 저녁', type: 'food', cost: 20000, area: '나하', note: '국제거리 주변 해산물 저녁.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '나하공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '국제거리 마지막 기념품 쇼핑', type: 'shop', cost: 10000, area: '국제거리', note: '마지막 기념품 쇼핑. 택스리펀 확인.' },
            { slot: 'lunch', name: '나하공항 마지막 점심', type: 'food', cost: 12000, area: '공항', note: '공항 식당가 오키나와 소바.' },
            { slot: 'afternoon', name: '렌터카 반납 & 나하공항 이동', type: 'transport', cost: 0, area: '공항', note: '렌터카 반납 셔틀. 국제선 3시간 전 도착 권장.' },
            { slot: 'evening', name: '귀국', type: 'transport', cost: 0, area: '공항', note: '면세점에서 마지막 쇼핑.' }
          ]
        }
      ]
    },
    {
      id: 'nhatrang',
      name: '나트랑',
      country: '베트남',
      region: 'asia',
      flag: '🇻🇳',
      code: 'VN',
      info: { timezone: '서울보다 -2시간', currency: '동(VND)', plug: '220V · A·C 타입(110V 변환기 일부 필요)', apps: '그랩·구글맵' },
      tagline: '에메랄드 해변과 섬, 온천을 즐기는 베트남 휴양지',
      highlights: ['나트랑 해변', '빈펄 랜드', '포나가르 사원', '혼총곶'],
      bestFor: '3~4일',
      gradient: ['#12455a', '#4bb7c4'],
      flightKRW: 560000,
      lodging: { solo: 45000, couple: 80000, kids: 115000, parents: 100000 },
      transitPassPerDay: 6000,
      airportTransfer: 15000,
      dailyFood: 10000,
      miscPerDay: 4000,
      defaultBudget: 850000,
      currencyNote: '1,000,000동 약 55,000원 기준',
      transitNote: '그랩·택시 이동 평균과 깜란공항 왕복 포함',
      checklist: [
        '여권·베트남 45일 무비자 확인',
        '그랩 앱 설치·카드 등록',
        '선크림·모기 기피제',
        '동(VND) 현금 소액권',
        '방수팩·래시가드'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 나트랑 해변', area: '깜란공항·해변', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '깜란공항 도착 & 해변으로 이동', type: 'transport', cost: 0, area: '공항', note: '공항에서 시내 약 40분. 왕복 이동비는 교통비에 포함.' },
            { slot: 'lunch', name: '나트랑 쌀국수 첫 끼', type: 'food', cost: 8000, area: '나트랑', note: '쌀국수 한 그릇 50,000~70,000동.' },
            { slot: 'afternoon', name: '호텔 체크인 & 나트랑 해변 산책', type: 'sight', cost: 0, area: '나트랑 해변', note: '6km 백사장과 야자수 산책로.' },
            { slot: 'evening', name: '해변 해산물 저녁', type: 'food', cost: 18000, area: '나트랑', note: '바다 전망 식당에서 새우·게 요리.' }
          ]
        },
        {
          id: 'vinpearl', title: '빈펄 랜드 & 해상케이블카', area: '혼째섬', styles: ['activity'], fits: ['kids', 'couple', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: '빈펄 랜드 테마파크', type: 'activity', cost: 35000, area: '혼째섬', note: '1일권 성인 약 950,000동. 해상케이블카 포함.' },
            { slot: 'lunch', name: '빈펄 파크 내 점심', type: 'food', cost: 12000, area: '혼째섬', note: '푸드코트와 패스트푸드.' },
            { slot: 'afternoon', name: '빈펄 워터파크', type: 'activity', cost: 0, area: '혼째섬', note: '입장권 포함. 수영복·방수팩 준비.' },
            { slot: 'evening', name: '케이블카 야경 & 해변 저녁', type: 'food', cost: 18000, area: '나트랑', note: '해상케이블카 야경 후 해변 식당.' }
          ]
        },
        {
          id: 'ponagar', title: '포나가르 사원 & 혼총곶', area: '나트랑 시내', styles: ['budget', 'relax'], fits: ['parents', 'couple', 'solo', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '포나가르 참탑 사원', type: 'activity', cost: 5000, area: '나트랑', note: '입장료 약 30,000동. 참파 왕국의 힌두 사원.' },
            { slot: 'lunch', name: '나트랑 반쎄오 점심', type: 'food', cost: 10000, area: '나트랑', note: '반쎄오·분짜 한 상 100,000동 전후.' },
            { slot: 'afternoon', name: '혼총곶 & 충바위', type: 'sight', cost: 0, area: '혼총', note: '바다 전망 사원과 페리 거리.' },
            { slot: 'evening', name: '나트랑 야시장 저녁', type: 'food', cost: 15000, area: '나트랑', note: '해산물·구이 야시장. 시세 확인 후 주문.' }
          ]
        },
        {
          id: 'island', title: '섬 투어 & 스노클링', area: '나트랑 만', styles: ['activity', 'relax'], fits: ['couple', 'solo', 'kids'], priority: 5,
          items: [
            { slot: 'morning', name: '호 문섬 호핑 투어', type: 'activity', cost: 40000, area: '나트랑 만', note: '배·점심·스노클링 포함 1일 투어 약 400,000동.' },
            { slot: 'lunch', name: '배 위 해산물 점심', type: 'food', cost: 0, area: '배 위', note: '투어에 포함된 점심.' },
            { slot: 'afternoon', name: '산호초 스노클링', type: 'activity', cost: 5000, area: '호 문섬', note: '스노클 장비 대여 별도. 바다 입수 전 안전 안내.' },
            { slot: 'evening', name: '나트랑 해변 카페 저녁', type: 'food', cost: 16000, area: '나트랑', note: '해변 루프탑 카페·바.' }
          ]
        },
        {
          id: 'mud', title: '머드배스 & 온천 휴양', area: '냐짱 교외', styles: ['relax'], fits: ['couple', 'parents', 'kids', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '탑바 머드배스 온천', type: 'activity', cost: 15000, area: '탑바', note: '머드배스 입장료 약 250,000동. 수건·수영복 준비.' },
            { slot: 'lunch', name: '탑바 현지 식당 점심', type: 'food', cost: 9000, area: '탑바', note: '현지 분식·밥집.' },
            { slot: 'afternoon', name: '탑바 온천 풀 & 사우나', type: 'activity', cost: 0, area: '탑바', note: '머드배스권에 포함.' },
            { slot: 'evening', name: '나트랑 복귀 & 구이 저녁', type: 'food', cost: 17000, area: '나트랑', note: '해산물 구이·볶음밥.' }
          ]
        },
        {
          id: 'market', title: '담시장 & 로컬 미식', area: '나트랑 시내', styles: ['food', 'budget'], fits: ['solo', 'couple', 'parents'], priority: 3,
          items: [
            { slot: 'morning', name: '담시장 아침 산책', type: 'sight', cost: 0, area: '담시장', note: '현지 과일·커피·건어물 시장.' },
            { slot: 'lunch', name: '나트랑 분쎄오·반미 점심', type: 'food', cost: 7000, area: '나트랑', note: '반미 20,000~30,000동, 분쎄오 40,000동대.' },
            { slot: 'afternoon', name: '나트랑 대성당 & 카페거리', type: 'sight', cost: 5000, area: '나트랑', note: '청년 거리 카페에서 베트남 커피.' },
            { slot: 'evening', name: '해변 바비큐 저녁', type: 'food', cost: 16000, area: '나트랑', note: '해변 바비큐·해산물.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '나트랑·깜란공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '나트랑 시장 기념품 쇼핑', type: 'shop', cost: 10000, area: '나트랑', note: '베트남 커피·캐시미어·건어물.' },
            { slot: 'lunch', name: '마지막 쌀국수 점심', type: 'food', cost: 8000, area: '나트랑', note: '공항으로 가기 전 가벼운 한 그릇.' },
            { slot: 'afternoon', name: '깜란공항으로 이동 & 면세점', type: 'transport', cost: 0, area: '공항', note: '차로 약 40분. 국제선 2시간 30분 전 도착 권장.' },
            { slot: 'evening', name: '귀국', type: 'transport', cost: 0, area: '공항', note: '남은 동은 공항에서 정리.' }
          ]
        }
      ]
    },
    {
      id: 'bali',
      name: '발리',
      country: '인도네시아',
      region: 'asia',
      flag: '🇮🇩',
      code: 'ID',
      info: { timezone: '서울보다 -1시간', currency: '루피아(IDR)', plug: '230V · C·F 타입', apps: '그랩·Gojek·구글맵' },
      tagline: '우붓의 초원과 울루와투의 바다, 신들의 섬',
      highlights: ['우붓', '뜨갈랄랑', '울루와투', '스미냑'],
      bestFor: '4~5일',
      gradient: ['#1f4d3a', '#7cc08a'],
      flightKRW: 850000,
      lodging: { solo: 60000, couple: 110000, kids: 150000, parents: 135000 },
      transitPassPerDay: 12000,
      airportTransfer: 20000,
      dailyFood: 12000,
      miscPerDay: 5000,
      defaultBudget: 1300000,
      currencyNote: '1,000,000루피아 약 90,000원 기준',
      transitNote: '그랩·기사 대절 평균과 공항 왕복 포함',
      checklist: [
        '여권 유효기간 6개월 이상·도착 비자 확인',
        '그랩·Gojek 앱 설치',
        '선크림·모기 기피제',
        '수영복·방수팩·아쿠아슈즈',
        '루피아 소액권·국제운전면허'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 스미냑', area: '응우라라이공항·스미냑', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '응우라라이공항 도착 & 스미냑 이동', type: 'transport', cost: 0, area: '공항', note: '차로 약 40~60분. 왕복 이동비는 교통비에 포함.' },
            { slot: 'lunch', name: '스미냑 나시고렝 첫 끼', type: 'food', cost: 8000, area: '스미냑', note: '나시고렝 한 접시 60,000~90,000루피아.' },
            { slot: 'afternoon', name: '호텔 체크인 & 스미냑 해변 산책', type: 'sight', cost: 0, area: '스미냑', note: '해변 산책과 선셋 카페 거리.' },
            { slot: 'evening', name: '스미냑 해변 선셋 & 저녁', type: 'food', cost: 16000, area: '스미냑', note: '해변 식당·비치클럽. 일몰 시간 확인.' }
          ]
        },
        {
          id: 'ubud', title: '우붓 & 원숭이 숲', area: '우붓', styles: ['relax', 'activity'], fits: ['couple', 'parents', 'solo', 'kids'], priority: 5,
          items: [
            { slot: 'morning', name: '우붓 원숭이 숲', type: 'activity', cost: 8000, area: '우붓', note: '입장료 약 80,000루피아. 모자·안경을 빼고 입장.' },
            { slot: 'lunch', name: '우붓 우붓시장 로컬 점심', type: 'food', cost: 7000, area: '우붓', note: '시장 안 로컬 식당과 과일.' },
            { slot: 'afternoon', name: '우붓 궁전 & 우붓 아스리 시장', type: 'sight', cost: 0, area: '우붓', note: '궁전 마당 산책과 기념품 쇼핑.' },
            { slot: 'evening', name: '캄풍 우붓 저녁', type: 'food', cost: 14000, area: '우붓', note: '우붓 골목 식당과 카페.' }
          ]
        },
        {
          id: 'tegalalang', title: '뜨갈랄랑 계단식 논 & 사원', area: '우붓 북쪽', styles: ['relax', 'budget'], fits: ['couple', 'parents', 'solo', 'kids'], priority: 5,
          items: [
            { slot: 'morning', name: '뜨갈랄랑 계단식 논', type: 'sight', cost: 5000, area: '뜨갈랄랑', note: '입장료 약 50,000루피아. 아침 빛이 사진 맛집.' },
            { slot: 'lunch', name: '뜨갈랄랑 논 전망 카페 점심', type: 'food', cost: 12000, area: '뜨갈랄랑', note: '논 전망 카페 식사.' },
            { slot: 'afternoon', name: '티르타 엠풀 사원', type: 'activity', cost: 5000, area: '티르타 엠풀', note: '입장료 약 50,000루피아. 사롱 대여 포함.' },
            { slot: 'evening', name: '우붓 복귀 & 로컬 저녁', type: 'food', cost: 14000, area: '우붓', note: '우붓 골목 식당.' }
          ]
        },
        {
          id: 'uluwatu', title: '울루와투 사원 & 판당해변', area: '울루와투', styles: ['activity', 'relax'], fits: ['couple', 'solo', 'parents'], priority: 5,
          items: [
            { slot: 'morning', name: '울루와투 사원', type: 'activity', cost: 8000, area: '울루와투', note: '입장료 약 50,000루피아. 절벽 원숭이 조심.' },
            { slot: 'lunch', name: '판당해변 서핑 카페 점심', type: 'food', cost: 13000, area: '판당', note: '해변 카페 브런치·주스.' },
            { slot: 'afternoon', name: '판당해변 서핑 체험', type: 'activity', cost: 30000, area: '판당', note: '초보 강습 2시간 약 350,000루피아.' },
            { slot: 'evening', name: '울루와투 케차크 댄스 & 저녁', type: 'food', cost: 18000, area: '울루와투', note: '일몰 케차크 공연 관람 후 디너.' }
          ]
        },
        {
          id: 'kuta', title: '꾸따·스미냑 해변 & 쇼핑', area: '꾸따·스미냑', styles: ['relax', 'food'], fits: ['couple', 'kids', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '꾸따 해변 산책', type: 'sight', cost: 0, area: '꾸따', note: '완만한 해변. 서핑 강습소가 많아요.' },
            { slot: 'lunch', name: '꾸따 비치워크 점심', type: 'food', cost: 15000, area: '꾸따', note: '비치워크 쇼핑몰 식당가.' },
            { slot: 'afternoon', name: '비치워크 & 스미냑 부티크 쇼핑', type: 'shop', cost: 15000, area: '꾸따', note: '현지 브랜드와 기념품 쇼핑.' },
            { slot: 'evening', name: '스미냑 해변 레스토랑 저녁', type: 'food', cost: 18000, area: '스미냑', note: '해변 레스토랑 예약 권장.' }
          ]
        },
        {
          id: 'tanahlot', title: '따나롯 사원 & 짐바란', area: '따나롯·짐바란', styles: ['food', 'relax'], fits: ['couple', 'parents', 'kids', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '따나롯 사원', type: 'activity', cost: 8000, area: '따나롯', note: '입장료 약 50,000루피아. 바다 위 사원.' },
            { slot: 'lunch', name: '짐바란 해변 식당 점심', type: 'food', cost: 14000, area: '짐바란', note: '해변 식당 해산물 요리.' },
            { slot: 'afternoon', name: '짐바란 해변 산책 & 카페', type: 'sight', cost: 0, area: '짐바란', note: '완만한 해변과 해안 카페.' },
            { slot: 'evening', name: '짐바란 해산물 바비큐 저녁', type: 'food', cost: 25000, area: '짐바란', note: '해변 조개구이·해산물 바비큐.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '스미냑·공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '스미냑 기념품 쇼핑', type: 'shop', cost: 12000, area: '스미냑', note: '바틱·커피·식품 기념품.' },
            { slot: 'lunch', name: '마지막 나시고렝 점심', type: 'food', cost: 8000, area: '스미냑', note: '공항 이동 전 든든하게.' },
            { slot: 'afternoon', name: '응우라라이공항으로 이동 및 면세점', type: 'transport', cost: 0, area: '공항', note: '차로 40~60분. 국제선 3시간 전 도착 권장.' },
            { slot: 'evening', name: '귀국', type: 'transport', cost: 0, area: '공항', note: '남은 루피아는 공항에서 정리.' }
          ]
        }
      ]
    },
    {
      id: 'singapore',
      name: '싱가포르',
      country: '싱가포르',
      region: 'asia',
      flag: '🇸🇬',
      code: 'SG',
      info: { timezone: '서울보다 -1시간', currency: '싱가포르 달러(SGD)', plug: '230V · G 타입(영국식 3핀)', apps: 'MRT·EZ-Link·그랩·구글맵' },
      tagline: '초고층 스카이라인과 정원, 미식이 공존하는 도시국가',
      highlights: ['마리나베이샌즈', '가든스 바이 더 베이', '센토사', '차이나타운'],
      bestFor: '3~4일',
      gradient: ['#16324f', '#4aa8b8'],
      flightKRW: 880000,
      lodging: { solo: 120000, couple: 190000, kids: 250000, parents: 230000 },
      transitPassPerDay: 10000,
      airportTransfer: 18000,
      dailyFood: 20000,
      miscPerDay: 8000,
      defaultBudget: 1700000,
      currencyNote: '1 SGD 약 1,050원 기준',
      transitNote: 'MRT·버스·그랩 평균과 창이공항 왕복 포함',
      checklist: [
        '여권·전자 입국카드(SG Arrival Card) 확인',
        'EZ-Link 또는 컨택리스 카드',
        '우산(스콜 대비)',
        '얇은 겉옷(실내 냉방 대비)',
        '싱가포르 달러 소액권'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 마리나베이', area: '창이공항·마리나베이', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '창이공항 도착 & 마리나베이로 이동', type: 'transport', cost: 0, area: '공항', note: 'MRT 약 40분·택시 약 20분. 왕복 이동비는 교통비에 포함.' },
            { slot: 'lunch', name: '호커센터 치킨라이스 첫 끼', type: 'food', cost: 8000, area: '마리나베이', note: '호커센터 한 끼 5~8 SGD.' },
            { slot: 'afternoon', name: '호텔 체크인 & 마리나베이 산책', type: 'sight', cost: 0, area: '마리나베이', note: '머라이언 공원과 베이 산책로.' },
            { slot: 'evening', name: '스펙트라 라이트쇼 & 저녁', type: 'food', cost: 18000, area: '마리나베이', note: '20시·21시 라이트쇼. 저녁은 호커센터.' }
          ]
        },
        {
          id: 'marinabay', title: '가든스 바이 더 베이 & 샌즈 전망대', area: '마리나베이', styles: ['activity', 'relax'], fits: ['couple', 'kids', 'parents', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: '가든스 바이 더 베이 플라워돔', type: 'activity', cost: 25000, area: '마리나베이', note: '플라워돔·클라우드포레스트 2관 약 28 SGD.' },
            { slot: 'lunch', name: '베이프론트 푸드코트 점심', type: 'food', cost: 14000, area: '마리나베이', note: '쇼핑몰 푸드코트. 한 끼 8~12 SGD.' },
            { slot: 'afternoon', name: '마리나베이샌즈 스카이파크', type: 'activity', cost: 32000, area: '마리나베이', note: '전망대 성인 약 32 SGD.' },
            { slot: 'evening', name: '가든스 바이 더 베이 야간 조명', type: 'sight', cost: 0, area: '마리나베이', note: '수퍼트리 가든 랩소디 19:45·20:45 무료.' }
          ]
        },
        {
          id: 'sentosa', title: '센토사 & 유니버설 스튜디오', area: '센토사', styles: ['activity'], fits: ['kids', 'couple', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: '유니버설 스튜디오 싱가포르', type: 'activity', cost: 95000, area: '센토사', note: '1일권 성인 약 83 SGD. 온라인 사전 구매가 저렴.' },
            { slot: 'lunch', name: '유니버설 파크 내 점심', type: 'food', cost: 18000, area: '센토사', note: '파크 내 레스토랑.' },
            { slot: 'afternoon', name: '센토사 해변 & 스카이지프', type: 'activity', cost: 15000, area: '센토사', note: '스카이지프·루지 등 액티비티. 해변 산책.' },
            { slot: 'evening', name: '비보시티 & 센토사 저녁', type: 'food', cost: 18000, area: '센토사', note: '비보시티 식당가. 센토사 익스프레스로 복귀.' }
          ]
        },
        {
          id: 'chinatown', title: '차이나타운 & 클락키', area: '차이나타운·클락키', styles: ['food', 'budget'], fits: ['solo', 'couple', 'parents', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '차이나타운 & 부다투스 사원', type: 'sight', cost: 0, area: '차이나타운', note: '사원 무료. 차이나타운 거리 산책.' },
            { slot: 'lunch', name: '맥스웰 푸드센터 점심', type: 'food', cost: 9000, area: '차이나타운', note: '호커센터 한 끼 5~10 SGD.' },
            { slot: 'afternoon', name: '클락키·리버사이드 산책', type: 'sight', cost: 0, area: '클락키', note: '플라워 로드와 리버사이드 산책로.' },
            { slot: 'evening', name: '클락키 리버사이드 저녁', type: 'food', cost: 20000, area: '클락키', note: '강변 식당과 바.' }
          ]
        },
        {
          id: 'orchard', title: '오차드로드 & 리틀인디아', area: '오차드·리틀인디아', styles: ['food', 'relax'], fits: ['couple', 'parents', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '리틀인디아 & 스리 베어 마리암만 사원', type: 'sight', cost: 0, area: '리틀인디아', note: '사원 무료. 색채 가득한 거리.' },
            { slot: 'lunch', name: '테카 센터 인도식 점심', type: 'food', cost: 9000, area: '리틀인디아', note: '바나나잎 커리 쌀 6~10 SGD.' },
            { slot: 'afternoon', name: '오차드로드 쇼핑', type: 'shop', cost: 15000, area: '오차드', note: '아이온·파라곤 등 대형 쇼핑몰.' },
            { slot: 'evening', name: '오차드 사테 거리 저녁', type: 'food', cost: 16000, area: '오차드', note: '사테 꼬치와 현지 음식.' }
          ]
        },
        {
          id: 'botanic', title: '보타닉가든 & 이스트코스트', area: '보타닉가든·이스트코스트', styles: ['relax', 'activity'], fits: ['parents', 'couple', 'solo', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '싱가포르 보타닉가든', type: 'activity', cost: 0, area: '보타닉가든', note: '주 정원 무료(국립 난초정원은 유료). 아침 산책.' },
            { slot: 'lunch', name: '보타닉가든 주변 카페 점심', type: 'food', cost: 13000, area: '보타닉가든', note: '가든 셔벗·카페.' },
            { slot: 'afternoon', name: '이스트코스트 파크 산책', type: 'sight', cost: 0, area: '이스트코스트', note: '해변과 자전거 산책로.' },
            { slot: 'evening', name: '이스트코스트 라그로 부불셰프 저녁', type: 'food', cost: 18000, area: '이스트코스트', note: '이스트코스트 라그로 부불셰프 대표 해산물.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '마리나베이·공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '창이공항 주얼 창이 & 기념품', type: 'shop', cost: 15000, area: '공항', note: '주얼 창이 폭포와 기념품. 공항 면세점.' },
            { slot: 'lunch', name: '공항 마지막 호커 점심', type: 'food', cost: 9000, area: '공항', note: '공항 푸드코트 현지 메뉴.' },
            { slot: 'afternoon', name: '출국 수속 & 면세점', type: 'transport', cost: 0, area: '공항', note: '국제선 3시간 전 도착 권장.' },
            { slot: 'evening', name: '귀국', type: 'transport', cost: 0, area: '공항', note: '남은 싱가포르 달러는 공항에서 정리.' }
          ]
        }
      ]
    },
    {
      id: 'taipei',
      name: '타이베이',
      country: '대만',
      region: 'asia',
      flag: '🇹🇼',
      code: 'TW',
      info: { timezone: '서울보다 -1시간', currency: '신타이완 달러(TWD)', plug: '110V · A타입', apps: 'MRT·EasyCard·구글맵' },
      tagline: '야시장과 버블티, 온천까지 즐기는 대만의 심장',
      highlights: ['시먼딩', '타이베이101', '지우펀', '스린야시장'],
      bestFor: '3~4일',
      gradient: ['#25404a', '#e07a5f'],
      flightKRW: 480000,
      lodging: { solo: 60000, couple: 100000, kids: 135000, parents: 120000 },
      transitPassPerDay: 5000,
      airportTransfer: 12000,
      dailyFood: 13000,
      miscPerDay: 5000,
      defaultBudget: 950000,
      currencyNote: '1 TWD 약 43원 기준',
      transitNote: 'MRT·버스·공항철도(공항 MRT) 왕복 포함',
      checklist: [
        '悠遊卡(EasyCard) 또는 모바일 교통카드',
        '신타이완 달러 현금 소액권',
        'A타입 변환 플러그(110V)',
        '우산(여름 소나기)',
        '편한 운동화(지하철·도보)'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 시먼딩', area: '타오위안공항·시먼딩', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '타오위안공항 도착 & 시먼딩 이동', type: 'transport', cost: 0, area: '공항', note: '공항 MRT 약 40분. 왕복 공항 이동비는 교통비에 포함.' },
            { slot: 'lunch', name: '시먼딩 루러우판 첫 끼', type: 'food', cost: 8000, area: '시먼딩', note: '루러우판·우육면 한 그릇 150~250 TWD.' },
            { slot: 'afternoon', name: '호텔 체크인 & 시먼딩 산책', type: 'sight', cost: 0, area: '시먼딩', note: '젊은 거리와 홍러우 영화원.' },
            { slot: 'evening', name: '시먼딩 야시장 저녁', type: 'food', cost: 14000, area: '시먼딩', note: '삐돌(시먼딩) 야시장 길거리 음식.' }
          ]
        },
        {
          id: 'ximending', title: '중정기념당 & 타이베이101', area: '중정·신이', styles: ['activity', 'relax'], fits: ['couple', 'parents', 'solo', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '중정기념당 & 국립대만박물관', type: 'sight', cost: 5000, area: '중정', note: '기념당 무료, 박물관 입장료 약 30 TWD.' },
            { slot: 'lunch', name: '융캉 거리 우육면 점심', type: 'food', cost: 11000, area: '융캉', note: '융캉 거리 우육면 250 TWD 전후.' },
            { slot: 'afternoon', name: '타이베이101 전망대', type: 'activity', cost: 28000, area: '신이', note: '전망대 성인 약 600 TWD. 사전 예약이 빠릅니다.' },
            { slot: 'evening', name: '신이 상권 저녁', type: 'food', cost: 15000, area: '신이', note: '신이 쇼핑몰 식당가와 버블티.' }
          ]
        },
        {
          id: 'jiufen', title: '지우펀 & 스펀 천등', area: '지우펀·스펀', styles: ['activity', 'relax'], fits: ['couple', 'solo', 'parents'], priority: 5,
          items: [
            { slot: 'morning', name: '지우펀 산성 골목', type: 'sight', cost: 0, area: '지우펀', note: '루이팡으로 기차·버스 환승 약 1시간 30분.' },
            { slot: 'lunch', name: '지우펀 위엔지·산수두 유 점심', type: 'food', cost: 10000, area: '지우펀', note: '위엔지 60 TWD, 산수두 유 100 TWD 전후.' },
            { slot: 'afternoon', name: '스펀 천등소원', type: 'activity', cost: 6000, area: '스펀', note: '천등 1개 약 200~250 TWD. 철길 사진 명소.' },
            { slot: 'evening', name: '타이베이 복귀 & 야시장', type: 'food', cost: 14000, area: '타이베이', note: '기차로 복귀 후 라오허거 야시장.' }
          ]
        },
        {
          id: 'shilin', title: '고궁박물관 & 스린야시장', area: '스린', styles: ['food', 'budget'], fits: ['parents', 'couple', 'solo', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '국립고궁박물관', type: 'activity', cost: 10000, area: '스린', note: '성인 약 350 TWD. 월요일 휴관.' },
            { slot: 'lunch', name: '스린 관저 카페 점심', type: 'food', cost: 12000, area: '스린', note: '고궁박물관 근처 카페·식당.' },
            { slot: 'afternoon', name: '스린 관저 공원 산책', type: 'sight', cost: 0, area: '스린', note: '중국식 정원과 호수.' },
            { slot: 'evening', name: '스린 야시장 저녁', type: 'food', cost: 15000, area: '스린', note: '다진치·대형 닭튀김·버블티.' }
          ]
        },
        {
          id: 'beitou', title: '베이터우 온천 & 단수이', area: '베이터우·단수이', styles: ['relax'], fits: ['couple', 'parents', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '베이터우 지열곡·온천박물관', type: 'sight', cost: 3000, area: '베이터우', note: '온천박물관 입장료 약 40 TWD.' },
            { slot: 'lunch', name: '베이터우 온천 라멘 점심', type: 'food', cost: 12000, area: '베이터우', note: '온천가 라멘·카레.' },
            { slot: 'afternoon', name: '베이터우 대중 온천 풀', type: 'activity', cost: 5000, area: '베이터우', note: '대형 풀 입장료 약 40~60 TWD. 수영복·수건 지참.' },
            { slot: 'evening', name: '단수이 옛거리 & 일몰', type: 'sight', cost: 0, area: '단수이', note: 'MRT로 약 30분. 단수이 강변 일몰.' }
          ]
        },
        {
          id: 'dadaocheng', title: '다다오청 & 닝샤 야시장', area: '다다오청·중산', styles: ['relax', 'food'], fits: ['solo', 'couple', 'parents', 'kids'], priority: 3,
          items: [
            { slot: 'morning', name: '다다오청 디화제 상점가', type: 'sight', cost: 0, area: '다다오청', note: '레트로 건축과 전통 상점가.' },
            { slot: 'lunch', name: '다다오청 차얏점 점심', type: 'food', cost: 9000, area: '다다오청', note: '대만식 아침·점심 분식.' },
            { slot: 'afternoon', name: '중산 지하서적거리 & 카페', type: 'shop', cost: 8000, area: '중산', note: '지하서점과 디자인 소품숍.' },
            { slot: 'evening', name: '닝샤 야시장 저녁', type: 'food', cost: 14000, area: '닝샤', note: '거대한 간판과 길거리 음식이 가득한 야시장.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '타이베이·공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '시먼딩·타이베이역 기념품 쇼핑', type: 'shop', cost: 12000, area: '타이베이역', note: '파인애플 케이크·우육면·버블티 기념품.' },
            { slot: 'lunch', name: '타이베이역 마지막 점심', type: 'food', cost: 11000, area: '타이베이역', note: '역내 벤토·푸드코트.' },
            { slot: 'afternoon', name: '공항 MRT & 면세점', type: 'transport', cost: 0, area: '공항', note: '약 40분. 국제선 2시간 30분 전 도착 권장.' },
            { slot: 'evening', name: '귀국', type: 'transport', cost: 0, area: '공항', note: '남은 대만 달러는 공항에서 정리.' }
          ]
        }
      ]
    },
    {
      id: 'hongkong',
      name: '홍콩',
      country: '홍콩',
      region: 'asia',
      flag: '🇭🇰',
      code: 'HK',
      info: { timezone: '서울보다 -1시간', currency: '홍콩 달러(HKD)', plug: '220V · G 타입(영국식 3핀)', apps: 'MTR·옥토퍼스·구글맵' },
      tagline: '빌딩 숲과 빅토리아 하버 야경, 딤섬의 도시',
      highlights: ['빅토리아피크', '침사추이', '몽콕', '스타페리'],
      bestFor: '3~4일',
      gradient: ['#2a1f3d', '#e05555'],
      flightKRW: 580000,
      lodging: { solo: 110000, couple: 170000, kids: 230000, parents: 210000 },
      transitPassPerDay: 8000,
      airportTransfer: 20000,
      dailyFood: 20000,
      miscPerDay: 7000,
      defaultBudget: 1500000,
      currencyNote: '1 HKD 약 180원 기준',
      transitNote: 'MTR·버스·스타페리와 공항철도 왕복 포함',
      checklist: [
        '여권·홍콩 무비자 체류 확인',
        '옥토퍼스 카드 또는 모바일 결제',
        'G 타입 변환 플러그(영국식 3핀)',
        '우산(습한 날씨)',
        '얇은 겉옷(실내 냉방)'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 침사추이', area: '공항·침사추이', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '홍콩국제공항 도착 & 침사추이 이동', type: 'transport', cost: 0, area: '공항', note: '공항철도 약 24분. 왕복 이동비는 교통비에 포함.' },
            { slot: 'lunch', name: '침사추이 딤섬 첫 끼', type: 'food', cost: 15000, area: '침사추이', note: '딤섬 3~4접시에 100~150 HKD.' },
            { slot: 'afternoon', name: '호텔 체크인 & 하버 시티 산책', type: 'sight', cost: 0, area: '침사추이', note: '빅토리아 하버 야경이 보이는 산책로.' },
            { slot: 'evening', name: '침사추이 해변 야경 & 저녁', type: 'food', cost: 20000, area: '침사추이', note: '20시 심포니 오브 라이트. 저녁은 차찬텡.' }
          ]
        },
        {
          id: 'central', title: '센트럴 & 빅토리아피크', area: '센트럴·피크', styles: ['activity', 'relax'], fits: ['couple', 'parents', 'solo', 'kids'], priority: 5,
          items: [
            { slot: 'morning', name: '빅토리아피크 트램', type: 'activity', cost: 12000, area: '피크', note: '피크트램 편도 약 62 HKD. 오전 일찍 타야 덜 붐벼요.' },
            { slot: 'lunch', name: '센트럴 차찬텡 점심', type: 'food', cost: 12000, area: '센트럴', note: '밀크티·파인애플빵·마카로니 수프.' },
            { slot: 'afternoon', name: '미드레벨 에스컬레이터 & 소호', type: 'sight', cost: 0, area: '센트럴', note: '골목 카페·벽화 거리 산책.' },
            { slot: 'evening', name: '빅토리아 하버 라이트쇼 & 저녁', type: 'food', cost: 22000, area: '센트럴', note: '20시 라이트쇼. 저녁은 란콰이퐁 주변.' }
          ]
        },
        {
          id: 'tsimshatsui', title: '침사추이 & 스타의 거리', area: '침사추이', styles: ['relax', 'food'], fits: ['couple', 'parents', 'solo', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '홍콩문화센터 & 스타의 거리', type: 'sight', cost: 0, area: '침사추이', note: '이름 손자국과 하버 전망. 무료.' },
            { slot: 'lunch', name: '침사추이 우육면 점심', type: 'food', cost: 12000, area: '침사추이', note: '우육면 한 그릇 60~90 HKD.' },
            { slot: 'afternoon', name: 'K11 MUSEA & 하버시티 쇼핑', type: 'shop', cost: 18000, area: '침사추이', note: '아트몰 K11과 면세 쇼핑.' },
            { slot: 'evening', name: '스타페리 & 빅토리아 하버 야경', type: 'activity', cost: 4000, area: '하버', note: '스타페리 약 5 HKD. 센트럴에서 야경 감상.' }
          ]
        },
        {
          id: 'mongkok', title: '몽콕 & 템플스트리트 야시장', area: '몽콕·야우마테이', styles: ['food', 'budget'], fits: ['solo', 'couple', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '여인시장 & 골목 쇼핑', type: 'shop', cost: 10000, area: '몽콕', note: '여인시장·골목 상점가. 흥정이 기본.' },
            { slot: 'lunch', name: '몽콕 딤섬·완탕면 점심', type: 'food', cost: 13000, area: '몽콕', note: '완탕면 50 HKD 전후.' },
            { slot: 'afternoon', name: '템플스트리트 야시장', type: 'sight', cost: 0, area: '야우마테이', note: '점심부터 밤까지 열리는 노점 거리.' },
            { slot: 'evening', name: '야우마테이 대패부페 저녁', type: 'food', cost: 25000, area: '야우마테이', note: '1인 150~200 HKD대.' }
          ]
        },
        {
          id: 'lantau', title: '란타우 & 톈탄대불', area: '란타우', styles: ['activity', 'relax'], fits: ['parents', 'couple', 'solo', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '톈탄대불 & 영심 사원', type: 'activity', cost: 10000, area: '란타우', note: '케이블카 약 235 HKD 왕복. 대불 입장 별도.' },
            { slot: 'lunch', name: '응옹핑 마을 채식 점심', type: 'food', cost: 12000, area: '응옹핑', note: '마을 식당 채식·국수.' },
            { slot: 'afternoon', name: '타이오 어촌 산책', type: 'sight', cost: 0, area: '타이오', note: '수상 가옥과 어촌 카페.' },
            { slot: 'evening', name: '홍콩섬 복귀 & 저녁', type: 'food', cost: 20000, area: '홍콩섬', note: 'MTR로 복귀 후 운차이·완차이 저녁.' }
          ]
        },
        {
          id: 'causeway', title: '코즈웨이베이 & 완차이', area: '코즈웨이베이·완차이', styles: ['food', 'relax'], fits: ['couple', 'parents', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '완차이 블루하우스 & 골목 산책', type: 'sight', cost: 0, area: '완차이', note: '옛 건축과 로컬 골목.' },
            { slot: 'lunch', name: '완차이 차찬텡 점심', type: 'food', cost: 12000, area: '완차이', note: '달걀 샌드위치·밀크티.' },
            { slot: 'afternoon', name: '타임스퀘어 & 소고 쇼핑', type: 'shop', cost: 18000, area: '코즈웨이베이', note: '타임스퀘어·소고 백화점.' },
            { slot: 'evening', name: '코즈웨이베이 레스토랑 저녁', type: 'food', cost: 25000, area: '코즈웨이베이', note: '딤섬·해산물 레스토랑.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '침사추이·공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '침사추이 기념품 쇼핑', type: 'shop', cost: 12000, area: '침사추이', note: '쿠키·홍콩 밀크티·기념품.' },
            { slot: 'lunch', name: '마지막 딤섬 점심', type: 'food', cost: 15000, area: '침사추이', note: '공항 이동 전 딤섬.' },
            { slot: 'afternoon', name: '공항철도 & 면세점', type: 'transport', cost: 0, area: '공항', note: '공항철도 24분. 국제선 2시간 30분 전 도착 권장.' },
            { slot: 'evening', name: '귀국', type: 'transport', cost: 0, area: '공항', note: '남은 홍콩 달러는 공항에서 정리.' }
          ]
        }
      ]
    },
    {
      id: 'london',
      name: '런던',
      country: '영국',
      region: 'west',
      flag: '🇬🇧',
      code: 'UK',
      info: { timezone: '서울보다 -9시간(12월 기준)', currency: '파운드(GBP)', plug: '230V · G 타입(영국식 3핀)', apps: '지하철·버스(Contactless·Oyster)·구글맵' },
      tagline: '빅벤과 브리티시 뮤지엄, 펍 문화의 매력',
      highlights: ['빅벤', '대영박물관', '타워브리지', '노팅힐'],
      bestFor: '4~5일',
      gradient: ['#2b2f4a', '#8f96c9'],
      flightKRW: 1450000,
      lodging: { solo: 140000, couple: 220000, kids: 300000, parents: 275000 },
      transitPassPerDay: 16000,
      airportTransfer: 38000,
      dailyFood: 28000,
      miscPerDay: 10000,
      defaultBudget: 3000000,
      currencyNote: '1 GBP 약 1,750원 기준',
      transitNote: '지하철·버스와 히스로공항 왕복(익스프레스·피카딜리) 포함',
      checklist: [
        '여권·영국 ETA(전자여행허가) 확인',
        '컨택리스 카드·오이스터',
        'G 타입 변환 플러그(230V)',
        '우산·방수 겉옷',
        '편한 운동화·보조배터리'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 웨스트민스터', area: '히스로공항·웨스트민스터', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '히스로공항 도착 & 웨스트민스터 이동', type: 'transport', cost: 0, area: '공항', note: '지하철 피카딜리선 약 50분. 왕복 이동비는 교통비에 포함.' },
            { slot: 'lunch', name: '웨스트민스터 펍 피시앤칩스 첫 끼', type: 'food', cost: 24000, area: '웨스트민스터', note: '펍 한 끼 12~16 GBP.' },
            { slot: 'afternoon', name: '호텔 체크인 & 템스강 산책', type: 'sight', cost: 0, area: '템스강', note: '사우스뱅크 산책로와 템스강 전경.' },
            { slot: 'evening', name: '템스강변 브릿지 야경 & 저녁', type: 'food', cost: 26000, area: '사우스뱅크', note: '템스강 야경. 저녁은 사우스뱅크 식당.' }
          ]
        },
        {
          id: 'westminster', title: '빅벤 & 웨스트민스터 사원', area: '웨스트민스터', styles: ['activity', 'relax'], fits: ['couple', 'parents', 'solo', 'kids'], priority: 5,
          items: [
            { slot: 'morning', name: '빅벤 & 웨스트민스터 사원', type: 'activity', cost: 35000, area: '웨스트민스터', note: '사원 입장료 성인 약 29 GBP. 온라인 예약 권장.' },
            { slot: 'lunch', name: '세인트제임스파크 피크닉 점심', type: 'food', cost: 14000, area: '세인트제임스', note: '마켓 샌드위치와 커피.' },
            { slot: 'afternoon', name: '런던아이 & 템스강 산책', type: 'activity', cost: 42000, area: '템스강', note: '런던아이 탑승 약 29 GBP. 오후 전망 좋음.' },
            { slot: 'evening', name: '코벤트가든 저녁', type: 'food', cost: 28000, area: '코벤트가든', note: '코벤트가든 광장과 펍·비스트로.' }
          ]
        },
        {
          id: 'britishmuseum', title: '대영박물관 & 코번트가든', area: '블룸즈버리·코번트가든', styles: ['budget', 'food'], fits: ['parents', 'couple', 'solo', 'kids'], priority: 5,
          items: [
            { slot: 'morning', name: '대영박물관', type: 'sight', cost: 0, area: '블룸즈버리', note: '상설전시 무료. 인기 전시는 온라인 예약.' },
            { slot: 'lunch', name: '블룸즈버리 카페 점심', type: 'food', cost: 16000, area: '블룸즈버리', note: '박물관 카페·주변 샌드위치숍.' },
            { slot: 'afternoon', name: '코번트가든 & 닐스야드 산책', type: 'sight', cost: 0, area: '코번트가든', note: '거리 공연과 소품숍 구경.' },
            { slot: 'evening', name: '코번트가든 펍 저녁', type: 'food', cost: 26000, area: '코번트가든', note: '펍 식사 15~20 GBP.' }
          ]
        },
        {
          id: 'tower', title: '타워브리지 & 버러시장', area: '타워·버러', styles: ['activity', 'food'], fits: ['couple', 'parents', 'solo', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '타워브리지 & 타워 오브 런던', type: 'activity', cost: 45000, area: '타워', note: '타워 입장료 성인 약 35 GBP. 타워브리지 전망대 별도.' },
            { slot: 'lunch', name: '버러시장 길거리 점심', type: 'food', cost: 18000, area: '버러', note: '버러 마켓 치즈·샌드위치·에일.' },
            { slot: 'afternoon', name: '사우스워크 산책 & 더 샤드 전망', type: 'sight', cost: 30000, area: '사우스워크', note: '더 샤드 전망대 약 32 GBP. 사전 예약.' },
            { slot: 'evening', name: '버러 마켓 주변 디너', type: 'food', cost: 28000, area: '버러', note: '사우스워크 강변 레스토랑.' }
          ]
        },
        {
          id: 'buckingham', title: '버킹엄궁 & 트라팔가', area: '세인트제임스·트라팔가', styles: ['relax', 'budget'], fits: ['parents', 'couple', 'solo', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '버킹엄궁 & 근위병 교대식', type: 'sight', cost: 0, area: '버킹엄궁', note: '교대식은 오전 11시 전후. 홈페이지 일정 확인.' },
            { slot: 'lunch', name: '트라팔가 스퀘어 카페 점심', type: 'food', cost: 16000, area: '트라팔가', note: '내셔널 갤러리 카페·주변 식당.' },
            { slot: 'afternoon', name: '내셔널 갤러리 산책', type: 'sight', cost: 0, area: '트라팔가', note: '상설전 무료. 도슨트 시간 확인.' },
            { slot: 'evening', name: '차이나타운·소호 저녁', type: 'food', cost: 24000, area: '소호', note: '소호 골목 식당가. 저녁 예약 권장.' }
          ]
        },
        {
          id: 'camden', title: '캠던마켓 & 노팅힐', area: '캠던·노팅힐', styles: ['activity', 'food'], fits: ['solo', 'couple', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '캠던마켓 & 리젠츠운하', type: 'sight', cost: 0, area: '캠던', note: '빈티지·수공예 시장. 일요일이 가장 붐벼요.' },
            { slot: 'lunch', name: '캠던 스트리트푸드 점심', type: 'food', cost: 16000, area: '캠던', note: '세계 길거리 음식 노점.' },
            { slot: 'afternoon', name: '노팅힐 포토벨로 마켓', type: 'shop', cost: 15000, area: '노팅힐', note: '토요일 포토벨로 로드 마켓. 평일은 상점가.' },
            { slot: 'evening', name: '노팅힐 펍 저녁', type: 'food', cost: 26000, area: '노팅힐', note: '펍 식사와 선데이 로스트.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '웨스트민스터·공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '피카딜리·코벤트가든 기념품 쇼핑', type: 'shop', cost: 18000, area: '피카딜리', note: '홍차·비스킷·기념품. 택스리펀 확인.' },
            { slot: 'lunch', name: '마지막 피시앤칩스 점심', type: 'food', cost: 22000, area: '웨스트민스터', note: '공항 이동 전 든든한 한 끼.' },
            { slot: 'afternoon', name: '히스로공항으로 이동 & 면세점', type: 'transport', cost: 0, area: '공항', note: '피카딜리선 50분. 국제선 3시간 전 도착 권장.' },
            { slot: 'evening', name: '귀국', type: 'transport', cost: 0, area: '공항', note: '출국심사·면세점. 액체류 규정 확인.' }
          ]
        }
      ]
    },
    {
      id: 'rome',
      name: '로마',
      country: '이탈리아',
      region: 'west',
      flag: '🇮🇹',
      code: 'IT',
      info: { timezone: '서울보다 -8시간(12월 기준)', currency: '유로(EUR)', plug: '230V · C·F·L 타입', apps: 'ATAC 지하철·트램·구글맵' },
      tagline: '콜로세움과 바티칸, 광장마다 로맨스가 흐르는 도시',
      highlights: ['콜로세움', '바티칸', '트레비 분수', '판테온'],
      bestFor: '4~5일',
      gradient: ['#4a2a26', '#c48b5c'],
      flightKRW: 1350000,
      lodging: { solo: 130000, couple: 210000, kids: 290000, parents: 265000 },
      transitPassPerDay: 12000,
      airportTransfer: 28000,
      dailyFood: 27000,
      miscPerDay: 9500,
      defaultBudget: 2800000,
      currencyNote: '1 EUR 약 1,450원 기준',
      transitNote: '지하철·트램·버스(ATAC)와 피우미치노공항 왕복 포함',
      checklist: [
        '여권 유효기간 6개월 이상 확인',
        '유로(EUR) 소액 현금·컨택리스 카드',
        'C·F·L 타입 변환 플러그(230V)',
        '우산·편한 신발(돌바닥)',
        '여행자보험(의료비 보장)'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 테르미니', area: '공항·테르미니', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '피우미치노공항 도착 & 테르미니로 이동', type: 'transport', cost: 0, area: '공항', note: '레오나르도 익스프레스 약 32분. 왕복 이동비는 교통비에 포함.' },
            { slot: 'lunch', name: '테르미니 파스타 첫 끼', type: 'food', cost: 20000, area: '테르미니', note: '카르보나라·아마트리치아나 한 접시 12~18 EUR.' },
            { slot: 'afternoon', name: '호텔 체크인 & 테르미니 산책', type: 'sight', cost: 0, area: '테르미니', note: '디오클레티아누스 욕장과 광장 산책.' },
            { slot: 'evening', name: '몬티 지구 저녁', type: 'food', cost: 26000, area: '몬티', note: '몬티 골목 트라토리아. 예약 권장.' }
          ]
        },
        {
          id: 'colosseum', title: '콜로세움 & 포로 로마노', area: '고대 로마', styles: ['activity'], fits: ['couple', 'parents', 'solo', 'kids'], priority: 5,
          items: [
            { slot: 'morning', name: '콜로세움 & 포로 로마노', type: 'activity', cost: 35000, area: '콜로세움', note: '통합권 성인 약 18 EUR부터. 시간지정 예약 필수.' },
            { slot: 'lunch', name: '첼리오 언덕 피자 점심', type: 'food', cost: 18000, area: '첼리오', note: '로마식 얇은 피자 한 조각 3~5 EUR.' },
            { slot: 'afternoon', name: '판테온 & 나보나 광장', type: 'activity', cost: 8000, area: '판테온', note: '판테온 입장료 약 5 EUR. 나보나 광장 분수 구경.' },
            { slot: 'evening', name: '판테온 주변 트라토리아 저녁', type: 'food', cost: 28000, area: '판테온', note: '관광지 한복판 가격 확인 후 주문.' }
          ]
        },
        {
          id: 'vatican', title: '바티칸 박물관 & 성 베드로', area: '바티칸', styles: ['activity', 'relax'], fits: ['parents', 'couple', 'solo'], priority: 5,
          items: [
            { slot: 'morning', name: '바티칸 박물관 & 시스티나 성당', type: 'activity', cost: 45000, area: '바티칸', note: '입장료 성인 약 20 EUR부터. 오전 예약이 대기 적어요.' },
            { slot: 'lunch', name: '보르고 피자 알 탈리오 점심', type: 'food', cost: 16000, area: '보르고', note: '무게당 파는 피자 알 탈리오.' },
            { slot: 'afternoon', name: '성 베드로 대성당 & 돔 전망', type: 'activity', cost: 18000, area: '바티칸', note: '대성당 무료, 돔 입장료 약 10 EUR.' },
            { slot: 'evening', name: '프라티 지구 저녁', type: 'food', cost: 26000, area: '프라티', note: '현지인 동네 트라토리아·젤라토.' }
          ]
        },
        {
          id: 'trevi', title: '트레비 분수 & 스페인광장', area: '중심가', styles: ['relax', 'food'], fits: ['couple', 'parents', 'solo', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '트레비 분수 & 스페인 계단', type: 'sight', cost: 0, area: '트레비', note: '이른 아침이 한산. 스페인 계단 앉기 금지.' },
            { slot: 'lunch', name: '스페인광장 카페 점심', type: 'food', cost: 20000, area: '스페인광장', note: '광장 카페는 가격이 높아요. 골목 식당 추천.' },
            { slot: 'afternoon', name: '보르게세 미술관 & 빌라 보르게세', type: 'activity', cost: 28000, area: '빌라 보르게세', note: '미술관 예약제 성인 약 15 EUR. 공원 산책 무료.' },
            { slot: 'evening', name: '트라스테베레 저녁', type: 'food', cost: 28000, area: '트라스테베레', note: '로마인 동네 트라토리아. 19시 전 입장 권장.' }
          ]
        },
        {
          id: 'trastevere', title: '트라스테베레 & 자니콜로', area: '트라스테베레·자니콜로', styles: ['relax', 'budget'], fits: ['couple', 'solo', 'parents'], priority: 4,
          items: [
            { slot: 'morning', name: '트라스테베레 골목 산책', type: 'sight', cost: 0, area: '트라스테베레', note: '돌바닥 골목과 성당 산책.' },
            { slot: 'lunch', name: '트라스테베레 수플리·피자 점심', type: 'food', cost: 16000, area: '트라스테베레', note: '수플리 2~3 EUR, 피자·파스타 12 EUR대.' },
            { slot: 'afternoon', name: '자니콜로 언덕 전망', type: 'sight', cost: 0, area: '자니콜로', note: '로마 시내를 내려다보는 무료 전망대.' },
            { slot: 'evening', name: '트라스테베레 와인바 저녁', type: 'food', cost: 26000, area: '트라스테베레', note: '하우스 와인과 전채 요리.' }
          ]
        },
        {
          id: 'piazza', title: '나보나 광장 & 카스트로 프레토리오', area: '시내 중심', styles: ['food', 'budget'], fits: ['solo', 'couple', 'kids', 'parents'], priority: 3,
          items: [
            { slot: 'morning', name: '캄포 데 피오리 시장', type: 'sight', cost: 0, area: '캄포', note: '과일·치즈·향신료 아침 시장.' },
            { slot: 'lunch', name: '캄포 데 피오리 파니니 점심', type: 'food', cost: 14000, area: '캄포', note: '현지 파니니·수프.' },
            { slot: 'afternoon', name: '나보나 광장 & 카스트로 프레토리오', type: 'sight', cost: 0, area: '나보나', note: '광장과 성채 산책. 무료 구역 산책.' },
            { slot: 'evening', name: '테베레 강변 저녁', type: 'food', cost: 24000, area: '테베레', note: '테베레 강변 카페·레스토랑.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '테르미니·공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '테르미니·비아 나치오날레 기념품 쇼핑', type: 'shop', cost: 15000, area: '테르미니', note: '파스타·올리브유·에스프레소 기념품.' },
            { slot: 'lunch', name: '마지막 파스타 점심', type: 'food', cost: 20000, area: '테르미니', note: '공항 이동 전 든든한 한 접시.' },
            { slot: 'afternoon', name: '피우미치노공항 이동 & 면세점', type: 'transport', cost: 0, area: '공항', note: '레오나르도 익스프레스 32분. 국제선 3시간 전 도착 권장.' },
            { slot: 'evening', name: '귀국', type: 'transport', cost: 0, area: '공항', note: '남은 유로는 공항에서 정리.' }
          ]
        }
      ]
    },
    {
      id: 'newyork',
      name: '뉴욕',
      country: '미국',
      region: 'west',
      flag: '🇺🇸',
      code: 'US',
      info: { timezone: '서울보다 -14시간(12월 기준)', currency: '미국 달러(USD)', plug: '120V · A·B 타입', apps: 'MTA 지하철·우버·구글맵' },
      tagline: '타임스스퀘어부터 브루클린 브리지까지, 꿈의 도시',
      highlights: ['타임스스퀘어', '센트럴파크', '자유의 여신상', '브루클린 브리지'],
      bestFor: '4~6일',
      gradient: ['#1a2238', '#4f6db0'],
      flightKRW: 1650000,
      lodging: { solo: 170000, couple: 260000, kids: 340000, parents: 310000 },
      transitPassPerDay: 14000,
      airportTransfer: 45000,
      dailyFood: 32000,
      miscPerDay: 12000,
      defaultBudget: 3500000,
      currencyNote: '1 USD 약 1,400원 기준',
      transitNote: '지하철(MTA)·버스·공항 이동(에어트레인·택시) 왕복 포함',
      checklist: [
        'ESTA(미국 전자여행허가) 승인 확인',
        '국제결제 카드·소액 달러 현금',
        'A·B 타입 변환 플러그(120V)',
        '우산·따뜻한 겉옷(12월 한파)',
        '메트로카드·구글맵'
      ],
      courses: [
        {
          id: 'arrival', title: '도착 & 미드타운', area: 'JFK공항·미드타운', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: 'JFK공항 도착 & 미드타운으로 이동', type: 'transport', cost: 0, area: '공항', note: '에어트레인+지하철 약 60분. 왕복 이동비는 교통비에 포함.' },
            { slot: 'lunch', name: '미드타운 델리 샌드위치 첫 끼', type: 'food', cost: 18000, area: '미드타운', note: '뉴욕 델리 샌드위치 12~18 USD.' },
            { slot: 'afternoon', name: '호텔 체크인 & 5번가 산책', type: 'sight', cost: 0, area: '미드타운', note: '5번가·브라이언트파크 산책.' },
            { slot: 'evening', name: '타임스스퀘어 야경 & 저녁', type: 'food', cost: 30000, area: '타임스스퀘어', note: '네온 야경. 저녁은 홀푸드 마켓·델리.' }
          ]
        },
        {
          id: 'timesquare', title: '타임스스퀘어 & 그랜드센트럴', area: '미드타운', styles: ['activity', 'food'], fits: ['couple', 'parents', 'solo', 'kids'], priority: 5,
          items: [
            { slot: 'morning', name: '그랜드센트럴 터미널 & 브라이언트파크', type: 'sight', cost: 0, area: '미드타운', note: '천체 천장과 뉴욕공립도서관 산책.' },
            { slot: 'lunch', name: '그랜드센트럴 옴스테드 카페 점심', type: 'food', cost: 18000, area: '미드타운', note: '터미널 내 카페·푸드홀.' },
            { slot: 'afternoon', name: '타임스스퀘어 & 록펠러센터 전망대', type: 'activity', cost: 40000, area: '록펠러', note: '탑 오브 더 록 전망대 약 40 USD. 예약 권장.' },
            { slot: 'evening', name: '브로드웨이 뮤지컬 또는 미드타운 저녁', type: 'food', cost: 35000, area: '브로드웨이', note: '뮤지컬은 러시 티켓 확인. 저녁은 미드타운 식당.' }
          ]
        },
        {
          id: 'centralpark', title: '센트럴파크 & 메트로폴리탄', area: '센트럴파크·어퍼이스트', styles: ['relax', 'activity'], fits: ['parents', 'couple', 'solo', 'kids'], priority: 5,
          items: [
            { slot: 'morning', name: '센트럴파크 산책', type: 'sight', cost: 0, area: '센트럴파크', note: '베데스다 분수·셰익스피어 가든 산책.' },
            { slot: 'lunch', name: '어퍼웨스트 카페 점심', type: 'food', cost: 22000, area: '어퍼웨스트', note: '뉴욕 델리·베이글 점심.' },
            { slot: 'afternoon', name: '메트로폴리탄 미술관', type: 'activity', cost: 45000, area: '어퍼이스트', note: '성인 30 USD. 원하는 금액 제안 방식 병행.' },
            { slot: 'evening', name: '어퍼웨스트 저녁', type: 'food', cost: 30000, area: '어퍼웨스트', note: '동네 비스트로·버거.' }
          ]
        },
        {
          id: 'downtown', title: '자유의 여신상 & 브루클린 브리지', area: '다운타운·브루클린', styles: ['activity'], fits: ['couple', 'parents', 'solo', 'kids'], priority: 5,
          items: [
            { slot: 'morning', name: '배터리파크 & 자유의 여신상 페리', type: 'activity', cost: 35000, area: '배터리파크', note: '페리·자유의 여신상 입장 약 25 USD. 보안검색 대기.' },
            { slot: 'lunch', name: '월스트리트 델리 점심', type: 'food', cost: 20000, area: '월스트리트', note: '월스트리트 델리·피자.' },
            { slot: 'afternoon', name: '브루클린 브리지 워크 & 덤보', type: 'sight', cost: 0, area: '브루클린', note: '브리지 위 도보 산책. 덤보 사진 명소.' },
            { slot: 'evening', name: '브루클린 하이츠 저녁', type: 'food', cost: 32000, area: '브루클린', note: '브루클린 피자·레스토랑.' }
          ]
        },
        {
          id: 'museum', title: '9·11 메모리얼 & 첼시마켓', area: '다운타운·첼시', styles: ['relax', 'food'], fits: ['couple', 'parents', 'solo'], priority: 4,
          items: [
            { slot: 'morning', name: '9·11 메모리얼 & 원월드 전망대', type: 'activity', cost: 50000, area: '다운타운', note: '메모리얼 무료, 박물관·전망대 유료(약 35 USD).' },
            { slot: 'lunch', name: '첼시마켓 피자·타코 점심', type: 'food', cost: 20000, area: '첼시', note: '첼시마켓 푸드홀. 로버츠 스테이크 피자.' },
            { slot: 'afternoon', name: '하이라인 공원 & 허드슨야드', type: 'sight', cost: 0, area: '첼시', note: '옛 철길 공원 산책. 허드슨야드 구경.' },
            { slot: 'evening', name: '첼시·미트패킹 저녁', type: 'food', cost: 35000, area: '미트패킹', note: '미트패킹 식당가. 주말 예약 권장.' }
          ]
        },
        {
          id: 'soho', title: '소호 & 이스트빌리지', area: '소호·이스트빌리지', styles: ['budget', 'food'], fits: ['solo', 'couple', 'kids'], priority: 4,
          items: [
            { slot: 'morning', name: '소호 거리 산책 & 캐스트아이언', type: 'sight', cost: 0, area: '소호', note: '주철 건물과 부티크 거리.' },
            { slot: 'lunch', name: '이스트빌리지 베이글 점심', type: 'food', cost: 18000, area: '이스트빌리지', note: '뉴욕 베이글과 커피.' },
            { slot: 'afternoon', name: '워싱턴스퀘어파크 & 쇼핑', type: 'shop', cost: 20000, area: '그리니치', note: '공원 산책과 소호 쇼핑.' },
            { slot: 'evening', name: '이스트빌리지 라멘·피자 저녁', type: 'food', cost: 28000, area: '이스트빌리지', note: '뉴욕 라멘·피자집. 웨이팅 있음.' }
          ]
        },
        {
          id: 'departure', title: '마지막 날 & 귀국', area: '미드타운·공항', styles: [], fits: ['solo', 'couple', 'kids', 'parents'], priority: 0,
          items: [
            { slot: 'morning', name: '5번가·메이시스 기념품 쇼핑', type: 'shop', cost: 20000, area: '미드타운', note: '뉴욕 기념품·초콜릿·브랜드 쇼핑.' },
            { slot: 'lunch', name: '미드타운 마지막 피자 점심', type: 'food', cost: 18000, area: '미드타운', note: '뉴욕 스타일 피자 한 조각.' },
            { slot: 'afternoon', name: 'JFK공항으로 이동 & 면세점', type: 'transport', cost: 0, area: '공항', note: '에어트레인+지하철 약 60분. 국제선 3시간 전 도착 권장.' },
            { slot: 'evening', name: '귀국', type: 'transport', cost: 0, area: '공항', note: '출국심사·면세점.' }
          ]
        }
      ]
    }
  ];

  var CITIES_BY_ID = {};
  CITIES.forEach(function (c) { CITIES_BY_ID[c.id] = c; });

  /* 목록에 없는 도시를 직접 입력했을 때 권역 프리셋으로 기본 도시 객체 생성 */
  function buildCustomCity(name, regionKey) {
    var key = CUSTOM_REGIONS[regionKey] ? regionKey : 'near';
    var r = CUSTOM_REGIONS[key];
    var cityName = String(name == null ? '' : name).trim().slice(0, 30) || '나만의 도시';
    var allFits = ['solo', 'couple', 'kids', 'parents'];
    var food1 = Math.round(r.dailyFood * 0.6);
    var food2 = Math.round(r.dailyFood * 0.75);
    var food3 = Math.round(r.dailyFood * 1.15);
    var act = Math.round(r.dailyFood * 1.5);
    function it(slot, itemName, type, cost, area, note) {
      return { slot: slot, name: itemName, type: type, cost: cost, area: area, note: note };
    }
    var courses = [
      {
        id: 'arrival', title: '도착 & 시내 적응', area: '공항·숙소 주변', styles: [], fits: allFits, priority: 0,
        items: [
          it('morning', cityName + ' 공항·터미널 도착 & 시내 이동', 'transport', 0, '공항', '공항에서 숙소까지 대중교통·택시 기준. 왕복 이동비는 교통비에 포함돼요.'),
          it('lunch', cityName + ' 숙소 근처 현지 첫 끼', 'food', food1, '숙소 주변', '첫 끼는 숙소 근처 식당에서 가볍게.'),
          it('afternoon', cityName + ' 호텔 체크인 & 중심가 산책', 'sight', 0, '중심가', '중심가를 걸으며 동선을 미리 익혀 두세요.'),
          it('evening', cityName + ' 첫날 저녁 & 야경 산책', 'food', food2, '중심가', '저녁은 현지 인기 식당에서. 영업시간을 미리 확인해요.')
        ]
      },
      {
        id: 'landmark', title: cityName + ' 랜드마크 & 구시가', area: '구시가', styles: ['activity', 'relax'], fits: allFits, priority: 5,
        items: [
          it('morning', cityName + ' 대표 랜드마크 관람', 'activity', act, '구시가', '현지 대표 명소. 온라인 예매가 저렴한 경우가 많아요.'),
          it('lunch', cityName + ' 구시가 로컬 맛집 점심', 'food', food1, '구시가', '관광객 메뉴 가격을 먼저 확인하고 주문하세요.'),
          it('afternoon', cityName + ' 구시가 골목 & 전망 산책', 'sight', 0, '구시가', '편한 신발로 걸어 다니기 좋은 코스.'),
          it('evening', cityName + ' 구시가 야경 & 저녁', 'food', food3, '구시가', '해질 무렵 야경 명소를 함께 들러요.')
        ]
      },
      {
        id: 'food', title: cityName + ' 현지 시장 & 미식', area: '시장·먹자골목', styles: ['food', 'budget'], fits: allFits, priority: 4,
        items: [
          it('morning', cityName + ' 재래시장·아침 시장', 'sight', 0, '시장', '현지 과일·간식·기념품을 구경해요.'),
          it('lunch', cityName + ' 시장 길거리 음식 점심', 'food', food1, '시장', '여러 가지를 조금씩 맛보는 게 포인트.'),
          it('afternoon', cityName + ' 카페 거리 & 로컬 디저트', 'food', Math.round(food1 * 0.5), '카페 거리', '현지 디저트와 커피로 잠시 쉬어 가요.'),
          it('evening', cityName + ' 먹자골목 현지 저녁', 'food', food3, '먹자골목', '현지인 많은 골목 식당을 골라 보세요.')
        ]
      },
      {
        id: 'museum', title: cityName + ' 박물관 & 문화 체험', area: '문화 지구', styles: ['activity', 'budget'], fits: allFits, priority: 4,
        items: [
          it('morning', cityName + ' 국립·시립 박물관', 'activity', Math.round(act * 0.6), '문화 지구', '상설전 무료인 경우가 많아요. 휴관일 확인.'),
          it('lunch', cityName + ' 문화 지구 브런치 카페', 'food', food2, '문화 지구', '박물관 근처 카페에서 점심.'),
          it('afternoon', cityName + ' 현지 문화 체험·공방 투어', 'activity', Math.round(act * 0.8), '문화 지구', '체험 프로그램은 전날 예약이 안전해요.'),
          it('evening', cityName + ' 공연·야시장 또는 자유 저녁', 'food', food2, '중심가', '현지 공연이나 야시장 일정을 넣어 보세요.')
        ]
      },
      {
        id: 'nature', title: cityName + ' 공원·자연 & 전망', area: '근교·공원', styles: ['relax', 'activity'], fits: allFits, priority: 4,
        items: [
          it('morning', cityName + ' 대표 공원·해변 산책', 'sight', 0, '공원', '도시 근교 자연 명소에서 여유롭게.'),
          it('lunch', cityName + ' 공원 근처 피크닉·카페 점심', 'food', food1, '공원', '마트에서 간식을 사서 피크닉도 좋아요.'),
          it('afternoon', cityName + ' 전망대·전망 스팟', 'activity', Math.round(act * 0.7), '전망대', '일몰 시간에 맞추면 사진이 잘 나와요.'),
          it('evening', cityName + ' 야경 명소 & 저녁', 'food', food2, '중심가', '하루의 마무리는 야경과 현지 저녁.')
        ]
      },
      {
        id: 'shopping', title: cityName + ' 쇼핑 & 카페 거리', area: '쇼핑 지구', styles: ['relax', 'budget', 'food'], fits: allFits, priority: 3,
        items: [
          it('morning', cityName + ' 대표 상점가·백화점', 'shop', Math.round(r.miscPerDay * 0.8), '쇼핑 지구', '면세·택스리펀 조건을 미리 확인해요.'),
          it('lunch', cityName + ' 쇼핑몰 푸드코트 점심', 'food', food1, '쇼핑 지구', '푸드코트에서 간편하게.'),
          it('afternoon', cityName + ' 감성 카페 거리 산책', 'food', Math.round(food1 * 0.5), '카페 거리', '사진 찍기 좋은 카페 거리.'),
          it('evening', cityName + ' 마지막 저녁 & 기념품', 'food', food3, '쇼핑 지구', '기념품 쇼핑과 함께 마지막 저녁.')
        ]
      },
      {
        id: 'departure', title: '마지막 날 & 귀국', area: '숙소·공항', styles: [], fits: allFits, priority: 0,
        items: [
          it('morning', cityName + ' 기념품·시장 마지막 쇼핑', 'shop', Math.round(r.miscPerDay * 0.6), '중심가', '기념품과 남은 현지 화폐 정리.'),
          it('lunch', cityName + ' 숙소 근처 마지막 점심', 'food', food1, '숙소 주변', '출발 전 든든하게 한 끼.'),
          it('afternoon', cityName + ' 공항·터미널로 이동 & 면세점', 'transport', 0, '공항', '국제선은 2~3시간 전 도착을 권장해요.'),
          it('evening', cityName + ' 귀가', 'transport', 0, '공항', '탑승 수속 후 귀가.')
        ]
      }
    ];
    return {
      id: 'custom', name: cityName, country: r.country, region: key, flag: r.flag, code: r.code, custom: true,
      info: r.info,
      tagline: cityName + ' 맞춤 기본 일정 프레임 (' + r.label + ' 기준)',
      highlights: [cityName + ' 대표 명소', '현지 시장', '공원·전망대', '쇼핑 거리'],
      bestFor: key === 'kr' ? '2~3일' : (key === 'near' ? '3~4일' : '4~6일'),
      gradient: key === 'kr' ? ['#1b3a4b', '#3d8fa8'] : (key === 'near' ? ['#1f4d3a', '#7cc08a'] : ['#2b2f4a', '#8f96c9']),
      flightKRW: r.flightKRW, lodging: r.lodging,
      transitPassPerDay: r.transitPassPerDay, airportTransfer: r.airportTransfer,
      dailyFood: r.dailyFood, miscPerDay: r.miscPerDay, defaultBudget: r.defaultBudget,
      currencyNote: r.currencyNote, transitNote: r.transitNote,
      checklist: r.checklist.concat(['여행자보험·비상 연락처 저장']),
      courses: courses
    };
  }

  global.TripData = {
    PARTY: PARTY,
    STYLES: STYLES,
    SLOTS: SLOTS,
    SLOT_LABELS: SLOT_LABELS,
    TYPE_LABELS: TYPE_LABELS,
    REGIONS: REGIONS,
    CUSTOM_REGIONS: CUSTOM_REGIONS,
    buildCustomCity: buildCustomCity,
    CITIES: CITIES,
    CITIES_BY_ID: CITIES_BY_ID
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* HARU TRIP UI (2026-12, v1.1.0) */
(function () {
  'use strict';

  var DATA = window.TripData;
  var CORE = window.TripCore;
  var CONFIG = window.HARU_TRIP_CONFIG;
  var PLACES = window.TripPlaces || null;
  var PLACES_BASE = String(CONFIG.placesApiBase || '').replace(/\/+$/, '');
  var MAX_PEOPLE = CORE.MAX_PEOPLE || 20;
  var AIRPORT_CODES = {
    tokyo: 'NRT', osaka: 'KIX', danang: 'DAD', jeju: 'CJU', bangkok: 'BKK', paris: 'CDG',
    busan: 'PUS', gyeongju: 'KPO', gangneung: 'KAG', fukuoka: 'FUK', sapporo: 'CTS', okinawa: 'OKA',
    nhatrang: 'CXR', bali: 'DPS', singapore: 'SIN', taipei: 'TPE', hongkong: 'HKG',
    london: 'LHR', rome: 'FCO', newyork: 'JFK'
  };

  var form = {
    dest: 'tokyo',
    days: 3,
    who: 'couple',
    style: 'food',
    budget: DATA.CITIES_BY_ID.tokyo.defaultBudget,
    adults: 2,
    children: 0,
    customName: '',
    customRegion: 'near',
    startDate: null,
    endDate: null
  };
  var calView = { year: 0, month: 0, ready: false };
  var activeRegion = 'all';
  var budgetTouched = false;
  var state = null;
  var checklist = [];
  var memoStore = {};
  var dragSource = null;
  var toastTimer = null;
  var animateNext = false;

  /* 실시간 숙소·맛집(Google Places Worker) 상태 */
  var placesTab = 'lodging';
  var placesRuntime = {};   /* key -> { status: loading|ready|unconfigured|error, error, at } */
  var placesLive = {};      /* key -> { lodging: [], food: [], at, partial } */
  var placesHealth = null;  /* null=미확인, true/false = Worker /health.places_configured */
  var placesHealthInfo = null; /* { configured, remaining } */
  var placesHealthAt = 0;

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmt(n) {
    return Math.round(Number(n) || 0).toLocaleString('ko-KR');
  }

  function fmtShort(n) {
    var man = Math.round((Number(n) || 0) / 10000);
    return man.toLocaleString('ko-KR') + '만';
  }

  function clamp(n, min, max) {
    n = Math.round(Number(n));
    if (!isFinite(n)) { return min; }
    return Math.min(max, Math.max(min, n));
  }

  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2800);
  }

  function formCity() {
    if (form.dest === 'custom') {
      return CORE.getCity({ dest: 'custom', customName: form.customName, customRegion: form.customRegion });
    }
    return DATA.CITIES_BY_ID[form.dest] || null;
  }

  function stateCity() {
    return state ? CORE.getCity(state) : null;
  }

  function isCustomDest() { return form.dest === 'custom'; }

  /* ---------- form controls ---------- */

  function renderRegionTabs() {
    var tabs = [
      { key: 'all', label: '전체', count: DATA.CITIES.length },
      { key: 'kr', label: DATA.REGIONS.kr },
      { key: 'jp', label: DATA.REGIONS.jp },
      { key: 'asia', label: DATA.REGIONS.asia },
      { key: 'west', label: DATA.REGIONS.west },
      { key: 'custom', label: '직접 입력' }
    ];
    $('region-tabs').innerHTML = tabs.map(function (t) {
      return '<button type="button" class="region-tab" role="tab" aria-selected="false" data-region="' + t.key + '">' +
        esc(t.label) + (t.count ? ' <small>' + t.count + '</small>' : '') + '</button>';
    }).join('');
  }

  function renderDestGrid() {
    var grid = $('dest-grid');
    var panel = $('custom-panel');
    if (activeRegion === 'custom') {
      grid.innerHTML = '';
      grid.hidden = true;
      panel.hidden = false;
      return;
    }
    grid.hidden = false;
    panel.hidden = true;
    var list = DATA.CITIES.filter(function (c) {
      return activeRegion === 'all' || c.region === activeRegion;
    });
    grid.innerHTML = list.map(function (c) {
      return '<button type="button" class="dest-option" role="radio" aria-checked="false" data-dest="' + c.id + '" aria-label="' + esc(c.name) + ', ' + esc(c.country) + '">' +
        '<span class="dest-code" aria-hidden="true">' + esc(c.code) + '</span>' +
        '<span class="dest-name">' + esc(c.name) + '</span>' +
        '<span class="dest-country">' + esc(c.country) + '</span>' +
        '</button>';
    }).join('');
  }

  function renderFormControls() {
    renderRegionTabs();
    renderDestGrid();

    var daysGroup = $('days-group');
    var daysHtml = '';
    for (var d = 1; d <= 7; d++) {
      daysHtml += '<button type="button" class="seg-btn" role="radio" aria-checked="false" data-days="' + d + '">' + d + '일</button>';
    }
    daysGroup.innerHTML = daysHtml;

    var nightsGroup = $('nights-group');
    if (nightsGroup) {
      var nightsHtml = '';
      for (var n = 0; n < CORE.MAX_DAYS; n++) {
        nightsHtml += '<button type="button" class="preset-btn nights-btn" data-nights="' + n + '" aria-pressed="false">' + (n === 0 ? '당일' : n + '박 ' + (n + 1) + '일') + '</button>';
      }
      nightsGroup.innerHTML = nightsHtml;
    }

    $('who-group').innerHTML = Object.keys(DATA.PARTY).map(function (key) {
      var p = DATA.PARTY[key];
      return '<button type="button" class="seg-btn" role="radio" aria-checked="false" data-who="' + key + '">' + esc(p.label) + ' <small>' + esc(p.sub) + '</small></button>';
    }).join('');

    $('style-group').innerHTML = Object.keys(DATA.STYLES).map(function (key) {
      var s = DATA.STYLES[key];
      return '<button type="button" class="style-option" role="radio" aria-checked="false" data-style="' + key + '">' +
        '<span class="style-emoji" aria-hidden="true">' + s.emoji + '</span>' +
        '<span class="style-name">' + esc(s.label) + '</span>' +
        '<span class="style-desc">' + esc(s.desc) + '</span>' +
        '</button>';
    }).join('');

    var regionSel = $('custom-region');
    regionSel.innerHTML = Object.keys(DATA.CUSTOM_REGIONS).map(function (key) {
      var r = DATA.CUSTOM_REGIONS[key];
      return '<option value="' + key + '">' + esc(r.label) + '</option>';
    }).join('');

    var totals = [1, 2, 3, 4, 5, 6, 8, 10];
    $('people-presets').innerHTML = totals.map(function (n) {
      return '<button type="button" class="preset-btn people-preset" data-people-total="' + n + '">' + n + '명</button>';
    }).join('');
  }

  function renderBudgetPresets() {
    var city = formCity();
    var base = city ? city.defaultBudget : 1000000;
    var presets = [
      { label: '알뜰 ' + fmtShort(base * 0.8), value: Math.round(base * 0.8 / 10000) * 10000 },
      { label: '기본 ' + fmtShort(base), value: base },
      { label: '여유 ' + fmtShort(base * 1.3), value: Math.round(base * 1.3 / 10000) * 10000 }
    ];
    $('budget-presets').innerHTML = presets.map(function (p) {
      return '<button type="button" class="preset-btn" data-budget="' + p.value + '">' + esc(p.label) + '</button>';
    }).join('');
  }

  function peopleText(adults, children) {
    if (children > 0) { return '성인 ' + adults + '명 + 아이 ' + children + '명'; }
    return '성인 ' + adults + '명';
  }

  function syncCustomPanel() {
    var panel = $('custom-panel');
    if (!panel) { return; }
    var input = $('custom-city-input');
    if (document.activeElement !== input) { input.value = form.customName; }
    $('custom-region').value = form.customRegion;
    var r = DATA.CUSTOM_REGIONS[form.customRegion] || DATA.CUSTOM_REGIONS.near;
    $('custom-note').textContent = r.label + ' 기본 프레임: 왕복 항공 약 ' + fmt(r.flightKRW) + '원 · 1박 숙소 약 ' + fmt(r.lodging.couple) + '원(2인) · 1일 식비 ' + fmt(r.dailyFood) + '원';
  }

  function syncPeopleUI() {
    var total = form.adults + form.children;
    $('adults-input').value = form.adults;
    $('children-input').value = form.children;
    $('people-total').textContent = '총 ' + total + '명';
    var p = DATA.PARTY[form.who];
    var cap = form.who === 'solo' ? 1 : (p.size || 2);
    var rooms = Math.max(1, Math.ceil(total / cap));
    $('people-note').textContent = peopleText(form.adults, form.children) + ' · 총 ' + total + '명 · 숙소 ' + cap + '인실 기준 ' + rooms + '실';
    Array.prototype.forEach.call(document.querySelectorAll('[data-people-step]'), function (btn) {
      var group = btn.getAttribute('data-people-step');
      var step = Number(btn.getAttribute('data-step'));
      if (group === 'adults') {
        btn.disabled = (step < 0 && form.adults <= 1) || (step > 0 && total >= MAX_PEOPLE);
      } else {
        btn.disabled = (step < 0 && form.children <= 0) || (step > 0 && total >= MAX_PEOPLE);
      }
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-people-total]'), function (btn) {
      btn.setAttribute('aria-pressed', String(Number(btn.getAttribute('data-people-total')) === total));
    });
    var city = formCity();
    if (form.dest === 'custom') {
      $('who-note').textContent = DATA.PARTY[form.who].label + ' · ' + (city ? city.name : '직접 입력 도시') + ' 기준으로 일정과 경비를 계산해요';
    } else {
      $('who-note').textContent = DATA.PARTY[form.who].label + ' · ' + peopleText(form.adults, form.children) + ' 기준으로 숙소와 식비를 계산해요';
    }
    updateHero();
  }

  /* ---------- 달력 날짜 범위 선택기 (v1.1.3) ---------- */

  function monthIndexOf(y, m) { return y * 12 + (m - 1); }

  function todayMonthIndex() {
    var t = new Date();
    return monthIndexOf(t.getFullYear(), t.getMonth() + 1);
  }

  function calViewFromDate(dateStr) {
    if (CORE.isValidDateStr(dateStr)) {
      calView.year = Number(dateStr.slice(0, 4));
      calView.month = Number(dateStr.slice(5, 7));
      calView.ready = true;
      return;
    }
    var t = new Date();
    calView.year = t.getFullYear();
    calView.month = t.getMonth() + 1;
    calView.ready = true;
  }

  function ensureCalView() {
    if (!calView.ready) { calViewFromDate(form.startDate); }
  }

  function syncDaysUI() {
    Array.prototype.forEach.call(document.querySelectorAll('#days-group .seg-btn'), function (el) {
      el.setAttribute('aria-checked', String(Number(el.getAttribute('data-days')) === form.days));
    });
    var note = $('days-note');
    if (note) {
      if (form.startDate && form.endDate) {
        note.textContent = '달력 선택과 연동돼요 · ' + CORE.rangeSummary(form.startDate, form.days);
      } else {
        note.textContent = '1일 ~ 7일 · 출발일을 고른 뒤 빠른 박수 칩을 누르면 귀국일이 자동 계산돼요';
      }
    }
  }

  function renderDateSummary() {
    var el = $('date-summary');
    if (!el) { return; }
    var start = form.startDate;
    var end = form.endDate;
    if (CORE.isValidDateStr(start) && CORE.isValidDateStr(end)) {
      var span = CORE.diffDays(start, end) + 1;
      el.setAttribute('data-range', 'complete');
      el.textContent = CORE.rangeSummary(start, span);
    } else if (CORE.isValidDateStr(start)) {
      el.setAttribute('data-range', 'start');
      el.textContent = CORE.formatDotDate(start) + ' 출발 · 귀국일을 클릭하세요';
    } else {
      el.setAttribute('data-range', 'none');
      el.textContent = '달력에서 출발일과 귀국일을 클릭하세요 (' + (form.days - 1) + '박 ' + form.days + '일 기준)';
    }
  }

  function renderNightsQuick() {
    var hasRange = !!(CORE.isValidDateStr(form.startDate) && CORE.isValidDateStr(form.endDate));
    var nights = hasRange ? CORE.diffDays(form.startDate, form.endDate) : -1;
    Array.prototype.forEach.call(document.querySelectorAll('#nights-group [data-nights]'), function (el) {
      el.setAttribute('aria-pressed', String(hasRange && Number(el.getAttribute('data-nights')) === nights));
    });
  }

  function renderCalendar() {
    var grid = $('cal-grid');
    if (!grid) { return; }
    ensureCalView();
    var today = CORE.todayStr();
    var y = calView.year;
    var m = calView.month;
    var firstWeekday = new Date(y, m - 1, 1).getDay();
    var daysInMonth = new Date(y, m, 0).getDate();
    $('cal-month').textContent = y + '년 ' + m + '월';
    var viewIdx = monthIndexOf(y, m);
    var minIdx = todayMonthIndex();
    var prevBtn = $('cal-prev');
    var nextBtn = $('cal-next');
    if (prevBtn) { prevBtn.disabled = viewIdx <= minIdx; }
    if (nextBtn) { nextBtn.disabled = viewIdx >= minIdx + 24; }

    var cells = '';
    var i;
    for (i = 0; i < firstWeekday; i++) { cells += '<span class="cal-blank" aria-hidden="true"></span>'; }
    for (var d = 1; d <= daysInMonth; d++) {
      var ds = y + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
      var weekday = (firstWeekday + d - 1) % 7;
      var isPast = ds < today;
      var isToday = ds === today;
      var isStart = !!(form.startDate && ds === form.startDate);
      var isEnd = !!(form.endDate && ds === form.endDate);
      var inRange = !!(form.startDate && form.endDate && ds > form.startDate && ds < form.endDate);
      var cls = 'cal-day';
      if (isStart) { cls += ' start'; }
      if (isEnd) { cls += ' end'; }
      if (inRange) { cls += ' in-range'; }
      if (isToday) { cls += ' is-today'; }
      if (isPast) { cls += ' is-past'; }
      if (weekday === 0) { cls += ' is-sun'; }
      if (weekday === 6) { cls += ' is-sat'; }
      var tag = '';
      if (isStart && isEnd) { tag = '<em class="cal-tag">당일</em>'; }
      else if (isStart) { tag = '<em class="cal-tag">출발</em>'; }
      else if (isEnd) { tag = '<em class="cal-tag">귀국</em>'; }
      var label = y + '년 ' + m + '월 ' + d + '일 ' + CORE.weekdayKo(ds) + '요일' + (isPast ? ' (지난 날짜)' : '');
      cells += '<button type="button" class="' + cls + '" data-date="' + ds + '" data-weekday="' + weekday + '"' +
        ' aria-pressed="' + ((isStart || isEnd) ? 'true' : 'false') + '"' +
        (isPast ? ' disabled aria-disabled="true"' : '') +
        ' aria-label="' + label + '"><span class="cal-num">' + d + '</span>' + tag + '</button>';
    }
    var trailing = (7 - ((firstWeekday + daysInMonth) % 7)) % 7;
    for (i = 0; i < trailing; i++) { cells += '<span class="cal-blank" aria-hidden="true"></span>'; }
    grid.innerHTML = cells;
    renderDateSummary();
    renderNightsQuick();
  }

  function shiftCalendarMonth(delta) {
    ensureCalView();
    var idx = monthIndexOf(calView.year, calView.month) + delta;
    var minIdx = todayMonthIndex();
    if (idx < minIdx) { idx = minIdx; }
    if (idx > minIdx + 24) { idx = minIdx + 24; }
    calView.year = Math.floor(idx / 12);
    calView.month = (idx % 12) + 1;
    renderCalendar();
  }

  /* 달력 날짜 클릭: 첫 클릭 = 출발일, 두 번째 클릭 = 귀국일 (1~7일 범위로 보정) */
  function handleCalendarDateClick(ds) {
    if (!CORE.isValidDateStr(ds)) { return; }
    var today = CORE.todayStr();
    if (ds < today) { return; }
    if (!form.startDate || (form.startDate && form.endDate)) {
      form.startDate = ds;
      form.endDate = null;
      syncDaysUI();
      renderCalendar();
      updateHero();
      return;
    }
    var start = form.startDate;
    var end = ds;
    if (end < start) {
      var tmp = start; start = end; end = tmp;
    }
    var span = CORE.diffDays(start, end) + 1;
    if (span > CORE.MAX_DAYS) {
      end = CORE.addDays(start, CORE.MAX_DAYS - 1);
      span = CORE.MAX_DAYS;
      toast('달력에서는 최대 ' + CORE.MAX_DAYS + '일(' + (CORE.MAX_DAYS - 1) + '박)까지 선택할 수 있어요');
    }
    form.startDate = start;
    form.endDate = end;
    form.days = span;
    syncDaysUI();
    renderCalendar();
    updateHero();
  }

  /* 빠른 박수 칩: 출발일(없으면 오늘) 기준으로 귀국일 자동 계산 */
  function applyNightsQuick(nights) {
    nights = clamp(nights, 0, CORE.MAX_DAYS - 1);
    var today = CORE.todayStr();
    var start = (CORE.isValidDateStr(form.startDate) && form.startDate >= today) ? form.startDate : today;
    form.startDate = start;
    form.endDate = CORE.addDays(start, nights);
    form.days = nights + 1;
    calViewFromDate(start);
    syncDaysUI();
    renderCalendar();
    updateHero();
  }

  function syncFormUI() {
    Array.prototype.forEach.call(document.querySelectorAll('#region-tabs .region-tab'), function (el) {
      el.setAttribute('aria-selected', String(el.getAttribute('data-region') === activeRegion));
    });
    Array.prototype.forEach.call(document.querySelectorAll('#dest-grid .dest-option'), function (el) {
      el.setAttribute('aria-checked', String(el.getAttribute('data-dest') === form.dest));
    });
    if (CORE.isValidDateStr(form.startDate) && CORE.isValidDateStr(form.endDate)) {
      form.days = clamp(CORE.diffDays(form.startDate, form.endDate) + 1, 1, CORE.MAX_DAYS);
    }
    syncDaysUI();
    renderCalendar();
    Array.prototype.forEach.call(document.querySelectorAll('#who-group .seg-btn'), function (el) {
      el.setAttribute('aria-checked', String(el.getAttribute('data-who') === form.who));
    });
    Array.prototype.forEach.call(document.querySelectorAll('#style-group .style-option'), function (el) {
      el.setAttribute('aria-checked', String(el.getAttribute('data-style') === form.style));
    });
    $('budget-input').value = form.budget;
    var city = formCity();
    if (form.dest === 'custom') {
      $('who-note').textContent = DATA.PARTY[form.who].label + ' · ' + (city ? city.name : '직접 입력 도시') + ' 기준으로 일정과 경비를 계산해요';
    } else {
      $('who-note').textContent = DATA.PARTY[form.who].label + ' · ' + peopleText(form.adults, form.children) + ' 기준으로 숙소와 식비를 계산해요';
    }
    syncCustomPanel();
    syncPeopleUI();
    renderBudgetPresets();
    updateHero();
  }

  function heroCode(city) {
    if (city.custom) {
      return city.region === 'kr' ? 'KOR' : (city.region === 'near' ? 'ASIA' : 'WW');
    }
    return AIRPORT_CODES[city.id] || '✈';
  }

  function updateHero() {
    var city = formCity();
    if (!city) { return; }
    $('hero-dest-code').textContent = heroCode(city);
    $('hero-meta-city').textContent = city.name + ' ' + form.days + '일';
    $('hero-meta-who').textContent = DATA.PARTY[form.who].label + ' · ' + (form.adults + form.children) + '명';
    try {
      var st = CORE.createState({
        dest: form.dest, days: form.days, who: form.who, style: form.style, budget: form.budget,
        adults: form.adults, children: form.children, customName: form.customName, customRegion: form.customRegion
      });
      var b = CORE.calcBudget(st);
      $('hero-meta-price').textContent = '예상 1인 ' + fmtShort(b.perPerson) + '원';
      $('hero-days').innerHTML = st.itinerary.slice(0, 3).map(function (d, i) {
        return '<div><b>DAY ' + (i + 1) + '</b><small>' + esc(d.title) + '</small></div>';
      }).join('');
    } catch (e) { /* noop */ }
  }

  function setAdults(v) {
    form.adults = clamp(v, 1, MAX_PEOPLE);
    if (form.adults + form.children > MAX_PEOPLE) { form.children = MAX_PEOPLE - form.adults; }
    syncPeopleUI();
  }

  function setChildren(v) {
    form.children = clamp(v, 0, MAX_PEOPLE - form.adults);
    syncPeopleUI();
  }

  function setTotalPeople(total) {
    total = clamp(total, 1, MAX_PEOPLE);
    var children = Math.min(form.children, Math.max(0, total - 1));
    form.children = children;
    form.adults = total - children;
    syncPeopleUI();
  }

  function selectDest(dest) {
    if (dest !== 'custom' && !DATA.CITIES_BY_ID[dest]) { return; }
    form.dest = dest;
    var city = formCity();
    if (!budgetTouched && city) { form.budget = city.defaultBudget; }
    syncFormUI();
  }

  function setRegion(region) {
    activeRegion = region;
    if (region === 'custom') {
      form.dest = 'custom';
      if (!budgetTouched) {
        var cr = DATA.CUSTOM_REGIONS[form.customRegion] || DATA.CUSTOM_REGIONS.near;
        form.budget = cr.defaultBudget;
      }
    } else {
      var list = DATA.CITIES.filter(function (c) { return region === 'all' || c.region === region; });
      var visible = list.some(function (c) { return c.id === form.dest; });
      if (!visible && list.length) {
        form.dest = list[0].id;
        if (!budgetTouched) { form.budget = list[0].defaultBudget; }
      }
    }
    renderDestGrid();
    syncFormUI();
  }

  /* ---------- destinations & CTA ---------- */

  function renderDestinationCards() {
    $('destination-cards').innerHTML = DATA.CITIES.map(function (c) {
      var grad = 'linear-gradient(135deg,' + c.gradient[0] + ',' + c.gradient[1] + ')';
      return '<article class="dest-card" data-region-card="' + c.region + '">' +
        '<div class="dest-card-top" style="background:' + grad + '">' +
          '<div><div class="dc-code" aria-hidden="true">' + esc(c.code) + '</div><h3 class="dc-name">' + esc(c.name) + '</h3><div class="dc-sub">' + esc(c.country) + ' · ' + esc(c.bestFor) + ' 추천</div></div>' +
          '<span class="dc-best">' + esc(DATA.REGIONS[c.region] || '인기') + '</span>' +
        '</div>' +
        '<div class="dest-card-body">' +
          '<p class="dc-tagline">' + esc(c.tagline) + '</p>' +
          '<div class="dc-spots">' + c.highlights.map(function (h) { return '<span>' + esc(h) + '</span>'; }).join('') + '</div>' +
          '<div class="dc-foot">' +
            '<div class="dc-price">왕복 항공 <b>' + fmt(c.flightKRW) + '원</b>부터 · 예산 기본 ' + fmt(c.defaultBudget) + '원</div>' +
            '<button type="button" class="dc-pick" data-pick="' + c.id + '">이 도시로 짜기</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function renderCta() {
    var L = CONFIG.links || {};
    var archiveBtn = L.archive ? '<a class="btn btn-soft" href="' + esc(L.archive) + '" target="_blank" rel="noopener">무료 AI 프롬프트 아카이브 보기</a>' : '';
    var freeKitBtn = L.freeKit ? '<a class="btn btn-soft" href="' + esc(L.freeKit) + '" target="_blank" rel="noopener">무료 맛보기 키트 받기 ($0)</a>' : '';
    var kmongBtn = L.kmong5 ? '<a class="btn btn-primary" href="' + esc(L.kmong5) + '" target="_blank" rel="noopener">크몽 5호 보기 (199,000원~)</a>' : '';
    var kitBtn = L.automationKit ? '<a class="btn btn-soft" href="' + esc(L.automationKit) + '" target="_blank" rel="noopener">AI Solopreneur Kit ($29)</a>' : '';

    $('cta-grid').innerHTML =
      '<article class="cta-card cta-dark" id="archive-card">' +
        '<p class="cta-eyebrow">FREE AI PROMPTS</p>' +
        '<h3>여행 준비도 AI 프롬프트로 빠르게</h3>' +
        '<p>여행 일정 초안, 항공·숙소 비교표, 짐 싸기 목록까지. ChatGPT·Claude·Gemini에 붙여넣어 바로 쓰는 AI 프롬프트 50개가 무료입니다. 로그인 없이 검색하고 1클릭으로 복사하세요.</p>' +
        '<div class="cta-actions">' + archiveBtn + freeKitBtn + '</div>' +
        '<p class="cta-note">한국어 30 · English 20 · 무료 · 로그인 없음 · HARU PRESS</p>' +
      '</article>' +
      '<article class="cta-card" id="kmong-card">' +
        '<p class="cta-eyebrow">AI AUTOMATION</p>' +
        '<h3>여행 전후 반복 업무는 자동화로</h3>' +
        '<p>여행 준비가 끝난 뒤 사업 쪽 문의 접수·견적·정산·리뷰 답변 같은 반복 업무까지 줄이고 싶다면, 구글시트와 앱스크립트로 2일 만에 세팅해 드립니다.</p>' +
        '<div class="cta-actions">' + kmongBtn + kitBtn + '</div>' +
        '<p class="cta-note">크몽 5호 #931224 · 구글시트 + 앱스크립트 · STANDARD 199,000원부터 · 영문 키트 Gumroad $29</p>' +
      '</article>';
  }

  /* ---------- storage ---------- */

  function readChecklistStore() {
    try {
      var raw = window.localStorage.getItem(CORE.checklistStorageKey(state));
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) { return {}; }
  }

  function writeChecklistStore(map) {
    try { window.localStorage.setItem(CORE.checklistStorageKey(state), JSON.stringify(map)); } catch (e) { /* noop */ }
  }

  function loadChecklist() {
    var saved = readChecklistStore();
    checklist = CORE.buildChecklist(state).map(function (c) {
      return { id: c.id, label: c.label, checked: !!saved[c.label] };
    });
  }

  function checkedStore() {
    var map = {};
    checklist.forEach(function (c) { if (c.checked) { map[c.label] = true; } });
    return map;
  }

  function memoKey() {
    var destKey = state.dest === 'custom' ? 'custom-' + (state.customName || '') : state.dest;
    return 'harutrip.memo.v1:' + destKey + ':' + state.days + ':' + state.who + ':' + state.style;
  }

  function loadMemoStore() {
    try {
      var raw = window.localStorage.getItem(memoKey());
      var parsed = raw ? JSON.parse(raw) : {};
      memoStore = parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) { memoStore = {}; }
  }

  function saveMemo(name, value) {
    if (!state) { return; }
    if (value) { memoStore[name] = value; } else { delete memoStore[name]; }
    try { window.localStorage.setItem(memoKey(), JSON.stringify(memoStore)); } catch (e) { /* noop */ }
  }

  function updateChecklistProgress() {
    var total = checklist.length;
    var done = checklist.filter(function (c) { return c.checked; }).length;
    var pct = total ? Math.round(done / total * 100) : 0;
    var text = $('checklist-progress');
    if (text) {
      text.innerHTML = '준비 완료 <span>' + done + '</span> / ' + total + ' · ' + pct + '%';
    }
    var bar = $('checklist-bar-fill');
    if (bar) { bar.style.width = pct + '%'; }
  }

  /* ---------- maps ---------- */

  function mapQuery(city, it) {
    return (city.name + ' ' + (it.area || '') + ' ' + it.name).replace(/\s+/g, ' ').trim();
  }

  function itemMapUrl(city, it) {
    var q = mapQuery(city, it);
    if (city.region === 'kr') {
      return 'https://map.naver.com/p/search/' + encodeURIComponent(q);
    }
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
  }

  /* ---------- places: 실시간 숙소·맛집 + 도시별 폴백 ---------- */

  function placesKey(city) {
    return PLACES ? PLACES.cityKey(city) : 'unknown';
  }

  function placesGuide(city) {
    if (PLACES) { return PLACES.guideFor(city); }
    return { key: 'unknown', coords: null, lodging: [], food: [] };
  }

  function isCurrentPlacesKey(key) {
    return !!(state && placesKey(stateCity()) === key);
  }

  /* HTTP 오류(500/429 등)에도 reject하지 않고 결과를 돌려줘 화면이 깨지지 않게 한다 */
  function fetchJson(url, timeoutMs) {
    return new Promise(function (resolve) {
      if (typeof window.fetch !== 'function') {
        resolve({ ok: false, status: 0, data: null, reason: 'no_fetch' });
        return;
      }
      var done = false;
      var timer = null;
      var ctrl = (typeof window.AbortController === 'function') ? new window.AbortController() : null;
      function finish(res) {
        if (done) { return; }
        done = true;
        if (timer) { window.clearTimeout(timer); }
        resolve(res);
      }
      timer = window.setTimeout(function () {
        if (ctrl) { try { ctrl.abort(); } catch (e) { /* noop */ } }
        finish({ ok: false, status: 0, data: null, reason: 'timeout' });
      }, timeoutMs || 9000);
      var opts = { method: 'GET', cache: 'no-store' };
      if (ctrl) { opts.signal = ctrl.signal; }
      window.fetch(url, opts).then(function (res) {
        return res.text().then(function (text) {
          var data = null;
          try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
          finish({ ok: !!res.ok, status: res.status, data: data, reason: '' });
        }, function () {
          finish({ ok: !!res.ok, status: res.status, data: null, reason: 'read_error' });
        });
      }, function () {
        finish({ ok: false, status: 0, data: null, reason: 'network' });
      });
    });
  }

  /* Worker /health의 places_configured(키 등록 여부)와 quota.remaining만 확인한다.
     키가 아직 없으면 /places/search를 부르지 않아 500 콘솔 오류 없이 폴백으로 자연스럽게 넘어가고,
     일일 한도를 다 써 remaining이 0이면 429를 부르지 않고 바로 폴백한다. */
  function checkPlacesHealth(force) {
    if (!PLACES_BASE) { return Promise.resolve({ configured: false, remaining: null }); }
    if (!force && placesHealthInfo && (Date.now() - placesHealthAt) < 60000) {
      return Promise.resolve(placesHealthInfo);
    }
    return fetchJson(PLACES_BASE + '/health', 6000).then(function (res) {
      var d = (res.ok && res.data) ? res.data : null;
      var remaining = null;
      if (d && d.quota && typeof d.quota.remaining === 'number' && isFinite(d.quota.remaining)) {
        remaining = Math.max(0, Math.round(d.quota.remaining));
      }
      placesHealthInfo = { configured: !!(d && d.places_configured === true), remaining: remaining };
      placesHealth = placesHealthInfo.configured;
      placesHealthAt = Date.now();
      return placesHealthInfo;
    });
  }

  function searchPlacesLive(city, kind, guide) {
    var q = PLACES ? PLACES.liveQuery(city, kind) : '';
    var url = PLACES_BASE + '/places/search?q=' + encodeURIComponent(q) + '&lang=ko&limit=3&radius=12000';
    if (guide && guide.coords) {
      url += '&lat=' + encodeURIComponent(String(guide.coords.lat)) + '&lng=' + encodeURIComponent(String(guide.coords.lng));
    }
    return fetchJson(url, 9000).then(function (res) {
      if (res.ok && res.data && res.data.ok === true && Array.isArray(res.data.places)) {
        return { ok: true, places: res.data.places.slice(0, 3), reason: '' };
      }
      var code = (res.data && res.data.error) ? String(res.data.error) : ('http_' + res.status);
      return { ok: false, places: [], reason: code, status: res.status };
    });
  }

  function loadPlaces(city, opts) {
    opts = opts || {};
    if (!PLACES_BASE || !city) { return Promise.resolve(null); }
    var key = placesKey(city);
    var rt = placesRuntime[key];
    if (!opts.force && rt && rt.status === 'loading') { return Promise.resolve(null); }
    placesRuntime[key] = { status: 'loading', error: '', at: Date.now() };
    if (isCurrentPlacesKey(key)) { paintPlaces(); }
    return checkPlacesHealth(!!opts.force).then(function (health) {
      if (!health.configured) {
        placesRuntime[key] = { status: 'unconfigured', error: 'server_not_configured', at: Date.now() };
        if (isCurrentPlacesKey(key)) { paintPlaces(); }
        return 'unconfigured';
      }
      if (health.remaining !== null && health.remaining <= 0) {
        placesRuntime[key] = { status: 'error', error: 'daily_quota_exceeded', at: Date.now() };
        if (isCurrentPlacesKey(key)) { paintPlaces(); }
        return 'error';
      }
      var guide = placesGuide(city);
      /* 남은 한도가 1건이면 숙소만 조회하고 맛집은 기본 추천으로 채운다(429 예방) */
      var jobs;
      if (health.remaining === 1) {
        jobs = [
          searchPlacesLive(city, 'lodging', guide),
          Promise.resolve({ ok: false, places: [], reason: 'daily_quota_exceeded' })
        ];
      } else {
        jobs = [
          searchPlacesLive(city, 'lodging', guide),
          searchPlacesLive(city, 'food', guide)
        ];
      }
      return Promise.all(jobs).then(function (res) {
        var lodging = res[0];
        var food = res[1];
        if (placesHealthInfo && placesHealthInfo.remaining !== null) {
          placesHealthInfo.remaining = Math.max(0, placesHealthInfo.remaining - (lodging.ok ? 1 : 0) - (food.ok ? 1 : 0));
        }
        if (lodging.ok || food.ok) {
          placesLive[key] = {
            lodging: lodging.ok ? lodging.places : [],
            food: food.ok ? food.places : [],
            at: Date.now(),
            partial: !(lodging.ok && food.ok)
          };
          placesRuntime[key] = { status: 'ready', error: '', at: Date.now() };
          if (isCurrentPlacesKey(key)) { paintPlaces(); }
          return 'live';
        }
        placesRuntime[key] = { status: 'error', error: (lodging.reason || food.reason || 'error'), at: Date.now() };
        if (isCurrentPlacesKey(key)) { paintPlaces(); }
        return 'error';
      });
    });
  }

  function handlePlacesLoadClick() {
    if (!state) { return; }
    var city = stateCity();
    if (!city) { return; }
    var rt = placesRuntime[placesKey(city)];
    if (rt && rt.status === 'loading') { return; }
    loadPlaces(city, { force: true }).then(function (result) {
      if (result === 'live') { toast('실시간 숙소·맛집 정보를 불러왔어요'); }
      else if (result === 'unconfigured') { toast('실시간 정보는 아직 준비 중이에요. 기본 추천 3곳을 보여드릴게요'); }
      else if (result === 'error') { toast('지금은 실시간 정보를 불러오지 못해 기본 추천을 보여드려요'); }
    });
  }

  function placesStatusInfo(model) {
    var rt = model.status;
    var hasLive = !!(model.live && ((model.live.lodging && model.live.lodging.length) || (model.live.food && model.live.food.length)));
    if (rt === 'loading') {
      return hasLive
        ? { badge: '실시간 정보 업데이트 중', cls: 'is-live', note: '최신 Google Places 정보를 다시 확인하고 있어요.' }
        : { badge: '실시간 정보 확인 중', cls: 'is-loading', note: 'Google Places 실시간 정보를 확인하고 있어요. 지금은 기본 추천을 먼저 보여드려요.' };
    }
    if (hasLive) {
      return { badge: '실시간 Google 정보', cls: 'is-live', note: 'Google Places 실시간 평점·영업시간·사진을 바탕으로 한 추천이에요.' };
    }
    if (rt === 'error') {
      var err = model.error || '';
      var why = (err === 'daily_quota_exceeded' || err === 'http_429') ? '오늘 실시간 조회 한도를 다 썼어요.' : '지금은 실시간 정보를 불러오지 못했어요.';
      return { badge: '기본 추천 가이드', cls: 'is-guide', note: why + ' 대신 도시별 기본 추천 3곳과 지도 검색 링크를 보여드려요. 잠시 후 다시 눌러 보세요.' };
    }
    return { badge: '기본 추천 가이드', cls: 'is-guide', note: '실시간 평점·영업시간 연동 준비 중이에요. 지금은 도시별 기본 추천 3곳과 지도 검색 링크를 보여드려요.' };
  }

  function placeCardFallback(item, kind, city) {
    var q = item.query || ((city.name || '') + ' ' + item.name);
    var href = PLACES ? PLACES.searchUrl(q) : ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q));
    var emoji = kind === 'lodging' ? '🏨' : '🍽️';
    return '<article class="place-card is-guide" data-place-card data-place-kind="' + kind + '" data-place-source="guide">' +
      '<div class="place-thumb" aria-hidden="true"><span class="place-thumb-fallback">' + emoji + '</span></div>' +
      '<div class="place-body">' +
        '<div class="place-head">' +
          '<h4 class="place-name">' + esc(item.name) + '</h4>' +
          '<span class="place-tag is-guide">기본 추천</span>' +
        '</div>' +
        '<p class="place-line"><span class="place-area">📍 ' + esc(item.area) + '</span><span class="place-price">' + esc(item.price) + '</span></p>' +
        '<p class="place-tip">' + esc(item.tip) + '</p>' +
        '<a class="place-map" href="' + esc(href) + '" target="_blank" rel="noopener" aria-label="' + esc(item.name) + ' 구글지도에서 보기">구글지도 보기</a>' +
      '</div>' +
    '</article>';
  }

  function placeCardLive(p, kind) {
    var name = (p && p.name) ? String(p.name) : '이름 없는 장소';
    var rating = PLACES ? PLACES.ratingText(p) : '';
    var open = PLACES ? PLACES.openStatus(p) : { cls: 'is-unknown', text: '영업시간 확인 필요' };
    var price = PLACES ? PLACES.priceLabel(p && p.price) : '';
    var address = (p && (p.address || p.fullAddress)) ? String(p.address || p.fullAddress) : '주소 정보 없음';
    var href = PLACES ? PLACES.mapsLink(p) : '#';
    var photoSrc = PLACES ? PLACES.photoUrl(PLACES_BASE, p && p.photo, 400) : '';
    var emoji = kind === 'lodging' ? '🏨' : '🍽️';
    var type = (p && p.type) ? String(p.type) : '';
    var thumb = '<div class="place-thumb" aria-hidden="true"><span class="place-thumb-fallback">' + emoji + '</span>' +
      (photoSrc ? '<img class="place-photo" src="' + esc(photoSrc) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : '') + '</div>';
    return '<article class="place-card is-live" data-place-card data-place-kind="' + kind + '" data-place-source="google"' + ((p && p.id) ? ' data-place-id="' + esc(p.id) + '"' : '') + '>' +
      thumb +
      '<div class="place-body">' +
        '<div class="place-head">' +
          '<h4 class="place-name">' + esc(name) + '</h4>' +
          '<span class="place-open ' + open.cls + '">' + esc(open.text) + '</span>' +
        '</div>' +
        '<p class="place-line place-rating-line">' +
          (rating ? '<span class="place-rating">' + esc(rating) + '</span>' : '<span class="place-rating is-empty">평점 정보 없음</span>') +
          (price ? '<span class="place-price">' + esc(price) + '</span>' : '') +
        '</p>' +
        (type ? '<p class="place-type">' + esc(type) + '</p>' : '') +
        '<p class="place-address">' + esc(address) + '</p>' +
        '<a class="place-map" href="' + esc(href) + '" target="_blank" rel="noopener" aria-label="' + esc(name) + ' 구글지도에서 보기">구글지도 보기</a>' +
      '</div>' +
    '</article>';
  }

  function placesCardsFor(kind, model, city) {
    var guideList = kind === 'lodging' ? model.guide.lodging : model.guide.food;
    var liveList = model.live ? (model.live[kind] || []) : [];
    var out = [];
    var i;
    if (liveList.length) {
      for (i = 0; i < liveList.length && out.length < 3; i++) {
        out.push(placeCardLive(liveList[i], kind));
      }
      /* 실시간 결과가 3곳보다 적으면 기본 추천으로 채운다 */
      for (i = 0; out.length < 3 && i < guideList.length; i++) {
        out.push(placeCardFallback(guideList[i], kind, city));
      }
      return out.join('');
    }
    for (i = 0; i < 3 && i < guideList.length; i++) {
      out.push(placeCardFallback(guideList[i], kind, city));
    }
    return out.join('');
  }

  function placesHtml(city) {
    var key = placesKey(city);
    var guide = placesGuide(city);
    var rt = placesRuntime[key] || null;
    var live = placesLive[key] || null;
    var model = { key: key, guide: guide, live: live, status: rt ? rt.status : 'idle', error: rt ? rt.error : '' };
    var st = placesStatusInfo(model);
    var hasLive = !!(live && ((live.lodging && live.lodging.length) || (live.food && live.food.length)));
    var tab = placesTab === 'food' ? 'food' : 'lodging';
    var loading = (model.status === 'loading');
    var btnLabel = loading ? '불러오는 중...' : '숙소/맛집 불러오기';
    var attr = hasLive
      ? '<p class="places-attribution" data-places-attribution>정보 제공: Google · 평점·영업시간·사진은 Google Places 기준이며 현장 사정에 따라 달라질 수 있어요.</p>'
      : '<p class="places-attribution is-guide" data-places-attribution>기본 추천 가이드(HARU TRIP 편집) · 실시간 정보 출처: Google</p>';
    return '<section class="places-block no-print" id="places-block" aria-labelledby="places-title" data-places-mode="' + (hasLive ? 'live' : 'fallback') + '" data-places-status="' + esc(model.status) + '">' +
      '<div class="block-head">' +
        '<h3 id="places-title">📍 현지 추천 숙소 · 맛집 실시간 정보</h3>' +
        '<p>' + esc(city.name) + '에서 많이 찾는 숙소 3곳과 맛집 3곳</p>' +
      '</div>' +
      '<div class="places-card">' +
        '<div class="places-top">' +
          '<div class="places-tabs" role="tablist" aria-label="숙소·맛집 탭">' +
            '<button type="button" role="tab" class="places-tab" id="places-tab-lodging" aria-controls="places-panel-lodging" aria-selected="' + (tab === 'lodging' ? 'true' : 'false') + '" data-places-tab="lodging">🏨 숙소 <small>3곳</small></button>' +
            '<button type="button" role="tab" class="places-tab" id="places-tab-food" aria-controls="places-panel-food" aria-selected="' + (tab === 'food' ? 'true' : 'false') + '" data-places-tab="food">🍽️ 맛집 <small>3곳</small></button>' +
          '</div>' +
          '<div class="places-actions">' +
            '<span class="places-status ' + st.cls + '" id="places-status" role="status" aria-live="polite">' + esc(st.badge) + '</span>' +
            '<button type="button" class="btn btn-soft places-refresh" id="places-load-btn"' + (loading ? ' disabled' : '') + '>' + esc(btnLabel) + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="places-panel" id="places-panel-lodging" role="tabpanel" aria-labelledby="places-tab-lodging" data-places-panel="lodging"' + (tab === 'lodging' ? '' : ' hidden') + '>' +
          '<div class="places-grid">' + placesCardsFor('lodging', model, city) + '</div>' +
        '</div>' +
        '<div class="places-panel" id="places-panel-food" role="tabpanel" aria-labelledby="places-tab-food" data-places-panel="food"' + (tab === 'food' ? '' : ' hidden') + '>' +
          '<div class="places-grid">' + placesCardsFor('food', model, city) + '</div>' +
        '</div>' +
        '<p class="places-note" id="places-note">' + esc(st.note) + '</p>' +
        attr +
      '</div>' +
    '</section>';
  }

  function paintPlaces() {
    if (!state) { return; }
    var city = stateCity();
    var el = $('places-block');
    if (!el || !city || !el.parentNode) { return; }
    var holder = document.createElement('div');
    holder.innerHTML = placesHtml(city);
    var next = holder.firstElementChild;
    if (next) { el.parentNode.replaceChild(next, el); }
  }

  function setPlacesTab(kind) {
    placesTab = (kind === 'food') ? 'food' : 'lodging';
    var block = $('places-block');
    if (!block) { return; }
    Array.prototype.forEach.call(block.querySelectorAll('[data-places-tab]'), function (b) {
      b.setAttribute('aria-selected', String(b.getAttribute('data-places-tab') === placesTab));
    });
    Array.prototype.forEach.call(block.querySelectorAll('[data-places-panel]'), function (p) {
      p.hidden = (p.getAttribute('data-places-panel') !== placesTab);
    });
  }

  function dayRouteUrl(city, day) {
    var stops = (day.items || []).map(function (it) { return mapQuery(city, it); }).filter(Boolean);
    if (!stops.length) { return 'https://www.google.com/maps'; }
    if (stops.length === 1) { return itemMapUrl(city, day.items[0]); }
    var origin = stops[0];
    var destination = stops[stops.length - 1];
    var waypoints = stops.slice(1, -1).slice(0, 8);
    var url = 'https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(origin) + '&destination=' + encodeURIComponent(destination);
    if (waypoints.length) {
      url += '&waypoints=' + waypoints.map(encodeURIComponent).join('%7C');
    }
    url += '&travelmode=transit';
    return url;
  }

  /* ---------- result render ---------- */

  function itemHtml(it, d, i, count, city) {
    var slotLabel = DATA.SLOT_LABELS[it.slot] || it.slot;
    var typeLabel = DATA.TYPE_LABELS[it.type] || '기타';
    var cost = Number(it.cost) || 0;
    var costHtml = cost > 0 ? fmt(cost) + '원<small>1인</small>' : '무료';
    var memo = memoStore[it.name] || '';
    var mapUrl = itemMapUrl(city, it);
    return '<li class="plan-item reveal" style="--i:' + (d * 4 + i) + '" draggable="true" data-day="' + d + '" data-index="' + i + '">' +
      '<span class="plan-dot" aria-hidden="true"></span>' +
      '<button type="button" class="drag-handle no-print" aria-label="드래그해서 순서 바꾸기" title="드래그해서 순서 바꾸기">⠿</button>' +
      '<span class="item-slot" data-slot="' + esc(it.slot) + '">' + esc(slotLabel) + '</span>' +
      '<div class="item-body">' +
        '<div class="item-name">' + esc(it.name) + '</div>' +
        '<div class="item-meta"><span class="item-tag type-' + esc(it.type) + '">' + esc(typeLabel) + '</span>' +
          (it.area ? '<span class="item-tag">' + esc(it.area) + '</span>' : '') +
          '<a class="item-map no-print" href="' + esc(mapUrl) + '" target="_blank" rel="noopener" data-map-link="item" aria-label="' + esc(it.name) + ' 지도에서 보기">🗺️ 지도</a>' +
        '</div>' +
        (it.note ? '<p class="item-note">' + esc(it.note) + '</p>' : '') +
        '<input type="text" class="item-memo no-print" data-memo-name="' + esc(it.name) + '" value="' + esc(memo) + '" maxlength="120" placeholder="예약번호·메모를 적어 두면 자동 저장돼요" aria-label="' + esc(it.name) + ' 메모">' +
      '</div>' +
      '<div class="item-cost' + (cost > 0 ? '' : ' is-free') + '">' + costHtml + '</div>' +
      '<div class="item-controls no-print">' +
        '<button type="button" class="icon-btn" data-action="up" aria-label="위로 이동"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
        '<button type="button" class="icon-btn" data-action="down" aria-label="아래로 이동"' + (i === count - 1 ? ' disabled' : '') + '>↓</button>' +
        '<button type="button" class="icon-btn danger" data-action="delete" aria-label="이 항목 삭제">✕</button>' +
      '</div>' +
    '</li>';
  }

  function addFormHtml(d) {
    var slotOpts = DATA.SLOTS.map(function (s) {
      return '<option value="' + s + '">' + DATA.SLOT_LABELS[s] + '</option>';
    }).join('');
    var typeOpts = Object.keys(DATA.TYPE_LABELS).map(function (t) {
      return '<option value="' + t + '">' + DATA.TYPE_LABELS[t] + '</option>';
    }).join('');
    return '<details class="add-item no-print">' +
      '<summary>이 일차에 항목 직접 추가</summary>' +
      '<form class="add-form" data-add-form="' + d + '">' +
        '<select name="slot" aria-label="시간대">' + slotOpts + '</select>' +
        '<select name="type" aria-label="분류">' + typeOpts + '</select>' +
        '<input type="text" name="name" placeholder="일정 이름 (예: 마사지 체험)" required maxlength="60" aria-label="일정 이름">' +
        '<input type="number" name="cost" min="0" step="1000" placeholder="1인 경비(원)" aria-label="1인 경비">' +
        '<input type="text" name="area" placeholder="지역" maxlength="30" aria-label="지역">' +
        '<input type="text" name="note" class="add-note" placeholder="메모 (선택, 예: 예약 필요)" maxlength="120" aria-label="메모">' +
        '<button type="submit" class="btn btn-primary add-submit">일정 추가</button>' +
      '</form>' +
    '</details>';
  }

  function dayHtml(day, d, city) {
    var items = day.items || [];
    var list = items.length ? items.map(function (it, i) { return itemHtml(it, d, i, items.length, city); }).join('') : '';
    var routeUrl = dayRouteUrl(city, day);
    var dayDate = state.startDate ? CORE.dayDateLabel(state.startDate, d) : '';
    var dateHtml = dayDate ? '<span class="day-date" data-day-date="' + d + '">' + esc(dayDate) + '</span>' : '';
    return '<article class="day-card reveal" style="--i:' + (d + 1) + '" data-day-card="' + d + '">' +
      '<div class="day-head">' +
        '<span class="day-badge">DAY ' + (d + 1) + '</span>' +
        dateHtml +
        '<div class="day-head-text">' +
          '<h4 class="day-title">' + esc(day.title) + '</h4>' +
          (day.area ? '<span class="day-area">' + esc(day.area) + '</span>' : '') +
        '</div>' +
        '<a class="day-route no-print" href="' + esc(routeUrl) + '" target="_blank" rel="noopener" data-route-link="day">🗺️ 일차 동선 지도</a>' +
      '</div>' +
      '<ul class="plan-items" data-day-list="' + d + '">' + list + '</ul>' +
      (items.length ? '' : '<p class="empty-day">아직 일정이 없어요. 아래에서 항목을 추가해 보세요.</p>') +
      addFormHtml(d) +
    '</article>';
  }

  function budgetHtml(b) {
    var maxAmount = 0;
    b.categories.forEach(function (c) { if (c.amount > maxAmount) { maxAmount = c.amount; } });
    var ratio = Math.max(0, Math.min(1, b.ratio));
    var over = b.remaining < 0;
    var statusText = over
      ? '예산보다 ' + fmt(-b.remaining) + '원 초과했어요. 항목을 조정해 보세요.'
      : '예산보다 ' + fmt(b.remaining) + '원 여유가 있어요.';
    var delta = b.budget > 0 ? Math.round((b.perPerson - b.budget) / b.budget * 100) : 0;
    var cats = b.categories.map(function (c) {
      var w = maxAmount > 0 ? Math.round(c.amount / maxAmount * 100) : 0;
      var sub = c.key === 'lodging'
        ? (b.rooms + '실 · 1인 ' + fmt(c.perPerson) + '원')
        : ('1인 ' + fmt(c.perPerson) + '원');
      return '<li class="budget-cat">' +
        '<span class="budget-cat-icon" aria-hidden="true">' + c.icon + '</span>' +
        '<span class="budget-cat-name">' + esc(c.label) + '</span>' +
        '<span class="budget-cat-bar"><i style="width:0" data-bar="' + w + '"></i></span>' +
        '<span class="budget-cat-amount">' + fmt(c.amount) + '원<small>' + sub + '</small></span>' +
      '</li>';
    }).join('');
    var peopleShort = b.children > 0 ? ('성인 ' + b.adults + ' + 아이 ' + b.children) : ('성인 ' + b.adults + '명');
    return '<section class="budget-block" aria-labelledby="budget-title">' +
      '<div class="block-head"><h3 id="budget-title">예상 경비</h3><p>항공·숙소·식비·교통·입장권 자동 합산</p></div>' +
      '<div class="budget-card" id="budget-card">' +
        '<div class="budget-top">' +
          '<div>' +
            '<p class="budget-main-label">1인 예상 경비</p>' +
            '<p class="budget-main-value" id="budget-per-person" data-countup="' + b.perPerson + '">' + fmt(b.perPerson) + '원</p>' +
            '<p class="budget-main-sub" id="budget-breakdown">' + b.travelers + '인 합계 ' + fmt(b.total) + '원 · ' + b.nights + '박 · 숙소 ' + b.rooms + '실 (' + peopleShort + ')</p>' +
            '<p class="budget-split" id="budget-split">성인 ' + b.adults + '명이 N빵하면 1인당 <b>' + fmt(b.splitAdults) + '원</b></p>' +
          '</div>' +
          '<div class="budget-compare">' +
            '<div class="budget-compare-row"><span>내 예산 (1인)</span><strong>' + fmt(b.budget) + '원</strong></div>' +
            '<div class="budget-bar" role="img" aria-label="예산 대비 ' + Math.round(b.ratio * 100) + '퍼센트 사용"><div class="budget-bar-fill' + (over ? ' is-over' : '') + '" data-budget-bar="' + Math.round(ratio * 100) + '" style="width:0%"></div></div>' +
            '<p class="budget-status ' + (over ? 'is-over' : 'is-good') + '" id="budget-status">' + esc(statusText) + (b.budget > 0 ? ' (예산 대비 ' + (delta >= 0 ? '+' : '') + delta + '%)' : '') + '</p>' +
          '</div>' +
        '</div>' +
        '<ul class="budget-cats">' + cats + '</ul>' +
        '<p class="budget-foot">항공·식비·교통·입장권·쇼핑·기타는 ' + b.travelers + '인 기준, 숙소는 ' + DATA.PARTY[state.who].label + ' 기준 1실 정원 ' + b.roomCapacity + '명으로 ' + b.rooms + '실 · ' + b.nights + '박 계산입니다. 입장권·액티비티는 일정 항목 비용 기준이고 실제 요금은 시즌·환율에 따라 달라질 수 있어요.</p>' +
      '</div>' +
    '</section>';
  }

  function toolboxHtml(city) {
    var info = city.info || {};
    var items = [
      { icon: '🕒', label: '시차', value: info.timezone || '현지 시차 확인' },
      { icon: '💱', label: '통화·환율', value: (info.currency || '현지 통화') + (city.currencyNote ? ' · ' + city.currencyNote : '') },
      { icon: '🔌', label: '전압·플러그', value: info.plug || '현지 규격 확인' },
      { icon: '🚇', label: '교통·앱', value: info.apps || '현지 교통 앱·구글맵' }
    ];
    return '<section class="trip-toolbox" aria-label="여행 도구 박스">' +
      '<div class="toolbox-head"><span class="toolbox-badge">TRAVEL TOOLBOX</span><span class="toolbox-city">' + esc(city.name) + ' 필수 정보</span></div>' +
      '<div class="toolbox-grid">' +
      items.map(function (it) {
        return '<div class="toolbox-item reveal">' +
          '<span class="toolbox-icon" aria-hidden="true">' + it.icon + '</span>' +
          '<div class="toolbox-text"><small>' + esc(it.label) + '</small><b>' + esc(it.value) + '</b></div>' +
        '</div>';
      }).join('') +
      '</div>' +
    '</section>';
  }

  function checklistHtml() {
    var items = checklist.map(function (c, i) {
      return '<li class="check-item">' +
        '<label class="check-label">' +
          '<input type="checkbox" data-check="' + i + '"' + (c.checked ? ' checked' : '') + '>' +
          '<span class="check-box" aria-hidden="true">✓</span>' +
          '<span class="check-text">' + esc(c.label) + '</span>' +
        '</label>' +
      '</li>';
    }).join('');
    return '<section class="checklist-block" aria-labelledby="checklist-title">' +
      '<div class="block-head"><h3 id="checklist-title">짐 싸기 체크리스트</h3><p>' + checklist.length + '개 항목 · 체크 상태 자동 저장</p></div>' +
      '<div class="checklist-card" id="checklist-card">' +
        '<div class="checklist-top">' +
          '<div class="checklist-progress-text" id="checklist-progress">준비 완료 <span>0</span> / ' + checklist.length + '</div>' +
          '<button type="button" class="btn btn-ghost no-print" id="reset-checklist" style="padding:8px 12px;font-size:.82rem;border-radius:10px">체크 초기화</button>' +
        '</div>' +
        '<div class="checklist-bar"><i id="checklist-bar-fill"></i></div>' +
        '<ul class="checklist-grid">' + items + '</ul>' +
      '</div>' +
    '</section>';
  }

  function renderResult() {
    var city = stateCity();
    var b = CORE.calcBudget(state);
    loadChecklist();
    loadMemoStore();
    var over = b.remaining < 0;
    var partyLabel = DATA.PARTY[state.who].label;
    var summary = '<section class="trip-summary boarding-ticket" aria-label="여행 요약">' +
      '<span class="ticket-notch notch-left" aria-hidden="true"></span>' +
      '<span class="ticket-notch notch-right" aria-hidden="true"></span>' +
      '<div class="trip-summary-top">' +
        '<div>' +
          '<p class="trip-summary-eyebrow">BOARDING PASS · HARU TRIP · 2026년 12월 요금 기준</p>' +
          '<h2><span class="flag" aria-hidden="true">' + esc(city.code) + '</span>' + esc(city.name) + ' ' + state.days + '일 일정</h2>' +
          '<ul class="trip-meta">' +
            (state.startDate ? '<li class="trip-date" data-trip-date="true">📅 ' + esc(CORE.rangeSummary(state.startDate, state.days)) + '</li>' : '') +
            '<li>' + esc(partyLabel) + ' · ' + peopleText(b.adults, b.children) + ' (총 ' + b.travelers + '명)</li>' +
            '<li>' + DATA.STYLES[state.style].emoji + ' ' + esc(DATA.STYLES[state.style].label) + ' 중심</li>' +
            '<li>💰 1인 예산 ' + fmt(state.budget) + '원</li>' +
            '<li>' + (b.nights > 0 ? b.nights + '박 ' + state.days + '일' : '당일치기') + '</li>' +
          '</ul>' +
        '</div>' +
        '<div class="pass-stamp" aria-hidden="true"><span>HARU</span><small>TRIP</small></div>' +
      '</div>' +
      '<div class="trip-stats">' +
        '<div class="trip-stat"><span>1인 예상 경비</span><b id="summary-per-person" data-countup="' + b.perPerson + '">' + fmt(b.perPerson) + '원</b></div>' +
        '<div class="trip-stat ' + (over ? 'is-over' : 'is-good') + '"><span>예산 대비</span><b id="summary-delta">' + (over ? fmt(-b.remaining) + '원 초과' : fmt(b.remaining) + '원 여유') + '</b></div>' +
        '<div class="trip-stat"><span>' + b.travelers + '인 합계</span><b id="summary-total" data-countup="' + b.total + '">' + fmt(b.total) + '원</b></div>' +
      '</div>' +
      '<div class="pass-barcode" aria-hidden="true"></div>' +
    '</section>' + toolboxHtml(city);

    var itin = '<section class="itinerary-block" aria-labelledby="itinerary-title">' +
      '<div class="block-head"><h3 id="itinerary-title">일자별 일정</h3><p>드래그 또는 ↑ ↓ 순서 변경 · ✕ 삭제 · 🗺️ 지도에서 장소 확인</p></div>' +
      '<div class="day-list" id="day-list">' + state.itinerary.map(function (day, d) { return dayHtml(day, d, city); }).join('') + '</div>' +
    '</section>';

    $('result-root').innerHTML = summary + itin + placesHtml(city) + budgetHtml(b) + checklistHtml();
    updateChecklistProgress();
    $('result').hidden = false;
    animateResult($('result-root'));
    /* 실시간 숙소·맛집: 아직 시도하지 않은 도시면 백그라운드로 Worker 설정 확인 후 조회 */
    var pk = placesKey(city);
    if (PLACES_BASE && !placesRuntime[pk] && !placesLive[pk]) {
      window.setTimeout(function () {
        if (state && placesKey(stateCity()) === pk) { loadPlaces(city, { force: false }); }
      }, 0);
    }
  }

  function animateResult(root) {
    root.classList.remove('is-animated');
    /* stagger reveal */
    var reveals = root.querySelectorAll('.reveal');
    Array.prototype.forEach.call(reveals, function (el) { el.classList.remove('in'); });
    window.requestAnimationFrame(function () {
      root.classList.add('is-animated');
      Array.prototype.forEach.call(reveals, function (el, idx) {
        var delay = Math.min(idx * 35, 420);
        el.style.animationDelay = delay + 'ms';
      });
    });
    /* gauge bars */
    window.setTimeout(function () {
      Array.prototype.forEach.call(root.querySelectorAll('[data-bar]'), function (el) {
        el.style.width = el.getAttribute('data-bar') + '%';
      });
      Array.prototype.forEach.call(root.querySelectorAll('[data-budget-bar]'), function (el) {
        el.style.width = el.getAttribute('data-budget-bar') + '%';
      });
    }, 120);
    if (animateNext) {
      animateNext = false;
      Array.prototype.forEach.call(root.querySelectorAll('[data-countup]'), function (el) {
        countUp(el, Number(el.getAttribute('data-countup')) || 0);
      });
    }
  }

  function countUp(el, target) {
    var start = null;
    var dur = 650;
    function step(ts) {
      if (!start) { start = ts; }
      var p = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(target * eased)) + '원';
      if (p < 1) { window.requestAnimationFrame(step); }
      else { el.textContent = fmt(target) + '원'; }
    }
    window.requestAnimationFrame(step);
  }

  function updateUrl(includePlan) {
    if (!state) { return ''; }
    var q = CORE.buildQuery(state, !!includePlan);
    try {
      window.history.replaceState(null, '', window.location.pathname + '?' + q);
    } catch (e) { /* noop */ }
    return window.location.origin + window.location.pathname + '?' + q;
  }

  function afterEdit(message) {
    state.edited = true;
    if (typeof message === 'string') { toast(message); }
    updateUrl(true);
    renderResult();
  }

  /* ---------- clipboard & kakao summary ---------- */

  function copyText(text, okMessage, failMessage) {
    function done() { toast(okMessage); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); }
      catch (e) { toast(failMessage || '주소창의 링크를 복사해 주세요'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else { fallback(); }
  }

  function buildKakaoText() {
    if (!state) { return ''; }
    var city = stateCity();
    var b = CORE.calcBudget(state);
    var lines = [];
    lines.push('✈️ HARU TRIP | ' + city.name + ' ' + state.days + '일 (' + peopleText(b.adults, b.children) + ' 총 ' + b.travelers + '명)');
    if (state.startDate) { lines.push('📅 ' + CORE.rangeSummary(state.startDate, state.days)); }
    lines.push(DATA.STYLES[state.style].emoji + ' ' + DATA.STYLES[state.style].label + ' 중심 · 1인 예산 ' + fmt(state.budget) + '원');
    lines.push('');
    state.itinerary.forEach(function (day, i) {
      var names = (day.items || []).map(function (it) { return it.name; }).join(' → ');
      var dayHead = 'DAY ' + (i + 1);
      if (state.startDate) { dayHead += ' · ' + CORE.dayDateLabel(state.startDate, i); }
      lines.push(dayHead + ' · ' + day.title);
      lines.push('  ' + names);
    });
    lines.push('');
    lines.push('💰 총 경비 ' + fmt(b.total) + '원 · 1인 예상 ' + fmt(b.perPerson) + '원');
    lines.push('🤝 성인 ' + b.adults + '명이 N빵하면 1인당 ' + fmt(b.splitAdults) + '원');
    lines.push('🔗 ' + window.location.origin + window.location.pathname + '?' + CORE.buildQuery(state, !!state.edited));
    return lines.join('\n');
  }

  /* ---------- itinerary editing ---------- */

  function moveItemByStep(d, i, step) {
    var arr = state.itinerary[d].items;
    var j = i + step;
    if (j < 0 || j >= arr.length) { return; }
    var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    afterEdit('순서를 바꿨어요');
  }

  function deleteItem(d, i) {
    var arr = state.itinerary[d].items;
    if (i < 0 || i >= arr.length) { return; }
    arr.splice(i, 1);
    afterEdit('일정에서 삭제했어요');
  }

  function moveItem(sd, si, td, ti) {
    if (sd == null || td == null) { return; }
    if (sd === td && si === ti) { return; }
    var src = state.itinerary[sd] && state.itinerary[sd].items;
    if (!src || si < 0 || si >= src.length) { return; }
    var item = src.splice(si, 1)[0];
    if (sd === td && si < ti) { ti = ti - 1; }
    var dst = state.itinerary[td].items;
    ti = Math.max(0, Math.min(ti, dst.length));
    dst.splice(ti, 0, item);
    afterEdit('순서를 바꿨어요');
  }

  function handleAction(btn) {
    var li = btn.closest('.plan-item');
    if (!li) { return; }
    var d = Number(li.getAttribute('data-day'));
    var i = Number(li.getAttribute('data-index'));
    var action = btn.getAttribute('data-action');
    if (action === 'up') { moveItemByStep(d, i, -1); }
    else if (action === 'down') { moveItemByStep(d, i, 1); }
    else if (action === 'delete') { deleteItem(d, i); }
  }

  function handleAddForm(formEl) {
    var d = Number(formEl.getAttribute('data-add-form'));
    var name = (formEl.elements.name.value || '').trim();
    if (!name) {
      toast('일정 이름을 입력해 주세요');
      formEl.elements.name.focus();
      return;
    }
    var cost = Math.max(0, Math.round(Number(formEl.elements.cost.value) || 0));
    var item = {
      slot: formEl.elements.slot.value || 'morning',
      name: name.slice(0, 60),
      type: formEl.elements.type.value || 'other',
      cost: cost,
      area: (formEl.elements.area.value || '').trim().slice(0, 30),
      note: (formEl.elements.note.value || '').trim().slice(0, 120)
    };
    state.itinerary[d].items.push(item);
    afterEdit('일정에 추가했어요');
    var card = document.querySelector('[data-day-card="' + d + '"]');
    if (card) { card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }

  /* ---------- events ---------- */

  function bindPlannerEvents() {
    $('region-tabs').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-region]');
      if (btn) { setRegion(btn.getAttribute('data-region')); }
    });
    $('dest-grid').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-dest]');
      if (btn) { selectDest(btn.getAttribute('data-dest')); }
    });
    $('custom-city-input').addEventListener('input', function (e) {
      form.customName = e.target.value.slice(0, 30);
      form.dest = 'custom';
      $('dest-grid').hidden = true;
      $('custom-panel').hidden = false;
      if (!budgetTouched) {
        var cr = DATA.CUSTOM_REGIONS[form.customRegion] || DATA.CUSTOM_REGIONS.near;
        form.budget = cr.defaultBudget;
        $('budget-input').value = form.budget;
        renderBudgetPresets();
      }
      $('who-note').textContent = DATA.PARTY[form.who].label + ' · ' + (form.customName.trim() || '직접 입력 도시') + ' 기준으로 일정과 경비를 계산해요';
      updateHero();
    });
    $('custom-region').addEventListener('change', function (e) {
      form.customRegion = e.target.value;
      form.dest = 'custom';
      if (!budgetTouched) {
        var cr = DATA.CUSTOM_REGIONS[form.customRegion] || DATA.CUSTOM_REGIONS.near;
        form.budget = cr.defaultBudget;
        $('budget-input').value = form.budget;
      }
      syncCustomPanel();
      renderBudgetPresets();
      updateHero();
    });
    $('days-group').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-days]');
      if (!btn) { return; }
      form.days = clamp(Number(btn.getAttribute('data-days')), 1, CORE.MAX_DAYS);
      if (CORE.isValidDateStr(form.startDate)) {
        form.endDate = CORE.addDays(form.startDate, form.days - 1);
      }
      syncFormUI();
    });
    $('nights-group').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-nights]');
      if (btn) { applyNightsQuick(Number(btn.getAttribute('data-nights'))); }
    });
    $('calendar').addEventListener('click', function (e) {
      var nav = e.target.closest('[data-cal-nav]');
      if (nav) { shiftCalendarMonth(Number(nav.getAttribute('data-cal-nav'))); return; }
      var dayBtn = e.target.closest('.cal-day');
      if (dayBtn && !dayBtn.disabled) { handleCalendarDateClick(dayBtn.getAttribute('data-date')); }
    });
    $('who-group').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-who]');
      if (!btn) { return; }
      var nextWho = btn.getAttribute('data-who');
      if (form.who !== nextWho) {
        form.who = nextWho;
        var def = CORE.defaultCounts(nextWho);
        form.adults = def.adults;
        form.children = def.children;
      }
      syncFormUI();
    });
    $('style-group').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-style]');
      if (btn) { form.style = btn.getAttribute('data-style'); syncFormUI(); }
    });
    $('people-steps').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-people-step]');
      if (!btn) { return; }
      var group = btn.getAttribute('data-people-step');
      var step = Number(btn.getAttribute('data-step'));
      if (group === 'adults') { setAdults(form.adults + step); }
      else { setChildren(form.children + step); }
    });
    $('people-presets').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-people-total]');
      if (btn) { setTotalPeople(Number(btn.getAttribute('data-people-total'))); }
    });
    $('adults-input').addEventListener('input', function (e) {
      if (e.target.value === '') { return; }
      setAdults(Number(e.target.value));
    });
    $('children-input').addEventListener('input', function (e) {
      if (e.target.value === '') { return; }
      setChildren(Number(e.target.value));
    });
    $('adults-input').addEventListener('change', function (e) { setAdults(e.target.value === '' ? form.adults : Number(e.target.value)); });
    $('children-input').addEventListener('change', function (e) { setChildren(e.target.value === '' ? form.children : Number(e.target.value)); });
    $('budget-presets').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-budget]');
      if (!btn) { return; }
      form.budget = Number(btn.getAttribute('data-budget'));
      budgetTouched = true;
      $('budget-input').value = form.budget;
    });
    $('budget-input').addEventListener('input', function (e) {
      var v = Number(e.target.value);
      form.budget = isFinite(v) && v >= 0 ? Math.round(v) : 0;
      budgetTouched = true;
    });
    $('planner-form').addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.dest === 'custom' && !String(form.customName || '').trim()) {
        toast('직접 입력할 도시 이름을 먼저 입력해 주세요');
        $('custom-city-input').focus();
        return;
      }
      var input = $('budget-input');
      var v = Number(input.value);
      var fallback = formCity() ? formCity().defaultBudget : 1000000;
      form.budget = isFinite(v) && v >= 0 ? Math.round(v) : fallback;
      /* 입력칸에 직접 적은 인원수도 제출 시 반영 */
      if ($('adults-input').value !== '') { form.adults = clamp($('adults-input').value, 1, MAX_PEOPLE); }
      if ($('children-input').value !== '') { form.children = clamp($('children-input').value, 0, MAX_PEOPLE - form.adults); }
      budgetTouched = true;
      startBoarding();
    });
  }

  function startBoarding() {
    var loader = $('boarding-loader');
    var btn = $('generate-btn');
    loader.hidden = false;
    btn.disabled = true;
    document.body.classList.add('is-boarding');
    window.setTimeout(function () {
      state = CORE.createState({
        dest: form.dest,
        days: form.days,
        who: form.who,
        style: form.style,
        budget: form.budget,
        adults: form.adults,
        children: form.children,
        customName: (form.customName || '').trim(),
        customRegion: form.customRegion,
        startDate: form.startDate || null
      });
      animateNext = true;
      updateUrl(false);
      renderResult();
      loader.hidden = true;
      document.body.classList.remove('is-boarding');
      btn.disabled = false;
      $('result').hidden = false;
      $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
      var city = stateCity();
      toast('✈️ ' + city.name + ' ' + state.days + '일 보딩패스 발권 완료!');
    }, 700);
  }

  function bindResultEvents() {
    var root = $('result-root');

    root.addEventListener('click', function (e) {
      var placesTabBtn = e.target.closest('[data-places-tab]');
      if (placesTabBtn) { setPlacesTab(placesTabBtn.getAttribute('data-places-tab')); return; }
      if (e.target.closest('#places-load-btn')) { handlePlacesLoadClick(); return; }
      var actionBtn = e.target.closest('[data-action]');
      if (actionBtn) { handleAction(actionBtn); return; }
      if (e.target.closest('#reset-checklist')) {
        checklist = checklist.map(function (c) { return { id: c.id, label: c.label, checked: false }; });
        writeChecklistStore({});
        Array.prototype.forEach.call(root.querySelectorAll('input[data-check]'), function (cb) { cb.checked = false; });
        updateChecklistProgress();
        toast('체크리스트를 초기화했어요');
      }
    });

    /* 실시간 카드 사진 로드 실패 시 엠블럼 폴백 표시(깨진 이미지 아이콘 방지) */
    root.addEventListener('error', function (e) {
      var img = e.target;
      if (img && img.tagName === 'IMG' && img.className && img.className.indexOf('place-photo') !== -1) {
        img.style.display = 'none';
        if (img.parentNode) { img.parentNode.classList.add('is-missing'); }
      }
    }, true);

    root.addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-check]');
      if (!cb) { return; }
      var idx = Number(cb.getAttribute('data-check'));
      if (checklist[idx]) { checklist[idx].checked = cb.checked; }
      writeChecklistStore(checkedStore());
      updateChecklistProgress();
    });

    root.addEventListener('input', function (e) {
      var memo = e.target.closest('input[data-memo-name]');
      if (!memo) { return; }
      saveMemo(memo.getAttribute('data-memo-name'), memo.value.slice(0, 120));
    });

    root.addEventListener('submit', function (e) {
      var formEl = e.target.closest('.add-form');
      if (!formEl) { return; }
      e.preventDefault();
      handleAddForm(formEl);
    });

    root.addEventListener('dragstart', function (e) {
      var li = e.target.closest('.plan-item');
      if (!li) { return; }
      dragSource = {
        d: Number(li.getAttribute('data-day')),
        i: Number(li.getAttribute('data-index'))
      };
      li.classList.add('dragging');
      try {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', dragSource.d + ':' + dragSource.i);
      } catch (err) { /* noop */ }
    });

    root.addEventListener('dragend', function (e) {
      var li = e.target.closest('.plan-item');
      if (li) { li.classList.remove('dragging'); }
      Array.prototype.forEach.call(root.querySelectorAll('.drag-over'), function (el) { el.classList.remove('drag-over'); });
    });

    root.addEventListener('dragover', function (e) {
      var li = e.target.closest('.plan-item');
      var ul = e.target.closest('.plan-items');
      if (!li && !ul) { return; }
      e.preventDefault();
      try { e.dataTransfer.dropEffect = 'move'; } catch (err) { /* noop */ }
      Array.prototype.forEach.call(root.querySelectorAll('.drag-over'), function (el) { el.classList.remove('drag-over'); });
      (li || ul).classList.add('drag-over');
    });

    root.addEventListener('dragleave', function (e) {
      var li = e.target.closest('.plan-item, .plan-items');
      if (li) { li.classList.remove('drag-over'); }
    });

    root.addEventListener('drop', function (e) {
      var li = e.target.closest('.plan-item');
      var ul = e.target.closest('.plan-items');
      if (!li && !ul) { return; }
      e.preventDefault();
      if (!dragSource) {
        var raw = '';
        try { raw = e.dataTransfer.getData('text/plain'); } catch (err) { raw = ''; }
        var parts = raw.split(':');
        if (parts.length === 2) {
          dragSource = { d: Number(parts[0]), i: Number(parts[1]) };
        }
      }
      if (!dragSource) { return; }
      var td;
      var ti;
      if (li) {
        td = Number(li.getAttribute('data-day'));
        ti = Number(li.getAttribute('data-index'));
      } else {
        td = Number(ul.getAttribute('data-day-list'));
        ti = state.itinerary[td].items.length;
      }
      var src = dragSource;
      dragSource = null;
      moveItem(src.d, src.i, td, ti);
    });
  }

  function bindGlobalEvents() {
    $('destination-cards').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-pick]');
      if (!btn) { return; }
      var dest = btn.getAttribute('data-pick');
      var city = DATA.CITIES_BY_ID[dest];
      budgetTouched = false;
      activeRegion = city.region;
      renderDestGrid();
      selectDest(dest);
      $('planner').scrollIntoView({ behavior: 'smooth', block: 'start' });
      toast(city.name + ' 선택 완료! 조건을 고르고 보딩패스를 발권해 보세요');
    });

    $('share-btn').addEventListener('click', function () {
      if (!state) { return; }
      var includePlan = !!state.edited;
      var url = updateUrl(includePlan);
      copyText(url, '공유 링크를 복사했어요. 붙여넣기만 하면 같은 일정이 열려요', '주소창의 링크를 복사해 주세요');
    });

    $('kakao-btn').addEventListener('click', function () {
      if (!state) { return; }
      var text = buildKakaoText();
      if (window.HaruTrip) { window.HaruTrip.lastCopiedText = text; }
      copyText(text, '카톡 요약을 복사했어요. 카톡방에 그대로 붙여넣으세요', '요약을 복사하지 못했어요. 다시 눌러 주세요');
    });

    $('print-btn').addEventListener('click', function () {
      if (!state) { return; }
      window.print();
    });

    $('restart-btn').addEventListener('click', function () {
      $('planner').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function init() {
    renderFormControls();
    renderDestinationCards();
    renderCta();
    bindPlannerEvents();
    bindResultEvents();
    bindGlobalEvents();

    var fromUrl = CORE.stateFromQuery(window.location.search);
    if (fromUrl) {
      state = fromUrl;
      form = {
        dest: state.dest,
        days: state.days,
        who: state.who,
        style: state.style,
        budget: state.budget,
        adults: state.adults,
        children: state.children,
        customName: state.customName || '',
        customRegion: state.customRegion || 'near',
        startDate: state.startDate || null,
        endDate: state.startDate ? CORE.addDays(state.startDate, state.days - 1) : null
      };
      calViewFromDate(form.startDate);
      budgetTouched = true;
      activeRegion = state.dest === 'custom' ? 'custom' : ((DATA.CITIES_BY_ID[state.dest] && DATA.CITIES_BY_ID[state.dest].region) || 'all');
      renderDestGrid();
      syncFormUI();
      renderResult();
    } else {
      syncFormUI();
    }

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () { /* noop */ });
      });
    }

    /* QA·디버그용 읽기 전용 접근자 (상태를 바꾸지 않음) */
    window.HaruTrip = {
      getState: function () {
        return state ? JSON.parse(JSON.stringify({
          dest: state.dest, days: state.days, who: state.who, style: state.style,
          budget: state.budget, adults: state.adults, children: state.children,
          customName: state.customName, customRegion: state.customRegion,
          startDate: state.startDate || null,
          itinerary: state.itinerary, edited: state.edited
        })) : null;
      },
      getDateRange: function () {
        if (!state || !state.startDate) { return null; }
        return {
          startDate: state.startDate,
          endDate: CORE.addDays(state.startDate, state.days - 1),
          days: state.days,
          summary: CORE.rangeSummary(state.startDate, state.days)
        };
      },
      calcBudget: function () { return state ? CORE.calcBudget(state) : null; },
      getCity: function () { return state ? stateCity() : null; },
      getKakaoText: function () { return buildKakaoText(); },
      getPlaces: function () {
        if (!state) { return null; }
        var city = stateCity();
        var key = placesKey(city);
        var rt = placesRuntime[key] || null;
        var live = placesLive[key] || null;
        return {
          base: PLACES_BASE,
          key: key,
          tab: placesTab,
          status: rt ? rt.status : 'idle',
          error: rt ? rt.error : '',
          configured: placesHealth,
          remaining: placesHealthInfo ? placesHealthInfo.remaining : null,
          live: live ? { lodging: (live.lodging || []).length, food: (live.food || []).length } : null
        };
      },
      lastCopiedText: '',
      version: CONFIG.version
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

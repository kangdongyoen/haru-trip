/* HARU TRIP UI (2026-12) */
(function () {
  'use strict';

  var DATA = window.TripData;
  var CORE = window.TripCore;
  var CONFIG = window.HARU_TRIP_CONFIG;

  var form = {
    dest: 'tokyo',
    days: 3,
    who: 'couple',
    style: 'food',
    budget: DATA.CITIES_BY_ID.tokyo.defaultBudget
  };
  var budgetTouched = false;
  var state = null;
  var checklist = [];
  var dragSource = null;
  var toastTimer = null;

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

  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  /* ---------- form ---------- */

  function renderFormControls() {
    var destGrid = $('dest-grid');
    destGrid.innerHTML = DATA.CITIES.map(function (c) {
      return '<button type="button" class="dest-option" role="radio" aria-checked="false" data-dest="' + c.id + '" aria-label="' + esc(c.name) + ', ' + esc(c.country) + '">' +
        '<span class="dest-code" aria-hidden="true">' + esc(c.code) + '</span>' +
        '<span class="dest-name">' + esc(c.name) + '</span>' +
        '<span class="dest-country">' + esc(c.country) + '</span>' +
        '</button>';
    }).join('');

    var daysGroup = $('days-group');
    var daysHtml = '';
    for (var d = 1; d <= 7; d++) {
      daysHtml += '<button type="button" class="seg-btn" role="radio" aria-checked="false" data-days="' + d + '">' + d + '일</button>';
    }
    daysGroup.innerHTML = daysHtml;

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
  }

  function renderBudgetPresets() {
    var city = DATA.CITIES_BY_ID[form.dest];
    var base = city.defaultBudget;
    var presets = [
      { label: '알뜰 ' + fmtShort(base * 0.8), value: Math.round(base * 0.8 / 10000) * 10000 },
      { label: '기본 ' + fmtShort(base), value: base },
      { label: '여유 ' + fmtShort(base * 1.3), value: Math.round(base * 1.3 / 10000) * 10000 }
    ];
    $('budget-presets').innerHTML = presets.map(function (p) {
      return '<button type="button" class="preset-btn" data-budget="' + p.value + '">' + esc(p.label) + '</button>';
    }).join('');
  }

  function syncFormUI() {
    Array.prototype.forEach.call(document.querySelectorAll('#dest-grid .dest-option'), function (el) {
      el.setAttribute('aria-checked', String(el.getAttribute('data-dest') === form.dest));
    });
    Array.prototype.forEach.call(document.querySelectorAll('#days-group .seg-btn'), function (el) {
      el.setAttribute('aria-checked', String(Number(el.getAttribute('data-days')) === form.days));
    });
    Array.prototype.forEach.call(document.querySelectorAll('#who-group .seg-btn'), function (el) {
      el.setAttribute('aria-checked', String(el.getAttribute('data-who') === form.who));
    });
    Array.prototype.forEach.call(document.querySelectorAll('#style-group .style-option'), function (el) {
      el.setAttribute('aria-checked', String(el.getAttribute('data-style') === form.style));
    });
    $('budget-input').value = form.budget;
    $('who-note').textContent = DATA.PARTY[form.who].label + ' · ' + DATA.PARTY[form.who].sub + ' 기준으로 숙소와 식비를 계산해요';
    renderBudgetPresets();
  }

  function selectDest(dest) {
    if (!DATA.CITIES_BY_ID[dest]) { return; }
    form.dest = dest;
    var city = DATA.CITIES_BY_ID[dest];
    if (!budgetTouched) { form.budget = city.defaultBudget; }
    syncFormUI();
  }

  /* ---------- destinations & CTA ---------- */

  function renderDestinationCards() {
    $('destination-cards').innerHTML = DATA.CITIES.map(function (c) {
      var grad = 'linear-gradient(135deg,' + c.gradient[0] + ',' + c.gradient[1] + ')';
      return '<article class="dest-card">' +
        '<div class="dest-card-top" style="background:' + grad + '">' +
          '<div><div class="dc-code" aria-hidden="true">' + esc(c.code) + '</div><h3 class="dc-name">' + esc(c.name) + '</h3><div class="dc-sub">' + esc(c.country) + ' · ' + esc(c.bestFor) + ' 추천</div></div>' +
          '<span class="dc-best">인기</span>' +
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
    var flightBtns = [];
    if (L.flightAffiliate) {
      flightBtns.push('<a class="btn btn-primary" href="' + esc(L.flightAffiliate) + '" target="_blank" rel="noopener sponsored">항공권 최저가 보기</a>');
    }
    if (L.hotelAffiliate) {
      flightBtns.push('<a class="btn btn-soft" href="' + esc(L.hotelAffiliate) + '" target="_blank" rel="noopener sponsored">숙소 최저가 보기</a>');
    }
    if (L.tourAffiliate) {
      flightBtns.push('<a class="btn btn-soft" href="' + esc(L.tourAffiliate) + '" target="_blank" rel="noopener sponsored">투어·입장권 보기</a>');
    }
    var flightStatus;
    if (flightBtns.length) {
      flightStatus = flightBtns.join('');
    } else {
      flightStatus = '<button type="button" class="btn btn-soft" disabled aria-disabled="true">제휴 링크 준비 중</button><span class="badge badge-soon">준비 중</span>';
    }

    var guideBtns = [];
    if (L.travelGuide) {
      guideBtns.push('<a class="btn btn-primary" href="' + esc(L.travelGuide) + '" target="_blank" rel="noopener">가이드북 보기</a>');
    } else {
      guideBtns.push('<button type="button" class="btn btn-soft" disabled aria-disabled="true">가이드북 준비 중</button>');
    }
    if (L.archive) {
      guideBtns.push('<a class="btn btn-soft" href="' + esc(L.archive) + '" target="_blank" rel="noopener">무료 AI 프롬프트 아카이브 보기</a>');
    }
    if (L.freeKit) {
      guideBtns.push('<a class="btn btn-soft" href="' + esc(L.freeKit) + '" target="_blank" rel="noopener">무료 AI 맛보기 키트 ($0)</a>');
    }

    $('cta-grid').innerHTML =
      '<article class="cta-card cta-dark" id="flight-card">' +
        '<p class="cta-eyebrow">FLIGHT &amp; STAY</p>' +
        '<h3>항공·숙소 최저가 확인</h3>' +
        '<p>제휴 링크가 연결되면 이 자리에서 항공권과 숙소 최저가를 바로 비교할 수 있어요. 지금은 이용 중인 예약 사이트에서 날짜를 넣어 직접 비교해 보세요.</p>' +
        '<div class="cta-actions">' + flightStatus + '</div>' +
        '<p class="cta-note">' + (flightBtns.length ? '제휴 링크를 통해 예약하면 일정액의 수수료를 받을 수 있어요.' : '가짜 링크 없이, 연결된 제휴 파트너가 생기면 바로 열립니다.') + '</p>' +
      '</article>' +
      '<article class="cta-card" id="guide-card">' +
        '<p class="cta-eyebrow">TRAVEL GUIDEBOOK</p>' +
        '<h3>여행 체크리스트 &amp; 해외여행 AI 프롬프트 가이드북</h3>' +
        '<p>해외여행 준비에 바로 쓰는 AI 프롬프트와 짐 싸기 체크리스트를 담은 가이드북을 준비하고 있어요. 그동안 HARU PRESS 무료 AI 프롬프트 아카이브와 무료 맛보기 키트를 먼저 이용해 보세요.</p>' +
        '<div class="cta-actions">' + guideBtns.join('') + '</div>' +
        '<p class="cta-note">가이드북이 공개되면 이 카드에 《여행 체크리스트 &amp; 해외여행 AI 프롬프트 가이드북》 구매 버튼이 자동으로 연결됩니다.</p>' +
      '</article>';
  }

  /* ---------- checklist storage ---------- */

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

  /* ---------- result render ---------- */

  function itemHtml(it, d, i, count) {
    var slotLabel = DATA.SLOT_LABELS[it.slot] || it.slot;
    var typeLabel = DATA.TYPE_LABELS[it.type] || '기타';
    var cost = Number(it.cost) || 0;
    var costHtml = cost > 0 ? fmt(cost) + '원<small>1인</small>' : '무료';
    return '<li class="plan-item" draggable="true" data-day="' + d + '" data-index="' + i + '">' +
      '<button type="button" class="drag-handle no-print" aria-label="드래그해서 순서 바꾸기" title="드래그해서 순서 바꾸기">⠿</button>' +
      '<span class="item-slot" data-slot="' + esc(it.slot) + '">' + esc(slotLabel) + '</span>' +
      '<div class="item-body">' +
        '<div class="item-name">' + esc(it.name) + '</div>' +
        '<div class="item-meta"><span class="item-tag type-' + esc(it.type) + '">' + esc(typeLabel) + '</span>' +
          (it.area ? '<span class="item-tag">' + esc(it.area) + '</span>' : '') +
        '</div>' +
        (it.note ? '<p class="item-note">' + esc(it.note) + '</p>' : '') +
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

  function dayHtml(day, d) {
    var items = day.items || [];
    var list = items.length ? items.map(function (it, i) { return itemHtml(it, d, i, items.length); }).join('') : '';
    return '<article class="day-card" data-day-card="' + d + '">' +
      '<div class="day-head">' +
        '<span class="day-badge">DAY ' + (d + 1) + '</span>' +
        '<h4 class="day-title">' + esc(day.title) + '</h4>' +
        (day.area ? '<span class="day-area">' + esc(day.area) + '</span>' : '') +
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
      return '<li class="budget-cat">' +
        '<span class="budget-cat-icon" aria-hidden="true">' + c.icon + '</span>' +
        '<span class="budget-cat-name">' + esc(c.label) + '</span>' +
        '<span class="budget-cat-bar"><i style="width:' + w + '%"></i></span>' +
        '<span class="budget-cat-amount">' + fmt(c.amount) + '원<small>1인 ' + fmt(c.perPerson) + '원</small></span>' +
      '</li>';
    }).join('');
    return '<section class="budget-block" aria-labelledby="budget-title">' +
      '<div class="block-head"><h3 id="budget-title">예상 경비</h3><p>항공·숙소·식비·교통·입장권 자동 합산</p></div>' +
      '<div class="budget-card" id="budget-card">' +
        '<div class="budget-top">' +
          '<div>' +
            '<p class="budget-main-label">1인 예상 경비</p>' +
            '<p class="budget-main-value" id="budget-per-person">' + fmt(b.perPerson) + '원</p>' +
            '<p class="budget-main-sub">' + b.travelers + '인 합계 ' + fmt(b.total) + '원 · ' + b.nights + '박 기준</p>' +
          '</div>' +
          '<div class="budget-compare">' +
            '<div class="budget-compare-row"><span>내 예산 (1인)</span><strong>' + fmt(b.budget) + '원</strong></div>' +
            '<div class="budget-bar" role="img" aria-label="예산 대비 ' + Math.round(b.ratio * 100) + '퍼센트 사용"><div class="budget-bar-fill' + (over ? ' is-over' : '') + '" style="width:' + Math.round(ratio * 100) + '%"></div></div>' +
            '<p class="budget-status ' + (over ? 'is-over' : 'is-good') + '" id="budget-status">' + esc(statusText) + (b.budget > 0 ? ' (예산 대비 ' + (delta >= 0 ? '+' : '') + delta + '%)' : '') + '</p>' +
          '</div>' +
        '</div>' +
        '<ul class="budget-cats">' + cats + '</ul>' +
        '<p class="budget-foot">항공·숙소는 ' + b.travelers + '인 기준, 숙소는 ' + b.nights + '박, 식비·교통·쇼핑·기타는 1일 기본 경비가 포함됩니다. 입장권·액티비티는 일정 항목 비용 기준이에요. 실제 요금은 시즌·환율에 따라 달라질 수 있어요.</p>' +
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
    var city = CORE.getCity(state.dest);
    var b = CORE.calcBudget(state);
    loadChecklist();
    var over = b.remaining < 0;
    var summary = '<section class="trip-summary" aria-label="여행 요약">' +
      '<p class="trip-summary-eyebrow">MY TRIP PLAN · 2026년 12월 요금 기준</p>' +
      '<h2><span class="flag" aria-hidden="true">' + esc(city.code) + '</span>' + esc(city.name) + ' ' + state.days + '일 일정</h2>' +
      '<ul class="trip-meta">' +
        '<li>' + esc(DATA.PARTY[state.who].label) + ' · ' + esc(DATA.PARTY[state.who].sub) + '</li>' +
        '<li>' + DATA.STYLES[state.style].emoji + ' ' + esc(DATA.STYLES[state.style].label) + ' 중심</li>' +
        '<li>💰 1인 예산 ' + fmt(state.budget) + '원</li>' +
        '<li>' + (b.nights > 0 ? b.nights + '박 ' + state.days + '일' : '당일치기') + '</li>' +
      '</ul>' +
      '<div class="trip-stats">' +
        '<div class="trip-stat"><span>1인 예상 경비</span><b id="summary-per-person">' + fmt(b.perPerson) + '원</b></div>' +
        '<div class="trip-stat ' + (over ? 'is-over' : 'is-good') + '"><span>예산 대비</span><b id="summary-delta">' + (over ? fmt(-b.remaining) + '원 초과' : fmt(b.remaining) + '원 여유') + '</b></div>' +
        '<div class="trip-stat"><span>' + b.travelers + '인 합계</span><b>' + fmt(b.total) + '원</b></div>' +
      '</div>' +
    '</section>';

    var itin = '<section class="itinerary-block" aria-labelledby="itinerary-title">' +
      '<div class="block-head"><h3 id="itinerary-title">일자별 일정</h3><p>드래그 또는 ↑ ↓ 순서 변경 · ✕ 삭제 · 각 일차에서 직접 추가</p></div>' +
      '<div class="day-list" id="day-list">' + state.itinerary.map(function (day, d) { return dayHtml(day, d); }).join('') + '</div>' +
    '</section>';

    $('result-root').innerHTML = summary + itin + budgetHtml(b) + checklistHtml();
    updateChecklistProgress();
    $('result').hidden = false;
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
    $('dest-grid').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-dest]');
      if (btn) { selectDest(btn.getAttribute('data-dest')); }
    });
    $('days-group').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-days]');
      if (btn) { form.days = Number(btn.getAttribute('data-days')); syncFormUI(); }
    });
    $('who-group').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-who]');
      if (btn) { form.who = btn.getAttribute('data-who'); syncFormUI(); }
    });
    $('style-group').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-style]');
      if (btn) { form.style = btn.getAttribute('data-style'); syncFormUI(); }
    });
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
      var input = $('budget-input');
      var v = Number(input.value);
      form.budget = isFinite(v) && v >= 0 ? Math.round(v) : DATA.CITIES_BY_ID[form.dest].defaultBudget;
      state = CORE.createState(form);
      budgetTouched = true;
      updateUrl(false);
      renderResult();
      $('result').hidden = false;
      $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
      toast(DATA.CITIES_BY_ID[state.dest].name + ' ' + state.days + '일 일정을 만들었어요');
    });
  }

  function bindResultEvents() {
    var root = $('result-root');

    root.addEventListener('click', function (e) {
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

    root.addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-check]');
      if (!cb) { return; }
      var idx = Number(cb.getAttribute('data-check'));
      if (checklist[idx]) { checklist[idx].checked = cb.checked; }
      writeChecklistStore(checkedStore());
      updateChecklistProgress();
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
      budgetTouched = false;
      selectDest(dest);
      $('planner').scrollIntoView({ behavior: 'smooth', block: 'start' });
      toast(DATA.CITIES_BY_ID[dest].name + ' 선택 완료. 조건을 고르고 일정을 만들어 보세요');
    });

    $('share-btn').addEventListener('click', function () {
      if (!state) { return; }
      var includePlan = !!state.edited;
      var url = updateUrl(includePlan);
      function done() { toast('공유 링크를 복사했어요. 붙여넣기만 하면 같은 일정이 열려요'); }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); done(); }
        catch (e) { toast('주소창의 링크를 복사해 주세요'); }
        document.body.removeChild(ta);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, fallback);
      } else { fallback(); }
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
        budget: state.budget
      };
      budgetTouched = true;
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
          budget: state.budget, itinerary: state.itinerary, edited: state.edited
        })) : null;
      },
      calcBudget: function () { return state ? CORE.calcBudget(state) : null; },
      version: CONFIG.version
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

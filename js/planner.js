/* HARU TRIP 핵심 로직: 일정 자동 편성, 경비 합산, 체크리스트, 공유 URL 인코딩
   브라우저와 테스트(QuickJS) 양쪽에서 동작하는 순수 JS */
(function (global) {
  'use strict';

  var data = global.TripData;
  if (!data && typeof require === 'function') {
    try { data = require('./data-cities.js').TripData; } catch (e) { /* noop */ }
  }
  if (!data && global.TripData) { data = global.TripData; }

  var PARTY = data.PARTY;
  var STYLES = data.STYLES;
  var SLOTS = data.SLOTS;
  var CITIES_BY_ID = data.CITIES_BY_ID;

  var CATEGORY_LABELS = {
    flight: '항공',
    lodging: '숙소',
    food: '식비',
    transit: '교통',
    tickets: '입장권·액티비티',
    misc: '쇼핑·기타'
  };

  var CATEGORY_ICONS = {
    flight: '✈️',
    lodging: '🏨',
    food: '🍽️',
    transit: '🚇',
    tickets: '🎟️',
    misc: '🛍️'
  };

  function clamp(n, min, max) {
    n = Number(n);
    if (!isFinite(n)) { return min; }
    return Math.min(max, Math.max(min, n));
  }

  var MAX_PEOPLE = 20;
  var MAX_DAYS = 7;
  var WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];
  var ROOM_CAPACITY = { solo: 1, couple: 2, kids: 3, parents: 3 };

  /* ---------- 날짜 범위(달력 선택) 유틸리티: UTC 기준 순수 계산 ---------- */

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function isValidDateStr(s) {
    if (typeof s !== 'string') { return false; }
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) { return false; }
    var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    if (y < 1970 || y > 2200 || mo < 1 || mo > 12 || d < 1 || d > 31) { return false; }
    var dt = new Date(Date.UTC(y, mo - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
  }

  function dateToUtcMs(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function utcMsToDateStr(ms) {
    var dt = new Date(ms);
    return dt.getUTCFullYear() + '-' + pad2(dt.getUTCMonth() + 1) + '-' + pad2(dt.getUTCDate());
  }

  function addDays(dateStr, n) {
    if (!isValidDateStr(dateStr)) { return null; }
    n = Math.round(Number(n) || 0);
    return utcMsToDateStr(dateToUtcMs(dateStr) + n * 86400000);
  }

  function diffDays(fromStr, toStr) {
    if (!isValidDateStr(fromStr) || !isValidDateStr(toStr)) { return null; }
    return Math.round((dateToUtcMs(toStr) - dateToUtcMs(fromStr)) / 86400000);
  }

  function weekdayIndex(dateStr) {
    if (!isValidDateStr(dateStr)) { return null; }
    return new Date(dateToUtcMs(dateStr)).getUTCDay();
  }

  function weekdayKo(dateStr) {
    var idx = weekdayIndex(dateStr);
    return idx == null ? '' : WEEKDAYS_KO[idx];
  }

  function formatDotDate(dateStr) {
    if (!isValidDateStr(dateStr)) { return ''; }
    return dateStr.slice(0, 4) + '.' + dateStr.slice(5, 7) + '.' + dateStr.slice(8, 10) + '(' + weekdayKo(dateStr) + ')';
  }

  function formatShortDate(dateStr) {
    if (!isValidDateStr(dateStr)) { return ''; }
    return dateStr.slice(5, 7) + '/' + dateStr.slice(8, 10) + '(' + weekdayKo(dateStr) + ')';
  }

  function clampRangeDays(n) {
    return clamp(n == null ? 1 : n, 1, MAX_DAYS);
  }

  /* 'YYYY.MM.DD(요일) ~ YYYY.MM.DD(요일) · N박 M일' */
  function rangeSummary(startDate, days) {
    if (!isValidDateStr(startDate)) { return ''; }
    days = clampRangeDays(days);
    var nights = days - 1;
    var endDate = addDays(startDate, nights);
    return formatDotDate(startDate) + ' ~ ' + formatDotDate(endDate) + ' · ' + nights + '박 ' + days + '일';
  }

  /* Day N 헤더·카톡 요약용 짧은 날짜: '12/24(목)' */
  function dayDateLabel(startDate, dayIndex) {
    if (!isValidDateStr(startDate)) { return ''; }
    var d = addDays(startDate, Math.max(0, Math.round(Number(dayIndex) || 0)));
    return formatShortDate(d);
  }

  /* 로컬 기준 오늘 날짜 YYYY-MM-DD (now는 Date 또는 타임스탬프) */
  function todayStr(now) {
    var d = (now != null) ? new Date(now) : new Date();
    if (isNaN(d.getTime())) { d = new Date(); }
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function getCity(dest, opts) {
    if (dest && typeof dest === 'object') { opts = dest; dest = opts.dest; }
    if (dest === 'custom') {
      if (!data.buildCustomCity) { return null; }
      return data.buildCustomCity((opts && opts.customName) || '', (opts && opts.customRegion) || 'near');
    }
    return CITIES_BY_ID[dest] || null;
  }

  function partySize(who) {
    return (PARTY[who] && PARTY[who].size) || 1;
  }

  function defaultCounts(who) {
    var p = PARTY[who] || PARTY.couple;
    if (p.adults != null) { return { adults: p.adults, children: p.children || 0 }; }
    return { adults: p.size || 1, children: 0 };
  }

  function normalizeCounts(opts, who) {
    opts = opts || {};
    var def = defaultCounts(who);
    var hasA = opts.adults != null && opts.adults !== '';
    var hasC = opts.children != null && opts.children !== '';
    var adults;
    var children;
    if (!hasA && !hasC && opts.people != null && opts.people !== '') {
      var total = Math.round(clamp(opts.people, 1, MAX_PEOPLE));
      children = Math.min(def.children, Math.max(0, total - 1));
      adults = total - children;
    } else {
      adults = hasA ? Math.round(clamp(opts.adults, 1, MAX_PEOPLE)) : def.adults;
      children = hasC ? Math.round(clamp(opts.children, 0, MAX_PEOPLE)) : def.children;
    }
    if (adults + children > MAX_PEOPLE) { children = Math.max(0, MAX_PEOPLE - adults); }
    return { adults: adults, children: children };
  }

  function partyCounts(state) {
    var def = defaultCounts(state && state.who);
    var adults = state && state.adults != null ? Math.round(Number(state.adults)) : def.adults;
    var children = state && state.children != null ? Math.round(Number(state.children)) : def.children;
    if (!isFinite(adults) || adults < 1) { adults = def.adults; }
    if (!isFinite(children) || children < 0) { children = 0; }
    adults = clamp(adults, 1, MAX_PEOPLE);
    children = clamp(children, 0, MAX_PEOPLE);
    if (adults + children > MAX_PEOPLE) { children = Math.max(0, MAX_PEOPLE - adults); }
    return { adults: adults, children: children };
  }

  function scoreCourse(course, style, who) {
    if (course.id === 'arrival' || course.id === 'departure') { return -1; }
    var score = (course.priority || 0) * 10;
    var styles = course.styles || [];
    var fits = course.fits || [];
    if (styles.indexOf(style) !== -1) { score += 40; }
    if (fits.indexOf(who) !== -1) { score += 15; }
    /* 동행 보정: 아이는 액티비티, 부모님은 휴양·미식, 커플은 휴양·액티비티, 혼자는 가성비·액티비티 */
    if (who === 'kids') {
      if (fits.indexOf('kids') !== -1) { score += 10; }
      if (styles.indexOf('activity') !== -1) { score += 15; }
      if (styles.indexOf('relax') !== -1) { score += 5; }
    } else if (who === 'parents') {
      if (fits.indexOf('parents') !== -1) { score += 10; }
      if (styles.indexOf('relax') !== -1) { score += 12; }
      if (styles.indexOf('food') !== -1) { score += 6; }
      if (styles.indexOf('activity') !== -1) { score -= 8; }
    } else if (who === 'couple') {
      if (fits.indexOf('couple') !== -1) { score += 8; }
      if (styles.indexOf('relax') !== -1) { score += 10; }
      if (styles.indexOf('activity') !== -1) { score += 6; }
    } else if (who === 'solo') {
      if (fits.indexOf('solo') !== -1) { score += 8; }
      if (styles.indexOf('budget') !== -1) { score += 12; }
      if (styles.indexOf('activity') !== -1) { score += 6; }
    }
    return score;
  }

  function cloneItem(it) {
    return {
      slot: it.slot,
      name: it.name,
      type: it.type,
      cost: Number(it.cost) || 0,
      area: it.area || '',
      note: it.note || ''
    };
  }

  function generateItinerary(dest, days, who, style, custom) {
    var city = getCity(dest, custom);
    if (!city) { return []; }
    days = clamp(days, 1, MAX_DAYS);
    var arrival = null;
    var departure = null;
    var middles = [];
    for (var i = 0; i < city.courses.length; i++) {
      var c = city.courses[i];
      if (c.id === 'arrival') { arrival = c; }
      else if (c.id === 'departure') { departure = c; }
      else { middles.push({ course: c, order: i, score: scoreCourse(c, style, who) }); }
    }
    middles.sort(function (a, b) {
      if (b.score !== a.score) { return b.score - a.score; }
      return a.order - b.order;
    });

    var chosen = [];
    if (days === 1 && arrival) {
      chosen = [arrival];
    } else if (days === 2) {
      chosen = [arrival, middles[0] && middles[0].course];
    } else {
      var needMiddle = days - 2;
      chosen = [arrival];
      for (var k = 0; k < needMiddle && k < middles.length; k++) {
        chosen.push(middles[k].course);
      }
      if (departure) { chosen.push(departure); }
    }

    var out = [];
    for (var d = 0; d < chosen.length; d++) {
      var course = chosen[d];
      if (!course) { continue; }
      var items = [];
      for (var j = 0; j < course.items.length; j++) {
        items.push(cloneItem(course.items[j]));
      }
      out.push({
        courseId: course.id,
        title: course.title,
        area: course.area || '',
        items: items
      });
    }
    return out;
  }

  function createState(opts) {
    opts = opts || {};
    var dest = opts.dest === 'custom' ? 'custom' : (getCity(opts.dest) ? opts.dest : 'tokyo');
    var city = getCity(dest, opts);
    if (!city) { dest = 'tokyo'; city = getCity('tokyo'); }
    var days = Math.round(clamp(opts.days == null ? 3 : opts.days, 1, MAX_DAYS));
    var who = PARTY[opts.who] ? opts.who : 'couple';
    var style = STYLES[opts.style] ? opts.style : 'food';
    var counts = normalizeCounts(opts, who);
    var bRaw = Number(opts.budget);
    var budget = opts.budget == null || opts.budget === '' || !isFinite(bRaw) ? city.defaultBudget : Math.max(0, Math.round(bRaw));
    var customName = dest === 'custom' ? city.name : '';
    var customRegion = dest === 'custom' ? (data.CUSTOM_REGIONS && data.CUSTOM_REGIONS[opts.customRegion] ? opts.customRegion : 'near') : '';
    var startRaw = opts.startDate != null ? opts.startDate : opts.start;
    var startDate = isValidDateStr(startRaw) ? startRaw : null;
    return {
      dest: dest,
      days: days,
      who: who,
      style: style,
      budget: budget,
      adults: counts.adults,
      children: counts.children,
      customName: customName,
      customRegion: customRegion,
      startDate: startDate,
      itinerary: generateItinerary(dest, days, who, style, opts),
      edited: false
    };
  }

  function itemCategory(type) {
    if (type === 'food') { return 'food'; }
    if (type === 'transport') { return 'transit'; }
    if (type === 'sight' || type === 'activity') { return 'tickets'; }
    return 'misc';
  }

  function calcBudget(state) {
    var city = getCity(state);
    if (!city) { return null; }
    var counts = partyCounts(state);
    var travelers = counts.adults + counts.children;
    var capacity = ROOM_CAPACITY[state.who] || 2;
    var rooms = Math.max(1, Math.ceil(travelers / capacity));
    var days = clamp(state.days, 1, MAX_DAYS);
    var nights = Math.max(0, days - 1);

    var itemFood = 0;
    var itemTransit = 0;
    var itemTickets = 0;
    var itemMisc = 0;
    var itinerary = state.itinerary || [];
    for (var d = 0; d < itinerary.length; d++) {
      var items = itinerary[d].items || [];
      for (var i = 0; i < items.length; i++) {
        var cost = Math.max(0, Number(items[i].cost) || 0);
        var cat = itemCategory(items[i].type);
        if (cat === 'food') { itemFood += cost; }
        else if (cat === 'transit') { itemTransit += cost; }
        else if (cat === 'tickets') { itemTickets += cost; }
        else { itemMisc += cost; }
      }
    }

    var amounts = {
      flight: city.flightKRW * travelers,
      lodging: city.lodging[state.who] * rooms * nights,
      food: (itemFood + city.dailyFood * days) * travelers,
      transit: (city.airportTransfer + city.transitPassPerDay * days + itemTransit) * travelers,
      tickets: itemTickets * travelers,
      misc: (itemMisc + city.miscPerDay * days) * travelers
    };

    var total = 0;
    var keys = ['flight', 'lodging', 'food', 'transit', 'tickets', 'misc'];
    var categories = [];
    for (var k = 0; k < keys.length; k++) {
      var key = keys[k];
      total += amounts[key];
      categories.push({
        key: key,
        label: CATEGORY_LABELS[key],
        icon: CATEGORY_ICONS[key],
        amount: amounts[key],
        perPerson: Math.round(amounts[key] / travelers)
      });
    }
    var perPerson = Math.round(total / travelers);
    var splitAdults = Math.round(total / counts.adults);
    var budget = Math.max(0, Math.round(Number(state.budget) || 0));
    return {
      travelers: travelers,
      adults: counts.adults,
      children: counts.children,
      rooms: rooms,
      roomCapacity: capacity,
      days: days,
      nights: nights,
      categories: categories,
      total: total,
      perPerson: perPerson,
      splitAdults: splitAdults,
      budget: budget,
      remaining: budget - perPerson,
      ratio: budget > 0 ? perPerson / budget : 0
    };
  }

  function buildChecklist(state) {
    var city = getCity(state);
    var labels = [];
    function add(label) {
      if (label && labels.indexOf(label) === -1) { labels.push(label); }
    }
    var base = [
      '여권·신분증',
      '항공권·탑승권(모바일)',
      '결제 카드 2장·현지 화폐',
      '보조배터리·충전기·케이블',
      '상비약(소화제·진통제·밴드)',
      '세면도구·치약·칫솔',
      '속옷·양말',
      '상의·하의',
      '겉옷·여분 신발'
    ];
    for (var i = 0; i < base.length; i++) { add(base[i]); }
    if (state.days >= 4) { add('세탁 시트 또는 빨래망'); }
    if (state.days >= 5) { add('여분 가방(쇼핑 대비)'); }
    if ((state.children == null ? (state.who === 'kids') : state.children > 0)) {
      add('아이 간식·물병');
      add('아이 상비약(해열제·밴드)');
      add('아이 여벌 옷 2벌');
    }
    if (state.who === 'parents') {
      add('처방약·여분 안경');
      add('무릎 담요·얇은 겉옷');
    }
    if (state.who === 'couple') { add('삼각대·셀카봉'); }
    if (state.who === 'solo') { add('도난 방지 백팩'); }
    if (state.style === 'relax') { add('수영복·슬리퍼(해변 도시)'); }
    if (state.style === 'food') { add('물티슈·손소독제'); }
    if (state.style === 'budget') { add('가계부 앱·현금 봉투'); }
    if (state.style === 'activity') { add('편한 운동화·스포츠 타월'); }
    if (city && city.checklist) {
      for (var j = 0; j < city.checklist.length; j++) { add(city.checklist[j]); }
    }
    var out = [];
    for (var n = 0; n < labels.length; n++) {
      out.push({ id: 'c' + n, label: labels[n] });
    }
    return out;
  }

  function checklistStorageKey(state) {
    return 'harutrip.checklist.v1:' + state.dest + ':' + state.days + ':' + state.who + ':' + state.style;
  }

  /* ---------- URL 공유 ---------- */

  function utf8Bytes(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) { out.push(c); }
      else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var c2 = str.charCodeAt(i + 1);
        if (c2 >= 0xdc00 && c2 <= 0xdfff) {
          i++;
          var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
          out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
        } else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
      } else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
    }
    return out;
  }

  function utf8FromBytes(bytes) {
    var out = '';
    for (var i = 0; i < bytes.length;) {
      var b = bytes[i];
      if (b < 0x80) { out += String.fromCharCode(b); i += 1; }
      else if (b < 0xe0) { out += String.fromCharCode(((b & 31) << 6) | (bytes[i + 1] & 63)); i += 2; }
      else if (b < 0xf0) {
        out += String.fromCharCode(((b & 15) << 12) | ((bytes[i + 1] & 63) << 6) | (bytes[i + 2] & 63));
        i += 3;
      } else {
        var cp = ((b & 7) << 18) | ((bytes[i + 1] & 63) << 12) | ((bytes[i + 2] & 63) << 6) | (bytes[i + 3] & 63);
        cp -= 0x10000;
        out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 1023));
        i += 4;
      }
    }
    return out;
  }

  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  function b64urlEncode(str) {
    var bytes = utf8Bytes(str);
    var out = '';
    for (var i = 0; i < bytes.length; i += 3) {
      var b0 = bytes[i];
      var b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
      var b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
      var n = (b0 << 16) | (b1 << 8) | b2;
      out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
      if (i + 1 < bytes.length) { out += B64[(n >> 6) & 63]; }
      if (i + 2 < bytes.length) { out += B64[n & 63]; }
    }
    return out;
  }

  function b64urlDecode(str) {
    str = String(str || '').replace(/[^A-Za-z0-9_-]/g, '');
    var lookup = {};
    for (var i = 0; i < B64.length; i++) { lookup[B64.charAt(i)] = i; }
    var bytes = [];
    for (var k = 0; k < str.length; k += 4) {
      var c0 = lookup[str.charAt(k)];
      var c1 = lookup[str.charAt(k + 1)];
      var c2 = lookup[str.charAt(k + 2)];
      var c3 = lookup[str.charAt(k + 3)];
      if (c0 == null || c1 == null) { break; }
      var n = (c0 << 18) | (c1 << 12) | ((c2 == null ? 0 : c2) << 6) | (c3 == null ? 0 : c3);
      bytes.push((n >> 16) & 255);
      if (c2 != null) { bytes.push((n >> 8) & 255); }
      if (c3 != null) { bytes.push(n & 255); }
    }
    return utf8FromBytes(bytes);
  }

  function encodePlan(itinerary) {
    var compact = [];
    for (var d = 0; d < itinerary.length; d++) {
      var day = itinerary[d];
      var items = [];
      for (var i = 0; i < day.items.length; i++) {
        var it = day.items[i];
        items.push([it.slot, it.name, it.type, Math.max(0, Math.round(Number(it.cost) || 0)), it.area || '', it.note || '']);
      }
      compact.push({ c: day.courseId || 'custom', t: day.title || '', a: day.area || '', i: items });
    }
    return b64urlEncode(JSON.stringify(compact));
  }

  function decodePlan(p) {
    try {
      var arr = JSON.parse(b64urlDecode(p));
      if (!Array.isArray(arr)) { return null; }
      var out = [];
      for (var d = 0; d < arr.length; d++) {
        var day = arr[d];
        if (!day || !Array.isArray(day.i)) { return null; }
        var items = [];
        for (var i = 0; i < day.i.length; i++) {
          var r = day.i[i];
          if (!Array.isArray(r) || r.length < 3) { return null; }
          var slot = SLOTS.indexOf(r[0]) !== -1 ? r[0] : 'morning';
          var type = ['sight', 'food', 'activity', 'transport', 'shop', 'other'].indexOf(r[2]) !== -1 ? r[2] : 'other';
          items.push({
            slot: slot,
            name: String(r[1] || '').slice(0, 80),
            type: type,
            cost: Math.max(0, Math.round(Number(r[3]) || 0)),
            area: String(r[4] || '').slice(0, 40),
            note: String(r[5] || '').slice(0, 200)
          });
        }
        out.push({
          courseId: String(day.c || 'custom'),
          title: String(day.t || '나만의 일정'),
          area: String(day.a || ''),
          items: items
        });
      }
      if (!out.length || out.length > MAX_DAYS) { return null; }
      return out;
    } catch (e) {
      return null;
    }
  }

  function buildQuery(state, includePlan) {
    var counts = partyCounts(state);
    var parts = [
      'dest=' + encodeURIComponent(state.dest),
      'days=' + encodeURIComponent(String(state.days)),
      'who=' + encodeURIComponent(state.who),
      'style=' + encodeURIComponent(state.style),
      'adults=' + encodeURIComponent(String(counts.adults)),
      'children=' + encodeURIComponent(String(counts.children)),
      'budget=' + encodeURIComponent(String(state.budget))
    ];
    if (state.dest === 'custom') {
      parts.push('city=' + encodeURIComponent(state.customName || ''));
      parts.push('region=' + encodeURIComponent(state.customRegion || 'near'));
    }
    if (state.startDate && isValidDateStr(state.startDate)) {
      parts.push('start=' + encodeURIComponent(state.startDate));
    }
    if (includePlan) {
      parts.push('p=' + encodePlan(state.itinerary));
    }
    return parts.join('&');
  }

  function decodeQueryPart(s) {
    try { return decodeURIComponent(String(s).replace(/\+/g, ' ')); } catch (e) { return String(s); }
  }

  function parseQuery(search) {
    var q = String(search || '');
    if (q.charAt(0) === '?') { q = q.slice(1); }
    if (q.charAt(0) === '#') { q = q.slice(1); }
    var map = {};
    var parts = q.split('&');
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i]) { continue; }
      var eq = parts[i].indexOf('=');
      var key = eq === -1 ? parts[i] : parts[i].slice(0, eq);
      var val = eq === -1 ? '' : parts[i].slice(eq + 1);
      map[decodeQueryPart(key)] = decodeQueryPart(val);
    }
    var dest = null;
    var customName = '';
    var customRegion = '';
    if (map.dest === 'custom') {
      if (!map.city || !String(map.city).trim()) { return null; }
      dest = 'custom';
      customName = String(map.city).trim().slice(0, 30);
      customRegion = data.CUSTOM_REGIONS && data.CUSTOM_REGIONS[map.region] ? map.region : 'near';
    } else if (getCity(map.dest)) {
      dest = map.dest;
    }
    if (!dest) { return null; }
    var days = Math.round(clamp(map.days == null || map.days === '' ? 3 : map.days, 1, MAX_DAYS));
    var startDate = map.start && isValidDateStr(map.start) ? map.start : null;
    var who = PARTY[map.who] ? map.who : 'couple';
    var style = STYLES[map.style] ? map.style : 'food';
    var city = getCity(dest, { customName: customName, customRegion: customRegion });
    var counts = normalizeCounts({ adults: map.adults, children: map.children, people: map.people }, who);
    var bNum = Number(map.budget);
    var budget = map.budget == null || map.budget === '' || !isFinite(bNum) ? city.defaultBudget : Math.max(0, Math.round(bNum));
    var plan = map.p ? decodePlan(map.p) : null;
    return { dest: dest, days: days, who: who, style: style, budget: budget, adults: counts.adults, children: counts.children, customName: customName, customRegion: customRegion, startDate: startDate, plan: plan };
  }

  function stateFromQuery(search) {
    var parsed = parseQuery(search);
    if (!parsed) { return null; }
    var state = createState(parsed);
    if (parsed.plan) {
      state.itinerary = parsed.plan;
      state.edited = true;
    }
    return state;
  }

  var api = {
    clamp: clamp,
    getCity: getCity,
    partySize: partySize,
    defaultCounts: defaultCounts,
    normalizeCounts: normalizeCounts,
    partyCounts: partyCounts,
    MAX_PEOPLE: MAX_PEOPLE,
    MAX_DAYS: MAX_DAYS,
    WEEKDAYS_KO: WEEKDAYS_KO,
    isValidDateStr: isValidDateStr,
    addDays: addDays,
    diffDays: diffDays,
    weekdayIndex: weekdayIndex,
    weekdayKo: weekdayKo,
    formatDotDate: formatDotDate,
    formatShortDate: formatShortDate,
    clampRangeDays: clampRangeDays,
    rangeSummary: rangeSummary,
    dayDateLabel: dayDateLabel,
    todayStr: todayStr,
    scoreCourse: scoreCourse,
    generateItinerary: generateItinerary,
    createState: createState,
    calcBudget: calcBudget,
    itemCategory: itemCategory,
    buildChecklist: buildChecklist,
    checklistStorageKey: checklistStorageKey,
    encodePlan: encodePlan,
    decodePlan: decodePlan,
    buildQuery: buildQuery,
    parseQuery: parseQuery,
    stateFromQuery: stateFromQuery,
    CATEGORY_LABELS: CATEGORY_LABELS
  };

  global.TripCore = api;
})(typeof window !== 'undefined' ? window : globalThis);

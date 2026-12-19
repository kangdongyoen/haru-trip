#!/usr/bin/env python3
"""HARU TRIP 단위 테스트 (QuickJS로 브라우저와 같은 JS 코어 실행)."""
import json
import os
import re
import sys

import quickjs

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PASS = 0
FAIL = 0
FAILS = []


def check(name, cond, detail=""):
    global PASS, FAIL
    if cond:
        PASS += 1
        print(f"[PASS] {name}")
    else:
        FAIL += 1
        FAILS.append(f"{name} :: {detail}")
        print(f"[FAIL] {name} :: {detail}")


def boot():
    ctx = quickjs.Context()
    ctx.eval("globalThis.window = globalThis;")
    for f in ["js/config.js", "js/data-cities.js", "js/planner.js", "js/data-places.js"]:
        with open(os.path.join(ROOT, f), encoding="utf-8") as fp:
            ctx.eval(fp.read())
    return ctx


def js(ctx, expr):
    return json.loads(ctx.eval("JSON.stringify(" + expr + ")"))


def main():
    ctx = boot()
    data = js(ctx, "TripData.CITIES")
    styles = js(ctx, "Object.keys(TripData.STYLES)")
    partys = js(ctx, "Object.keys(TripData.PARTY)")
    slots = js(ctx, "TripData.SLOTS")
    type_labels = js(ctx, "Object.keys(TripData.TYPE_LABELS)")

    # ---------- 1. data integrity ----------
    check("도시 20곳 로드", len(data) == 20, f"got {len(data)}")
    expected_ids = ["tokyo", "osaka", "danang", "jeju", "bangkok", "paris", "busan", "gyeongju", "gangneung", "fukuoka", "sapporo", "okinawa", "nhatrang", "bali", "singapore", "taipei", "hongkong", "london", "rome", "newyork"]
    check("도시 id 20종", [c["id"] for c in data] == expected_ids, str([c["id"] for c in data]))
    data_ok = True
    detail = ""
    for c in data:
        if len(c["courses"]) != 7:
            data_ok = False; detail = f"{c['id']} courses {len(c['courses'])}"
        cids = [x["id"] for x in c["courses"]]
        if "arrival" not in cids or "departure" not in cids:
            data_ok = False; detail = f"{c['id']} missing arrival/departure"
        if len(set(cids)) != len(cids):
            data_ok = False; detail = f"{c['id']} duplicate course id"
        for course in c["courses"]:
            if [it["slot"] for it in course["items"]] != slots:
                data_ok = False; detail = f"{c['id']}/{course['id']} slots {[it['slot'] for it in course['items']]}"
            for it in course["items"]:
                if not it.get("name") or it.get("type") not in type_labels or it.get("cost", -1) < 0 or not it.get("note"):
                    data_ok = False; detail = f"{c['id']}/{course['id']} bad item {it.get('name')}"
            for s in course.get("styles", []):
                if s not in styles:
                    data_ok = False; detail = f"{c['id']}/{course['id']} bad style {s}"
            for f in course.get("fits", []):
                if f not in partys:
                    data_ok = False; detail = f"{c['id']}/{course['id']} bad fit {f}"
        for key in ["flightKRW", "transitPassPerDay", "airportTransfer", "dailyFood", "miscPerDay", "defaultBudget"]:
            if not isinstance(c.get(key), (int, float)) or c[key] <= 0:
                data_ok = False; detail = f"{c['id']} bad {key}"
        for key in partys:
            if not c["lodging"].get(key, 0) > 0:
                data_ok = False; detail = f"{c['id']} bad lodging {key}"
        if len(c.get("checklist", [])) < 5 or len(c.get("highlights", [])) < 3:
            data_ok = False; detail = f"{c['id']} short checklist/highlights"
    check("도시 데이터 구조 완전성(각 7코스×4타임슬롯, 필수 필드)", data_ok, detail)

    regions = js(ctx, "TripData.REGIONS")
    region_counts = {r: sum(1 for c in data if c.get("region") == r) for r in regions}
    check("여행지 16곳 이상·권역 4종(한국/일본/동남아·중화권/유럽·미주)",
          len(data) >= 16 and set(regions.keys()) == {"kr", "jp", "asia", "west"} and all(v >= 3 for v in region_counts.values()), str(region_counts))
    info_ok = all(c.get("info", {}).get(k) for c in data for k in ("timezone", "currency", "plug", "apps"))
    check("도시별 여행 도구 박스 정보(시차·통화·플러그·교통앱) 20곳 모두 존재", info_ok)

    # no duplicate names within a city across all courses
    dup_ok = True
    dup_detail = ""
    for c in data:
        names = [it["name"] for course in c["courses"] for it in course["items"]]
        if len(names) != len(set(names)):
            dup_ok = False
            dup_detail = f"{c['id']}: {[n for n in names if names.count(n) > 1]}"
    check("도시별 일정 항목 이름 중복 없음", dup_ok, dup_detail)

    # ---------- 2. generation ----------
    gen_ok = True
    gen_detail = ""
    for c in data:
        for days in range(1, 8):
            for who in partys:
                for style in styles:
                    res = js(ctx, f"TripCore.generateItinerary('{c['id']}', {days}, '{who}', '{style}')")
                    if len(res) != days:
                        gen_ok = False; gen_detail = f"{c['id']} d{days} len {len(res)}"
                        break
                    seen = set()
                    for d in res:
                        if [it["slot"] for it in d["items"]] != slots:
                            gen_ok = False; gen_detail = f"{c['id']} d{days} slot order"
                        for it in d["items"]:
                            if it["name"] in seen:
                                gen_ok = False; gen_detail = f"{c['id']} d{days} duplicate {it['name']}"
                            seen.add(it["name"])
                    if days == 7 and res[-1]["courseId"] != "departure":
                        gen_ok = False; gen_detail = f"{c['id']} d7 last not departure"
                    if days >= 3 and res[-1]["courseId"] != "departure":
                        gen_ok = False; gen_detail = f"{c['id']} d{days} last not departure"
                    if res[0]["courseId"] != "arrival":
                        gen_ok = False; gen_detail = f"{c['id']} first not arrival"
    check(f"전 조합({len(data)}도시×1~7일×4동행×4스타일={len(data)*7*4*4}) 일정 생성: 일수·4슬롯·중복 없음·도착/출국 배치", gen_ok, gen_detail)

    a = js(ctx, "TripCore.generateItinerary('tokyo', 5, 'couple', 'food')")
    b = js(ctx, "TripCore.generateItinerary('tokyo', 5, 'couple', 'food')")
    check("일정 생성 결정적(같은 조건 → 같은 결과)", a == b)

    # style influence
    orders = {}
    for s in styles:
        it = js(ctx, f"TripCore.generateItinerary('tokyo', 4, 'couple', '{s}')")
        orders[s] = [d["courseId"] for d in it]
    check("스타일(맛집/액티비티/가성비/휴양)에 따라 도쿄 4일 동선이 달라짐", len({tuple(v) for v in orders.values()}) >= 3, str(orders))

    # companion influence
    kids = js(ctx, "TripCore.generateItinerary('tokyo', 5, 'kids', 'activity')")
    parents = js(ctx, "TripCore.generateItinerary('tokyo', 5, 'parents', 'activity')")
    check("동행 유형(아이/부모님)에 따라 일정이 달라짐", [d["courseId"] for d in kids] != [d["courseId"] for d in parents],
          f"{[d['courseId'] for d in kids]} vs {[d['courseId'] for d in parents]}")

    # days=1 arrival only
    one = js(ctx, "TripCore.generateItinerary('jeju', 1, 'solo', 'budget')")
    check("1일 여행은 도착 코스 1일로 생성", len(one) == 1 and one[0]["courseId"] == "arrival")

    # ---------- 3. budget ----------
    tok = next(c for c in data if c["id"] == "tokyo")
    st = js(ctx, "TripCore.createState({dest:'tokyo', days:4, who:'couple', style:'food', budget:1200000})")
    bud = js(ctx, "TripCore.calcBudget(TripCore.createState({dest:'tokyo', days:4, who:'couple', style:'food', budget:1200000}))")
    travelers = 2
    nights = 3
    sums = {"food": 0, "transit": 0, "tickets": 0, "misc": 0}
    for day in st["itinerary"]:
        for it in day["items"]:
            t = it["type"]
            cat = "food" if t == "food" else "transit" if t == "transport" else "tickets" if t in ("sight", "activity") else "misc"
            sums[cat] += it["cost"]
    exp = {
        "flight": tok["flightKRW"] * travelers,
        "lodging": tok["lodging"]["couple"] * nights,
        "food": (sums["food"] + tok["dailyFood"] * 4) * travelers,
        "transit": (tok["airportTransfer"] + tok["transitPassPerDay"] * 4 + sums["transit"]) * travelers,
        "tickets": sums["tickets"] * travelers,
        "misc": (sums["misc"] + tok["miscPerDay"] * 4) * travelers,
    }
    got = {c["key"]: c["amount"] for c in bud["categories"]}
    check("도쿄 4일 커플 경비: 6개 카테고리 수동 계산 일치", got == exp, f"got {got} exp {exp}")
    check("경비: 카테고리 합 = 총액", sum(got.values()) == bud["total"], f"{sum(got.values())} vs {bud['total']}")
    check("경비: 1인 경비 = round(총액/2)", bud["perPerson"] == round(bud["total"] / 2))
    check("경비: 예산 잔여 = 예산 - 1인 경비", bud["remaining"] == 1200000 - bud["perPerson"])
    check("경비: 카테고리 6종(항공/숙소/식비/교통/입장권·액티비티/쇼핑·기타)",
          [c["label"] for c in bud["categories"]] == ["항공", "숙소", "식비", "교통", "입장권·액티비티", "쇼핑·기타"])
    check("경비: 1박 0일 때 숙소 0원(1일 여행)", js(ctx, "TripCore.calcBudget(TripCore.createState({dest:'jeju', days:1, who:'solo', style:'relax', budget:600000})).categories.find(c=>c.key==='lodging').amount") == 0)

    # edit math: delete a food item -> food decreases by cost*travelers
    food_cost = None
    for day in st["itinerary"]:
        for it in day["items"]:
            if it["type"] == "food" and it["cost"] > 0:
                food_cost = it["cost"]; break
        if food_cost: break
    dec = js(ctx, f"""(function(){{
        var s = TripCore.createState({{dest:'tokyo', days:4, who:'couple', style:'food', budget:1200000}});
        var before = TripCore.calcBudget(s).total;
        var removed = false;
        for (var d=0; d<s.itinerary.length && !removed; d++) {{
          for (var i=0; i<s.itinerary[d].items.length; i++) {{
            var it = s.itinerary[d].items[i];
            if (it.type==='food' && it.cost=={food_cost}) {{ s.itinerary[d].items.splice(i,1); removed=true; break; }}
          }}
        }}
        var after = TripCore.calcBudget(s).total;
        return {{before: before, after: after, diff: before-after}};
    }})()""")
    check("항목 삭제 시 경비가 (1인 비용×인원)만큼 정확히 감소", dec["diff"] == food_cost * travelers, f"{dec} vs {food_cost * travelers}")

    # paris 7 days parents
    par = next(c for c in data if c["id"] == "paris")
    pb = js(ctx, "TripCore.calcBudget(TripCore.createState({dest:'paris', days:7, who:'parents', style:'activity', budget:2500000}))")
    check("파리 7일 부모님 동반: 인원 3·6박·1인 경비 계산", pb["travelers"] == 3 and pb["nights"] == 6 and pb["perPerson"] == round(pb["total"] / 3) and pb["total"] > 0, str({k: pb[k] for k in ("travelers", "nights", "total", "perPerson")}))

    # ---------- 3b. party counts (adults/children) ----------
    defs = js(ctx, "Object.keys(TripData.PARTY).map(function(k){return TripCore.defaultCounts(k);})")
    check("동행 유형별 기본 인원(성인/아이): 혼자 1/0·커플 2/0·아이 2/1·부모님 3/0",
          defs == [{"adults": 1, "children": 0}, {"adults": 2, "children": 0}, {"adults": 2, "children": 1}, {"adults": 3, "children": 0}], str(defs))

    c4 = js(ctx, "TripCore.calcBudget(TripCore.createState({dest:'tokyo', days:4, who:'couple', style:'food', budget:1200000, adults:3, children:1}))")
    got4 = {c["key"]: c["amount"] for c in c4["categories"]}
    exp4 = {
        "flight": tok["flightKRW"] * 4,
        "lodging": tok["lodging"]["couple"] * 2 * nights,
        "food": (sums["food"] + tok["dailyFood"] * 4) * 4,
        "transit": (tok["airportTransfer"] + tok["transitPassPerDay"] * 4 + sums["transit"]) * 4,
        "tickets": sums["tickets"] * 4,
        "misc": (sums["misc"] + tok["miscPerDay"] * 4) * 4,
    }
    check("성인 3+아이 1(4명) 경비: 항공·식비·교통·입장권 ×4인, 숙소 2실×3박", c4["travelers"] == 4 and c4["adults"] == 3 and c4["children"] == 1 and c4["rooms"] == 2 and got4 == exp4, f"{got4} vs {exp4} rooms={c4['rooms']}")
    check("4명 경비: 1인 경비=round(총액/4), 성인 3명 N빵=round(총액/3)", c4["perPerson"] == round(c4["total"] / 4) and c4["splitAdults"] == round(c4["total"] / 3), str({k: c4[k] for k in ("total", "perPerson", "splitAdults")}))

    k4 = js(ctx, "TripCore.calcBudget(TripCore.createState({dest:'tokyo', days:3, who:'kids', style:'relax', budget:1200000, adults:2, children:2}))")
    tok_nights2 = 2
    check("아이 2 포함 4명: 정원 3인 기준 숙소 2실 계산", k4["travelers"] == 4 and k4["children"] == 2 and k4["rooms"] == 2 and k4["roomCapacity"] == 3 and [c for c in k4["categories"] if c["key"] == "lodging"][0]["amount"] == tok["lodging"]["kids"] * 2 * tok_nights2, str({k: k4[k] for k in ("travelers", "rooms", "roomCapacity")}))

    clamp_a = js(ctx, "TripCore.createState({dest:'tokyo', days:3, who:'couple', style:'food', adults:0, children:99})")
    clamp_b = js(ctx, "TripCore.createState({dest:'tokyo', days:3, who:'couple', style:'food', adults:99, children:5})")
    check("인원 범위 보정: 성인 최소 1명·최대 20명, 총원 20명 초과 불가",
          clamp_a["adults"] == 1 and clamp_a["children"] == 19 and clamp_b["adults"] == 20 and clamp_b["children"] == 0, str([clamp_a["adults"], clamp_a["children"], clamp_b["adults"], clamp_b["children"]]))

    people_q = js(ctx, "TripCore.parseQuery('?dest=tokyo&who=kids&people=4')")
    check("URL people 파라미터: 아이 동반 기본 아이 1 유지하며 총 4명(성인 3+아이 1)으로 계산", people_q["adults"] == 3 and people_q["children"] == 1, str(people_q))

    # ---------- 3c. custom city ----------
    cc = js(ctx, "TripCore.getCity({dest:'custom', customName:'칭다오', customRegion:'near'})")
    check("직접 입력 도시: 이름·권역 프리셋(near)으로 기본 7코스 일정 생성", cc["name"] == "칭다오" and cc["region"] == "near" and len(cc["courses"]) == 7 and cc["flightKRW"] > 0, str(cc.get("name")))
    cst = js(ctx, "TripCore.createState({dest:'custom', customName:'칭다오', customRegion:'near', days:3, who:'couple', style:'food', budget:1000000, adults:3, children:1})")
    cb = js(ctx, "TripCore.calcBudget(TripCore.createState({dest:'custom', customName:'칭다오', customRegion:'near', days:3, who:'couple', style:'food', budget:1000000, adults:3, children:1}))")
    near_flight = js(ctx, "TripData.CUSTOM_REGIONS.near.flightKRW")
    check("직접 입력 도시 경비: 근거리 프리셋 항공 단가 ×4인 반영", len(cst["itinerary"]) == 3 and cb["travelers"] == 4 and [c for c in cb["categories"] if c["key"] == "flight"][0]["amount"] == near_flight * 4, str(cb.get("total")))
    cq = ctx.eval("TripCore.buildQuery(TripCore.createState({dest:'custom', customName:'칭다오', customRegion:'near', days:3, who:'couple', style:'food', budget:1000000, adults:3, children:1}), false)")
    cback = js(ctx, f"TripCore.stateFromQuery('?{cq}')")
    check("직접 입력 도시 URL 왕복: 도시명·권역·성인/아이 복원", cback is not None and cback["dest"] == "custom" and cback["customName"] == "칭다오" and cback["customRegion"] == "near" and cback["adults"] == 3 and cback["children"] == 1, cq)
    check("직접 입력 도시명 없이 dest=custom URL이면 null", js(ctx, "TripCore.parseQuery('?dest=custom&region=near')") is None)
    far_b = js(ctx, "TripCore.calcBudget(TripCore.createState({dest:'custom', customName:'시드니', customRegion:'far', days:4, who:'couple', style:'relax', budget:4500000, adults:2, children:2}))")
    near_b = js(ctx, "TripCore.calcBudget(TripCore.createState({dest:'custom', customName:'시드니', customRegion:'far', days:4, who:'couple', style:'relax', budget:4500000, adults:2, children:0}))")
    check("직접 입력 도시: 장거리 프리셋이 인원·숙박에 따라 경비 증가", far_b["total"] > near_b["total"] and far_b["rooms"] == 2, str({k: far_b[k] for k in ("total", "rooms")}))

    # URL adults/children roundtrip
    aq = ctx.eval("TripCore.buildQuery(TripCore.createState({dest:'tokyo', days:4, who:'couple', style:'food', budget:1200000, adults:3, children:1}), false)")
    aback = js(ctx, f"TripCore.stateFromQuery('?{aq}')")
    check("URL adults/children 파라미터 포함·왕복 복원", "adults=3" in aq and "children=1" in aq and aback["adults"] == 3 and aback["children"] == 1, aq)

    # ---------- 4. checklist ----------
    cl = js(ctx, "TripCore.buildChecklist(TripCore.createState({dest:'danang', days:5, who:'kids', style:'relax', budget:800000}))")
    labels = [c["label"] for c in cl]
    check("체크리스트: 15개 이상·중복 없음", len(labels) >= 15 and len(labels) == len(set(labels)), f"{len(labels)}")
    check("체크리스트: 도시 특화 항목 포함(다낭 그랩)", any("그랩" in l for l in labels))
    check("체크리스트: 동행(아이) 항목 포함", any("아이" in l for l in labels))
    check("체크리스트: 스타일(휴양) 항목 포함", any("수영복" in l for l in labels))
    check("체크리스트: 4일 이상 세탁 항목 포함", any("세탁" in l for l in labels))
    cl_key = ctx.eval("TripCore.checklistStorageKey(TripCore.createState({dest:'danang', days:5, who:'kids', style:'relax', budget:800000}))")
    check("체크리스트 저장 키에 도시·일수·동행·스타일 포함", cl_key == "harutrip.checklist.v1:danang:5:kids:relax", cl_key)
    cl3 = js(ctx, "TripCore.buildChecklist(TripCore.createState({dest:'tokyo', days:2, who:'solo', style:'budget', budget:1200000}))")
    labels3 = [c["label"] for c in cl3]
    check("체크리스트: 3일 미만은 세탁 항목 제외", not any("세탁" in l for l in labels3))
    check("체크리스트: 혼자 동행 항목 포함", any("도난" in l for l in labels3))
    clf = js(ctx, "TripCore.buildChecklist(TripCore.createState({dest:'tokyo', days:3, who:'couple', style:'food', budget:1200000}))")
    lf = [c["label"] for c in clf]
    check("체크리스트: 소화제 중복 제거(상비약 1개 + 물티슈·손소독제)", sum(1 for l in lf if "소화제" in l) == 1 and "물티슈·손소독제" in lf and "소화제·물티슈" not in lf, str([l for l in lf if "소화제" in l or "물티슈" in l]))
    clk0 = js(ctx, "TripCore.buildChecklist(TripCore.createState({dest:'tokyo', days:3, who:'kids', style:'relax', budget:1200000, adults:2, children:0}))")
    check("아이 0명으로 바꾸면 아이 전용 짐 항목 제외", not any("아이" in c["label"] for c in clk0))

    # ---------- 5. URL / encode ----------
    enc_ok = True
    enc_detail = ""
    for c in data:
        q = ctx.eval(f"TripCore.buildQuery(TripCore.createState({{dest:'{c['id']}', days:4, who:'couple', style:'food', budget:1000000}}), false)")
        if len(q) > 150 or c["id"] not in q:
            enc_ok = False; enc_detail = q
    check("공유 URL(기본): 도시·기간·동행·스타일·예산 파라미터, 150자 이내", enc_ok, enc_detail)

    round_ok = True
    round_detail = ""
    for c in data:
        s = js(ctx, f"TripCore.createState({{dest:'{c['id']}', days:5, who:'kids', style:'activity', budget:900000}})")
        s["itinerary"][0]["items"].append({
            "slot": "afternoon", "name": "직접 추가한 일정 🧳 \"테스트\"", "type": "other",
            "cost": 12345, "area": "숙소 근처", "note": "메모 & 특수문자 <확인>"
        })
        s_json = json.dumps(s, ensure_ascii=False)
        q = ctx.eval(f"(function(){{var s={s_json}; return TripCore.buildQuery(s, true);}})()")
        back = js(ctx, f"TripCore.stateFromQuery('?{q}')")
        if back is None or back["itinerary"] != s["itinerary"] or back["edited"] is not True:
            round_ok = False
            round_detail = f"{c['id']} mismatch"
            break
    check("편집한 일정 포함 URL 인코딩→복원 왕복 일치(한글·이모지·특수문자 포함, 6도시)", round_ok, round_detail)

    q_def = js(ctx, "TripCore.parseQuery('?dest=paris&days=99&who=alien&style=nope&budget=abc')")
    check("URL 파라미터 검증: 모르는 값은 기본값·일수 7 클램프", q_def["dest"] == "paris" and q_def["days"] == 7 and q_def["who"] == "couple" and q_def["style"] == "food" and q_def["budget"] == 2500000, str(q_def))
    check("URL에 없는 도시는 null", js(ctx, "TripCore.parseQuery('?dest=atlantis')") is None)
    check("URL 파라미터 없으면 null(첫 화면 유지)", js(ctx, "TripCore.parseQuery('')") is None)

    # ---------- 6. forbidden scan ----------
    forbidden_chars = ["\u2014", "\u2013", "\u2500\u2500"]
    brand_re = re.compile(r"루센트|명성|LUCENT|rucent|인테리어", re.I)
    scan_files = []
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in ("evidence", "tests", "qa", "tools", ".git")]
        for fn in files:
            if fn.endswith((".html", ".css", ".js", ".json", ".webmanifest", ".svg", ".md")):
                scan_files.append(os.path.join(base, fn))
    bad = []
    for path in scan_files:
        text = open(path, encoding="utf-8").read()
        for ch in forbidden_chars:
            if ch in text:
                bad.append((os.path.relpath(path, ROOT), repr(ch)))
        if brand_re.search(text):
            bad.append((os.path.relpath(path, ROOT), "brand word"))
    check(f"금지 표기 0건 스캔({len(scan_files)}개 파일): — · – · ── · 루센트/명성/LUCENT/인테리어", not bad, str(bad[:8]))

    # ---------- 7. asset references ----------
    html = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    refs = re.findall(r'(?:src|href)="([^"#][^"]*)"', html)
    missing = []
    for ref in refs:
        if ref.startswith(("http://", "https://", "mailto:", "data:")):
            continue
        target = os.path.join(ROOT, ref.split("?")[0])
        if not os.path.exists(target):
            missing.append(ref)
    check("index.html 로컬 자산 참조 전부 존재", not missing, str(missing))
    manifest = json.load(open(os.path.join(ROOT, "manifest.webmanifest"), encoding="utf-8"))
    ic_missing = [i["src"] for i in manifest["icons"] if not os.path.exists(os.path.join(ROOT, i["src"]))]
    check("manifest 아이콘 파일 전부 존재(192/512/maskable)", not ic_missing and manifest["display"] == "standalone" and manifest["start_url"] == "./", str(ic_missing))
    for f in ["sw.js", "css/style.css", "js/config.js", "js/data-cities.js", "js/planner.js", "js/app.js"]:
        if not os.path.exists(os.path.join(ROOT, f)):
            check(f"파일 존재 {f}", False)
    check("PWA 필수 파일(manifest.webmanifest, sw.js, index.html) 존재",
          all(os.path.exists(os.path.join(ROOT, f)) for f in ["manifest.webmanifest", "sw.js", "index.html"]))

    # ---------- 7b. places (실시간 숙소·맛집 연동 준비) ----------
    cfg = js(ctx, "HARU_TRIP_CONFIG")
    check("CONFIG.placesApiBase = 배포된 Cloudflare Worker URL",
          cfg.get("placesApiBase") == "https://haru-trip-places.rkdms0637.workers.dev", str(cfg.get("placesApiBase")))
    check("버전 1.1.3 (config · sw 캐시 · manifest)",
          cfg.get("version") == "1.1.3"
          and "haru-trip-v1.1.3" in open(os.path.join(ROOT, "sw.js"), encoding="utf-8").read()
          and "js/data-places.js?v=1.1.3" in open(os.path.join(ROOT, "sw.js"), encoding="utf-8").read()
          and manifest.get("version") == "1.1.3"
          and "js/data-places.js?v=1.1.3" in html
          and "js/app.js?v=1.1.3" in html,
          str(cfg.get("version")))
    guides = js(ctx, """TripData.CITIES.map(function(c){ var g = TripPlaces.guideFor(c); return {id:c.id, coords:g.coords, lodging:g.lodging, food:g.food}; })""")
    guide_ok = True
    guide_detail = ""
    for g in guides:
        if not g["coords"] or not (-90 <= g["coords"]["lat"] <= 90) or not (-180 <= g["coords"]["lng"] <= 180):
            guide_ok = False; guide_detail = f"{g['id']} coords"; break
        for kind in ("lodging", "food"):
            items = g[kind]
            if len(items) != 3:
                guide_ok = False; guide_detail = f"{g['id']} {kind} n={len(items)}"; break
            for it in items:
                if not all(str(it.get(k, "")).strip() for k in ("name", "area", "price", "tip", "query")):
                    guide_ok = False; guide_detail = f"{g['id']} {kind} bad item {it}"; break
            names = [it["name"] for it in items]
            if len(set(names)) != len(names):
                guide_ok = False; guide_detail = f"{g['id']} {kind} dup names"
        if not guide_ok:
            break
    check("도시 20곳 모두 기본 추천 숙소 3곳·맛집 3곳 + 검색 좌표(위경도) 보유", guide_ok, guide_detail)
    custom_guides = js(ctx, """['kr','near','far'].map(function(r){ var c = TripData.buildCustomCity('칭다오', r); var g = TripPlaces.guideFor(c); return {r:r, n1:g.lodging.length, n2:g.food.length, name:g.lodging[0].name, q:g.lodging[0].query, coords:g.coords}; })""")
    check("직접 입력 도시: 권역(kr/near/far)별 폴백 3+3·도시명 치환·좌표 없음",
          all(x["n1"] == 3 and x["n2"] == 3 and "칭다오" in x["name"] and "칭다오" in x["q"] and x["coords"] is None for x in custom_guides), str(custom_guides))
    live_q = js(ctx, "[TripPlaces.liveQuery(TripData.CITIES_BY_ID.tokyo,'lodging'), TripPlaces.liveQuery(TripData.CITIES_BY_ID.tokyo,'food'), TripPlaces.liveQuery(TripData.CITIES_BY_ID.jeju,'lodging')]")
    check("실시간 검색어: 도시명+호텔/맛집", live_q == ["도쿄 호텔", "도쿄 맛집", "제주 호텔"], str(live_q))
    check("실시간 카드 포맷: 별점 '★4.6 (1,234)'", js(ctx, "TripPlaces.ratingText({rating:4.56,reviews:1234})") == "★4.6 (1,234)", js(ctx, "TripPlaces.ratingText({rating:4.56,reviews:1234})"))
    check("실시간 카드 포맷: 평점 없음은 빈 문자열", js(ctx, "TripPlaces.ratingText({rating:null,reviews:3})") == "")
    opens = js(ctx, "[TripPlaces.openStatus({openNow:true}).text, TripPlaces.openStatus({openNow:false}).text, TripPlaces.openStatus({status:'CLOSED_PERMANENTLY'}).text, TripPlaces.openStatus({}).text]")
    check("실시간 카드 포맷: 영업 중/영업 종료/폐업/확인 필요", opens == ["영업 중", "영업 종료", "폐업", "영업시간 확인 필요"], str(opens))
    prices = js(ctx, "[TripPlaces.priceLabel('PRICE_LEVEL_INEXPENSIVE'), TripPlaces.priceLabel('PRICE_LEVEL_MODERATE'), TripPlaces.priceLabel('PRICE_LEVEL_EXPENSIVE'), TripPlaces.priceLabel('PRICE_LEVEL_VERY_EXPENSIVE'), TripPlaces.priceLabel(null)]")
    check("실시간 카드 포맷: 가격대 4단계(가성비·보통·고급·프리미엄)", all(prices[:4]) and prices[4] == "", str(prices))
    photo = js(ctx, "TripPlaces.photoUrl('https://haru-trip-places.rkdms0637.workers.dev/','places/ChIJabc/photos/AeJbb3',400)")
    check("실시간 사진 URL: Worker /places/photo + name 인코딩 + w=400", photo == "https://haru-trip-places.rkdms0637.workers.dev/places/photo?w=400&name=places%2FChIJabc%2Fphotos%2FAeJbb3", photo)
    maps = js(ctx, "[TripPlaces.mapsLink({mapsUrl:'https://maps.google.com/?cid=1',name:'A'}), TripPlaces.mapsLink({mapsUrl:null,name:'스시집',address:'도쿄'})]")
    check("실시간 지도 링크: mapsUrl 우선, 없으면 이름+주소 구글지도 검색", maps[0] == "https://maps.google.com/?cid=1" and maps[1].startswith("https://www.google.com/maps/search/?api=1&query="), str(maps))
    guide_maps = js(ctx, "TripPlaces.searchUrl('도쿄 아만 도쿄')")
    check("기본 추천 검색 링크: 구글지도 검색 URL", guide_maps.startswith("https://www.google.com/maps/search/?api=1&query=") and "%EB%8F%84%EC%BF%84" in guide_maps, guide_maps)

    # ---------- 7c. date range picker logic (v1.1.3) ----------
    check("날짜 문자열 검증: YYYY-MM-DD만 통과(없는 날짜·형식 오류 거부)",
          js(ctx, "[TripCore.isValidDateStr('2026-12-24'), TripCore.isValidDateStr('2026-02-30'), TripCore.isValidDateStr('2026-13-01'), TripCore.isValidDateStr('2026-12-24 '), TripCore.isValidDateStr('2026-2-3'), TripCore.isValidDateStr(null)]")
          == [True, False, False, False, False, False])
    check("요일·표시 형식: 2026.12.24(목) · 12/24(목) · 일/토 구분",
          js(ctx, "[TripCore.formatDotDate('2026-12-24'), TripCore.formatShortDate('2026-12-24'), TripCore.weekdayKo('2026-12-27'), TripCore.weekdayKo('2026-12-19')]")
          == ["2026.12.24(목)", "12/24(목)", "일", "토"],
          js(ctx, "[TripCore.formatDotDate('2026-12-24'), TripCore.formatShortDate('2026-12-24')]"))
    check("날짜 더하기·빼기: 연도 넘김·윤년·월말 처리",
          js(ctx, "[TripCore.addDays('2026-12-30', 3), TripCore.addDays('2028-02-28', 1), TripCore.addDays('2026-02-28', 1), TripCore.addDays('2026-12-24', -1), TripCore.addDays('bad', 1)]")
          == ["2027-01-02", "2028-02-29", "2026-03-01", "2026-12-23", None],
          js(ctx, "[TripCore.addDays('2026-12-30', 3), TripCore.addDays('2028-02-28', 1)]"))
    check("날짜 차이(박수): 12/24~12/27 = 3박, 역방향 -3",
          js(ctx, "[TripCore.diffDays('2026-12-24','2026-12-27'), TripCore.diffDays('2026-12-27','2026-12-24'), TripCore.diffDays('2026-12-24','2026-12-24')]") == [3, -3, 0])
    check("범위 요약 문구: 'YYYY.MM.DD(요일) ~ YYYY.MM.DD(요일) · N박 M일'",
          js(ctx, "[TripCore.rangeSummary('2026-12-24', 4), TripCore.rangeSummary('2026-12-24', 1), TripCore.rangeSummary('2026-12-31', 2), TripCore.rangeSummary('bad', 3)]")
          == ["2026.12.24(목) ~ 2026.12.27(일) · 3박 4일", "2026.12.24(목) ~ 2026.12.24(목) · 0박 1일", "2026.12.31(목) ~ 2027.01.01(금) · 1박 2일", ""],
          js(ctx, "[TripCore.rangeSummary('2026-12-24', 4), TripCore.rangeSummary('2026-12-31', 2)]"))
    check("범위 일수 보정: 최대 7일(6박), 최소 1일",
          js(ctx, "[TripCore.MAX_DAYS, TripCore.clampRangeDays(99), TripCore.clampRangeDays(0), TripCore.clampRangeDays(4), TripCore.clampRangeDays(null)]") == [7, 7, 1, 4, 1])
    check("Day N 짧은 날짜 라벨: 12/24(목), 12/25(금), 12/27(일)",
          js(ctx, "[TripCore.dayDateLabel('2026-12-24', 0), TripCore.dayDateLabel('2026-12-24', 1), TripCore.dayDateLabel('2026-12-24', 3), TripCore.dayDateLabel(null, 0)]")
          == ["12/24(목)", "12/25(금)", "12/27(일)", ""])
    check("오늘 날짜 문자열(로컬 기준) YYYY-MM-DD",
          js(ctx, "(function(){ var d = new Date(2026, 11, 19, 12, 0, 0); return TripCore.todayStr(d.getTime()); })()") == "2026-12-19")
    st_date = js(ctx, "TripCore.createState({dest:'tokyo', days:4, who:'couple', style:'food', budget:1200000, startDate:'2026-12-24'})")
    check("createState: startDate 보존·4일 일정 생성, 잘못된 날짜는 null",
          st_date["startDate"] == "2026-12-24" and len(st_date["itinerary"]) == 4
          and js(ctx, "TripCore.createState({dest:'tokyo', days:3, startDate:'2026-02-30'}).startDate") is None,
          str(st_date.get("startDate")))
    q_date = ctx.eval("TripCore.buildQuery(TripCore.createState({dest:'tokyo', days:4, who:'couple', style:'food', budget:1200000, startDate:'2026-12-24'}), false)")
    back_date = js(ctx, f"TripCore.stateFromQuery('?{q_date}')")
    check("URL start=YYYY-MM-DD 포함·왕복 복원(startDate·days 유지)",
          "start=2026-12-24" in q_date and back_date["startDate"] == "2026-12-24" and back_date["days"] == 4 and len(back_date["itinerary"]) == 4, q_date)
    check("start 없는 기본 URL에는 start 파라미터 없음", "start=" not in ctx.eval("TripCore.buildQuery(TripCore.createState({dest:'tokyo', days:3}), false)"))
    check("URL start 파라미터 검증: 잘못된 날짜는 무시(null)", js(ctx, "TripCore.parseQuery('?dest=tokyo&days=3&start=2027-13-40').startDate") is None)
    st_max = js(ctx, "TripCore.createState({dest:'tokyo', days:99, startDate:'2026-12-24'})")
    check("달력 범위 최대 7일: days 99 → 7일·7일 일정, 요약은 6박 7일",
          st_max["days"] == 7 and len(st_max["itinerary"]) == 7 and js(ctx, "TripCore.rangeSummary('2026-12-24', 7)") == "2026.12.24(목) ~ 2026.12.30(수) · 6박 7일", str(st_max.get("days")))

    # ---------- 8. CONFIG links ----------
    cfg = js(ctx, "HARU_TRIP_CONFIG")
    check("CONFIG.links: 실제 라이브 링크 4개(아카이브·무료 키트·크몽 5호·AI 키트) 모두 연결",
          cfg["links"]["archive"].startswith("https://kangdongyoen.github.io/harupress-archive/")
          and cfg["links"]["freeKit"] == "https://3948226864941.gumroad.com/l/ai-starter-kit-free-kr"
          and cfg["links"]["kmong5"] == "https://kmong.com/gig/931224"
          and cfg["links"]["automationKit"] == "https://3948226864941.gumroad.com/l/ai-solopreneur-kit",
          str(cfg["links"]))

    print("\n=====================================")
    print(f"PASS {PASS} / FAIL {FAIL}")
    print("=====================================")
    if FAILS:
        for f in FAILS:
            print("FAILED:", f)
        sys.exit(1)
    print("ALL PASS")


if __name__ == "__main__":
    main()

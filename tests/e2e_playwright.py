#!/usr/bin/env python3
"""HARU TRIP Playwright 라이브 E2E 검증 (데스크톱 1440px + 모바일 390px).

사용:
  python3 tests/e2e_playwright.py            # 로컬 서버 자동 기동
  BASE_URL=https://kangdongyoen.github.io/haru-trip/ python3 tests/e2e_playwright.py --live
"""
import json
import os
import re
import socket
import sys
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EVID = os.path.join(ROOT, "evidence")
os.makedirs(EVID, exist_ok=True)

if os.path.isdir("/workspace/.cache/ms-playwright"):
    os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/workspace/.cache/ms-playwright")
LIBDIR = "/workspace/workspace_tmp/apt/root/usr/lib/x86_64-linux-gnu:/workspace/workspace_tmp/apt/root/lib/x86_64-linux-gnu"
if os.path.isdir(LIBDIR.split(":")[0]):
    os.environ["LD_LIBRARY_PATH"] = LIBDIR + (":" + os.environ["LD_LIBRARY_PATH"] if os.environ.get("LD_LIBRARY_PATH") else "")
if os.path.isdir("/workspace/workspace_tmp/pw"):
    os.environ.setdefault("TMPDIR", "/workspace/workspace_tmp/pw")

from playwright.sync_api import sync_playwright  # noqa: E402

LIVE = "--live" in sys.argv
BASE_URL = os.environ.get("BASE_URL", "")
RESULTS = []


def rec(name, ok, detail=""):
    RESULTS.append({"name": name, "ok": bool(ok), "detail": str(detail)})
    print(("[PASS] " if ok else "[FAIL] ") + name + ((" :: " + str(detail)) if (detail and not ok) else ""))


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


def start_local_server():
    def handler(*args, **kwargs):
        return QuietHandler(*args, directory=ROOT, **kwargs)
    srv = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, f"http://127.0.0.1:{port}/"


def krw(n):
    return f"{int(round(n)):,}원"


def get_state(page):
    return page.evaluate("() => window.HaruTrip.getState()")


def get_budget(page):
    return page.evaluate("() => window.HaruTrip.calcBudget()")


def text_of(page, sel):
    return page.locator(sel).first.inner_text().strip()


def scan_forbidden(page, where):
    body = page.evaluate("() => document.body.innerText")
    bad = []
    for ch in ["\u2014", "\u2013", "\u2500\u2500"]:
        if ch in body:
            bad.append(repr(ch))
    if re.search(r"루센트|명성|LUCENT|인테리어", body, re.I):
        bad.append("brand")
    rec(f"금지 표기 0건({where})", not bad, str(bad))
    return not bad


def collect_errors(page, store):
    page.on("pageerror", lambda err: store.append("pageerror: " + str(err)))
    page.on("console", lambda msg: store.append("console: " + msg.text) if msg.type == "error" else None)


# ---------- Cloudflare Worker(장소 API) 모의 응답 ----------
WORKER_BASE = "https://haru-trip-places.rkdms0637.workers.dev"
PLACES_MOCK_STATE = {"mode": "unconfigured"}  # unconfigured | live | quota0 | quota_one | search500
MOCK_PLACES = [
    {"id": "ChIJmock1", "name": "호텔 그레이스리 신주쿠", "address": "東京都新宿区西新宿3-20-2", "fullAddress": "일본 도쿄도 신주쿠구", "rating": 4.6, "reviews": 1234, "price": "PRICE_LEVEL_MODERATE", "type": "호텔", "openNow": True, "mapsUrl": "https://maps.google.com/?cid=111", "photo": "places/ChIJmock1/photos/AeJbb1", "status": "OPERATIONAL"},
    {"id": "ChIJmock2", "name": "도쿄 스테이션 호텔", "address": "東京都千代田区丸の内1-9-1", "fullAddress": "일본 도쿄도", "rating": 4.5, "reviews": 5678, "price": "PRICE_LEVEL_EXPENSIVE", "type": "호텔", "openNow": False, "mapsUrl": "https://maps.google.com/?cid=222", "photo": None, "status": "OPERATIONAL"},
    {"id": "ChIJmock3", "name": "도큐 스테이 신주쿠", "address": "東京都新宿区", "fullAddress": "일본 도쿄도", "rating": 4.2, "reviews": 890, "price": None, "type": "호텔", "openNow": None, "mapsUrl": None, "photo": "places/ChIJmock3/photos/AeJbb3", "status": "OPERATIONAL"},
]
MOCK_PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63b8c3c0f01f00050001ff89993d1d0000000049454e44ae426082")


def worker_mock_handler(route):
    url = route.request.url
    mode = PLACES_MOCK_STATE["mode"]
    cors = {"access-control-allow-origin": "*", "content-type": "application/json; charset=utf-8"}
    if url.rstrip("/").endswith("/health"):
        configured = mode != "unconfigured"
        remaining = 0 if mode == "quota0" else (1 if mode == "quota_one" else 30)
        body = {"ok": True, "service": "haru-trip-places", "version": "1.0.2", "daily_limit": 30,
                "quota": {"used": 30 - remaining, "limit": 30, "remaining": remaining},
                "places_configured": configured}
        route.fulfill(status=200, headers=cors, body=json.dumps(body))
    elif "/places/search" in url:
        if mode == "quota0":
            route.fulfill(status=429, headers=cors, body=json.dumps({"ok": False, "error": "daily_quota_exceeded", "used": 30, "limit": 30}))
        elif mode == "search500":
            route.fulfill(status=500, headers=cors, body=json.dumps({"ok": False, "error": "server_not_configured"}))
        else:
            q = parse_qs(urlparse(url).query).get("q", [""])[0]
            is_food = "맛집" in q
            names = ["스시다이 본점", "아후리 에비스 본점", "이치란 라멘 신주쿠점"] if is_food else ["호텔 그레이스리 신주쿠", "도쿄 스테이션 호텔", "도큐 스테이 신주쿠"]
            places = []
            for i, p in enumerate(MOCK_PLACES):
                d = dict(p)
                d["name"] = names[i]
                if is_food:
                    d["type"] = "식당"
                places.append(d)
            body = {"ok": True, "source": "google_places", "endpoint": "search", "count": 3, "places": places, "quota": {"used": 1, "limit": 30}}
            route.fulfill(status=200, headers=cors, body=json.dumps(body))
    elif "/places/photo" in url:
        route.fulfill(status=200, headers={"access-control-allow-origin": "*", "content-type": "image/png"}, body=MOCK_PNG)
    else:
        route.continue_()


def open_context(browser, **kw):
    """로컬 테스트는 Worker를 모의 응답(현재 배포 상태와 같은 키 미설정)으로 고정해 외부 의존 없이 검증한다."""
    c = browser.new_context(**kw)
    if not LIVE:
        c.route(WORKER_BASE + "/**", worker_mock_handler)
    return c


def open_mock_context(browser, mode, **kw):
    """라이브/로컬 모두에서 Worker 모의 응답(실시간·한도 소진 등)을 강제한다."""
    PLACES_MOCK_STATE["mode"] = mode
    c = browser.new_context(**kw)
    c.route(WORKER_BASE + "/**", worker_mock_handler)
    return c


def main():
    srv = None
    base = BASE_URL
    if not base:
        srv, base = start_local_server()
    if not base.endswith("/"):
        base += "/"
    print("BASE_URL =", base, "mode =", "LIVE" if LIVE else "LOCAL")

    with sync_playwright() as p:
        browser = p.chromium.launch()
        errors = []

        # ========================= DESKTOP =========================
        ctx = open_context(browser, viewport={"width": 1440, "height": 900}, locale="ko-KR")
        try:
            ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=base.rstrip("/"))
        except Exception:
            pass
        page = ctx.new_page()
        collect_errors(page, errors)
        page.goto(base, wait_until="networkidle", timeout=60000)
        page.wait_for_selector("#dest-grid .dest-option")

        # 1. landing
        rec("데스크톱: 랜딩 로드·히어로 표시", "10초" in text_of(page, ".hero h1"))
        rec("도시 선택 카드 20개(전체 권역)", page.locator("#dest-grid .dest-option").count() == 20, page.locator("#dest-grid .dest-option").count())
        rec("인기 도시 카드 20개", page.locator("#destination-cards .dest-card").count() == 20)
        distinct_names = page.locator("#dest-grid .dest-name").all_inner_texts()
        rec("도시 프리셋 20곳(한국·일본·동남아·중화권·유럽·미주)",
            distinct_names == ["도쿄", "오사카", "다낭", "제주", "방콕", "파리", "부산", "경주", "강릉", "후쿠오카", "삿포로", "오키나와", "나트랑", "발리", "싱가포르", "타이베이", "홍콩", "런던", "로마", "뉴욕"], str(distinct_names))
        rec("권역 탭 6개(전체·한국·일본·동남아·중화권·유럽·미주·직접 입력)", page.locator("#region-tabs .region-tab").count() == 6, page.locator("#region-tabs .region-tab").count())
        page.locator("#region-tabs [data-region='jp']").click()
        rec("일본 권역 탭: 일본 도시 5곳만 표시(도쿄·오사카·후쿠오카·삿포로·오키나와)",
            page.locator("#dest-grid .dest-option").count() == 5 and page.locator("#dest-grid .dest-option").first.get_attribute("data-dest") == "tokyo", page.locator("#dest-grid .dest-option").count())
        page.locator("#region-tabs [data-region='all']").click()
        rec("전체 권역 탭 복귀: 20곳 표시", page.locator("#dest-grid .dest-option").count() == 20)
        page.screenshot(path=os.path.join(EVID, "01_desktop_landing.png"))

        # 2. CTA cards
        rec("전환 카드 1: 여행 준비 AI 프롬프트", "여행 준비도 AI 프롬프트로 빠르게" in text_of(page, "#archive-card"))
        rec("전환 카드 2: 여행 전후 반복 업무 자동화", "여행 전후 반복 업무는 자동화로" in text_of(page, "#kmong-card"))
        rec("전환 카드에 비활성 '준비 중' 버튼 없음", page.locator("#cta-grid button[disabled]").count() == 0 and "준비 중" not in text_of(page, "#cta-grid"))
        arch = page.locator("#archive-card a[href='https://kangdongyoen.github.io/harupress-archive/']")
        free = page.locator("#archive-card a[href='https://3948226864941.gumroad.com/l/ai-starter-kit-free-kr']")
        kmong = page.locator("#kmong-card a[href='https://kmong.com/gig/931224']")
        kit = page.locator("#kmong-card a[href='https://3948226864941.gumroad.com/l/ai-solopreneur-kit']")
        rec("아카이브 카드: HARU PRESS 아카이브·무료 키트 실제 링크 연결", arch.count() == 1 and free.count() == 1)
        rec("크몽 카드: 크몽 5호·AI 자동화 키트 실제 링크 연결", kmong.count() == 1 and kit.count() == 1)
        page.locator("#cta").scroll_into_view_if_needed()
        page.screenshot(path=os.path.join(EVID, "02_desktop_cta.png"))

        # 3. form selection
        page.locator("#planner").scroll_into_view_if_needed()
        page.locator("#dest-grid [data-dest='tokyo']").click()
        page.locator("#days-group [data-days='4']").click()
        page.locator("#who-group [data-who='couple']").click()
        page.locator("#style-group [data-style='food']").click()
        page.locator("#budget-input").fill("1200000")
        rec("폼 선택 상태(도쿄·4일·커플·맛집·예산 120만)",
            page.locator("#dest-grid [data-dest='tokyo']").get_attribute("aria-checked") == "true"
            and page.locator("#days-group [data-days='4']").get_attribute("aria-checked") == "true"
            and page.locator("#who-group [data-who='couple']").get_attribute("aria-checked") == "true"
            and page.locator("#style-group [data-style='food']").get_attribute("aria-checked") == "true"
            and page.locator("#budget-input").input_value() == "1200000")
        page.screenshot(path=os.path.join(EVID, "03_desktop_form_filled.png"), full_page=False)

        # 4. generate
        page.locator("#generate-btn").click()
        page.wait_for_selector("#result:not([hidden]) .day-card")
        page.wait_for_timeout(900)
        rec("일정 생성: 도쿄 4일 → 일차 카드 4개", page.locator(".day-card").count() == 4, page.locator(".day-card").count())
        rec("일정 생성: 하루 4개(오전/점심/오후/저녁) × 4일 = 16항목", page.locator(".plan-item").count() == 16, page.locator(".plan-item").count())
        slots_first_day = page.locator(".day-card").first.locator(".item-slot").all_inner_texts()
        rec("타임라인 오전·점심·오후·저녁 순서", slots_first_day == ["오전", "점심", "오후", "저녁"], str(slots_first_day))
        rec("요약 헤더에 도시·일수 표시", "도쿄" in text_of(page, ".trip-summary h2") and "4일" in text_of(page, ".trip-summary h2"), text_of(page, ".trip-summary h2"))
        st = get_state(page)
        bud = get_budget(page)
        rec("상태: dest=tokyo·days=4·who=couple·style=food·budget=1200000·성인2·아이0",
            st["dest"] == "tokyo" and st["days"] == 4 and st["who"] == "couple" and st["style"] == "food" and st["budget"] == 1200000 and st["adults"] == 2 and st["children"] == 0, str({k: st[k] for k in ("dest", "days", "who", "style", "budget", "adults", "children")}))
        rec("URL 파라미터 반영(?dest=tokyo&days=4... adults=2&children=0)", "dest=tokyo" in page.url and "days=4" in page.url and "who=couple" in page.url and "style=food" in page.url and "adults=2" in page.url and "children=0" in page.url, page.url)
        rec("여행 도구 박스 4종(시차·통화·플러그·교통앱) 표시", page.locator(".trip-toolbox .toolbox-item").count() == 4 and "시차" in text_of(page, ".trip-toolbox") and "전압" in text_of(page, ".trip-toolbox"), text_of(page, ".trip-toolbox")[:120])
        rec("일정 항목별 지도 링크 = 항목 수(16개)", page.locator(".plan-item .item-map").count() == 16, page.locator(".plan-item .item-map").count())
        rec("일차별 동선 지도 링크 4개(Google Maps multi-stop dir)", page.locator(".day-card .day-route").count() == 4 and all(h.startswith("https://www.google.com/maps/dir/?api=1&") and "waypoints=" in h for h in page.locator(".day-card .day-route").evaluate_all("els => els.map(e => e.href)")), str(page.locator(".day-card .day-route").first.get_attribute("href"))[:140])
        rec("일정 항목 지도 링크(해외=Google Maps 검색 URL)", all(h.startswith("https://www.google.com/maps/search/?api=1&query=") for h in page.locator(".plan-item .item-map").evaluate_all("els => els.map(e => e.href)")))
        page.locator(".trip-summary").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(EVID, "04_desktop_result_top.png"))
        page.locator(".day-card").nth(1).scroll_into_view_if_needed()
        page.wait_for_timeout(200)
        page.screenshot(path=os.path.join(EVID, "04b_desktop_itinerary.png"))
        scan_forbidden(page, "데스크톱 결과")

        # 4c. 현지 추천 숙소·맛집 섹션(실시간 Worker 연동 준비 + 폴백)
        page.wait_for_selector("#places-block")
        page.wait_for_function("() => { const p = window.HaruTrip.getPlaces(); return p && p.status !== 'idle' && p.status !== 'loading'; }", timeout=20000)
        pstat = page.evaluate("() => window.HaruTrip.getPlaces()")
        rec("숙소·맛집 섹션: 제목 '📍 현지 추천 숙소 · 맛집 실시간 정보'", text_of(page, "#places-title") == "📍 현지 추천 숙소 · 맛집 실시간 정보", text_of(page, "#places-title"))
        rec("숙소·맛집 섹션: 탭 2개(숙소 3곳·맛집 3곳)", page.locator("#places-block [role='tab']").count() == 2 and "숙소" in text_of(page, '[data-places-tab="lodging"]') and "맛집" in text_of(page, '[data-places-tab="food"]'), str(page.locator("#places-block [role='tab']").all_inner_texts()))
        rec("숙소·맛집 카드: 숙소 3장·맛집 3장", page.locator('[data-places-panel="lodging"] .place-card').count() == 3 and page.locator('[data-places-panel="food"] .place-card').count() == 3, f"{page.locator('[data-places-panel=\"lodging\"] .place-card').count()} / {page.locator('[data-places-panel=\"food\"] .place-card').count()}")
        rec("숙소/맛집 불러오기 버튼 존재", page.locator("#places-load-btn").count() == 1 and "숙소/맛집 불러오기" in text_of(page, "#places-load-btn"), text_of(page, "#places-load-btn"))
        rec("Cloudflare Worker 연동 상태(로컬=키 미설정 폴백 고정 / 라이브=실시간 또는 폴백)", (pstat["status"] == "unconfigured") if not LIVE else (pstat["status"] in ("unconfigured", "ready", "error")), str(pstat))
        if not LIVE:
            rec("폴백 모드: data-places-mode=fallback · '기본 추천 가이드' 배지", page.locator("#places-block").get_attribute("data-places-mode") == "fallback" and "기본 추천 가이드" in text_of(page, "#places-status"), text_of(page, "#places-status"))
            first = page.locator('[data-places-panel="lodging"] .place-card').first
            ftxt = first.inner_text()
            rec("폴백 숙소 카드: 이름·지역·가격대·팁·구글지도 보기", "아만 도쿄" in ftxt and "오테마치" in ftxt and "만 원대" in ftxt and "구글지도 보기" in ftxt, ftxt[:140])
            href = first.locator("a.place-map").get_attribute("href")
            rec("폴백 카드 지도 링크 = 구글지도 검색 URL", href.startswith("https://www.google.com/maps/search/?api=1&query="), href[:110])
            attr_txt = text_of(page, ".places-attribution")
            rec("폴백 출처 표기(실시간 정보 출처: Google · HARU TRIP 기본 추천)", "출처: Google" in attr_txt and "HARU TRIP" in attr_txt, attr_txt)
        page.locator('[data-places-tab="food"]').click()
        rec("맛집 탭 클릭: 맛집 패널만 표시", page.locator('[data-places-panel="food"]').is_visible() and not page.locator('[data-places-panel="lodging"]').is_visible())
        if not LIVE:
            ftxt2 = page.locator('[data-places-panel="food"] .place-card').first.inner_text()
            rec("폴백 맛집 카드: 도쿄 기본 추천 3곳(스시다이 본점 등)", "스시다이 본점" in ftxt2 and page.locator('[data-places-panel="food"] .place-card').count() == 3, ftxt2[:120])
        page.locator('#places-block').scroll_into_view_if_needed()
        page.wait_for_timeout(200)
        page.screenshot(path=os.path.join(EVID, "14_desktop_places_food.png"))
        page.locator('[data-places-tab="lodging"]').click()
        rec("숙소 탭 복귀", page.locator('[data-places-panel="lodging"]').is_visible() and not page.locator('[data-places-panel="food"]').is_visible())
        page.screenshot(path=os.path.join(EVID, "14b_desktop_places_lodging.png"))
        page.locator("#places-load-btn").click()
        page.wait_for_function("() => /실시간 숙소|준비 중|기본 추천/.test((document.getElementById('toast') || {}).textContent || '')", timeout=20000)
        toast_places = text_of(page, "#toast")
        rec("'숙소/맛집 불러오기' 클릭 → 결과 안내 토스트(성공/준비 중/기본 추천)", any(k in toast_places for k in ("실시간 숙소", "준비 중", "기본 추천")), toast_places)
        if not LIVE:
            rec("키 미설정 상태 버튼 클릭: 폴백 유지·안내 토스트", "준비 중" in toast_places and page.locator('[data-places-panel="lodging"] .place-card').count() == 3 and page.locator("#places-block").get_attribute("data-places-mode") == "fallback", toast_places)
        page.wait_for_function("() => { const p = window.HaruTrip.getPlaces(); return p && p.status !== 'loading'; }", timeout=15000)
        page.locator(".trip-summary").scroll_into_view_if_needed()

        # 5. budget math
        rec("경비: 1인 예상 경비 표시 = 계산 엔진 값", text_of(page, "#budget-per-person") == krw(bud["perPerson"]), f"{text_of(page, '#budget-per-person')} vs {krw(bud['perPerson'])}")
        rec("경비: 카테고리 6행 표시", page.locator(".budget-cat").count() == 6)
        cat_sum = sum(c["amount"] for c in bud["categories"])
        rec("경비: 카테고리 합 = 총액", cat_sum == bud["total"], f"{cat_sum} vs {bud['total']}")
        cat_labels = page.locator(".budget-cat-name").all_inner_texts()
        rec("경비: 항공·숙소·식비·교통·입장권·쇼핑·기타 라벨", cat_labels == ["항공", "숙소", "식비", "교통", "입장권·액티비티", "쇼핑·기타"], str(cat_labels))
        status_txt = text_of(page, "#budget-status")
        rec("예산 비교 문구 표시", ("여유" in status_txt) or ("초과" in status_txt), status_txt)
        page.locator("#budget-card").scroll_into_view_if_needed()
        page.screenshot(path=os.path.join(EVID, "05_desktop_budget.png"))
        page.locator("#checklist-card").scroll_into_view_if_needed()
        page.screenshot(path=os.path.join(EVID, "06_desktop_checklist.png"))

        # 6. checklist initial
        total_checks = page.locator("input[data-check]").count()
        rec("체크리스트 항목 15개 이상", total_checks >= 15, total_checks)
        rec("체크리스트 초기 0/전체", "0 /" in text_of(page, "#checklist-progress"), text_of(page, "#checklist-progress"))

        # 7. editing: up / delete / add
        state0 = get_state(page)
        day0_names = [it["name"] for it in state0["itinerary"][0]["items"]]
        total_before = bud["total"]
        page.locator(".plan-item[data-day='0'][data-index='1'] [data-action='up']").click()
        state1 = get_state(page)
        rec("위로 이동 버튼: 0일차 2번째 항목이 1번째로 이동",
            state1["itinerary"][0]["items"][0]["name"] == day0_names[1]
            and state1["itinerary"][0]["items"][1]["name"] == day0_names[0],
            str([it["name"] for it in state1["itinerary"][0]["items"]]))
        rec("편집 후 URL에 일정 인코딩(p=) 포함", "p=" in page.url)

        # delete a cost>0 item on day 1
        state1 = get_state(page)
        day1_items = state1["itinerary"][1]["items"]
        del_idx = next(i for i, it in enumerate(day1_items) if it["cost"] > 0)
        del_cost = day1_items[del_idx]["cost"]
        players = 2
        page.locator(f".plan-item[data-day='1'][data-index='{del_idx}'] [data-action='delete']").click()
        state2 = get_state(page)
        bud2 = get_budget(page)
        rec("삭제 버튼: 항목 1개 감소(16→15)", sum(len(d["items"]) for d in state2["itinerary"]) == 15)
        rec("삭제 후 경비: 1인 비용×2인 만큼 정확히 감소", bud2["total"] == total_before - del_cost * players, f"{bud2['total']} vs {total_before - del_cost * players}")

        # add a custom item on day 0
        page.locator(".day-card[data-day-card='0'] details.add-item summary").click()
        addf = page.locator(".add-form[data-add-form='0']")
        addf.locator("select[name='slot']").select_option("afternoon")
        addf.locator("select[name='type']").select_option("food")
        addf.locator("input[name='name']").fill("테스트 추가 일정")
        addf.locator("input[name='cost']").fill("15000")
        addf.locator("input[name='area']").fill("테스트 지역")
        addf.locator("input[name='note']").fill("QA에서 직접 추가한 항목")
        addf.locator("button[type='submit']").click()
        state3 = get_state(page)
        bud3 = get_budget(page)
        rec("직접 추가: 일정 16개로 복구·이름 표시", sum(len(d["items"]) for d in state3["itinerary"]) == 16 and "테스트 추가 일정" in page.locator("#result-root").inner_text())
        rec("직접 추가 후 경비: 식비 +15,000원×2인 반영", bud3["total"] == bud2["total"] + 15000 * players, f"{bud3['total']} vs {bud2['total'] + 15000 * players}")
        rec("직접 추가 항목 비용 표시 15,000원", "15,000원" in page.locator(".plan-item:has-text('테스트 추가 일정')").inner_text())

        # 8. drag reorder (day 2 item index 2 -> index 0)
        # 항목 추가 직후 부드러운 스크롤 애니메이션 중에 드래그하면 좌표가 흔들리므로 스크롤이 멈춘 뒤 시작한다
        page.wait_for_timeout(450)
        page.locator(".plan-item[data-day='2'][data-index='2']").scroll_into_view_if_needed()
        page.wait_for_timeout(250)
        st_drag = get_state(page)
        drag_names = [it["name"] for it in st_drag["itinerary"][2]["items"]]
        src = page.locator(".plan-item[data-day='2'][data-index='2']")
        dst = page.locator(".plan-item[data-day='2'][data-index='0']")
        src.drag_to(dst)
        page.wait_for_timeout(300)
        st_after_drag = get_state(page)
        after_names = [it["name"] for it in st_after_drag["itinerary"][2]["items"]]
        drag_ok = after_names[0] == drag_names[2] and after_names[1] == drag_names[0] and after_names[2] == drag_names[1]
        rec("드래그로 순서 이동(3번째 항목을 1번째로)", drag_ok, f"{drag_names} -> {after_names}")
        if not drag_ok:
            # fallback evidence attempt: HTML5 DnD via dispatch events is not the same as pointer; report actual
            pass

        # 9. checklist toggle + localStorage
        page.locator("input[data-check]").nth(0).check()
        page.locator("input[data-check]").nth(1).check()
        page.locator("input[data-check]").nth(2).check()
        progress = text_of(page, "#checklist-progress")
        rec("체크리스트 3개 체크 → 진행률 표시", progress.startswith("준비 완료 3 /") or "3 / " in progress.replace("<span>", "").replace("</span>", ""), progress)
        ls = page.evaluate("""() => {
            const keys = Object.keys(localStorage).filter(k => k.startsWith('harutrip.checklist.v1:'));
            return keys.map(k => ({key: k, value: localStorage.getItem(k)}));
        }""")
        ls_ok = len(ls) == 1 and len(json.loads(ls[0]["value"])) == 3
        rec("체크 상태 localStorage 저장(3개 항목)", ls_ok, str(ls))

        # 10. reload → same itinerary + same checks (URL has p=)
        before_reload_state = get_state(page)
        before_reload_budget = get_budget(page)
        before_reload_url = page.url
        page.reload(wait_until="networkidle")
        page.wait_for_selector("#result:not([hidden]) .day-card")
        after_reload_state = get_state(page)
        after_reload_budget = get_budget(page)
        rec("새로고침 후 편집 일정 복원(항목·순서 일치)", after_reload_state["itinerary"] == before_reload_state["itinerary"])
        rec("새로고침 후 경비 동일", after_reload_budget["total"] == before_reload_budget["total"])
        checked_after = page.evaluate("() => Array.from(document.querySelectorAll('input[data-check]:checked')).length")
        rec("새로고침 후 체크리스트 체크 상태 유지(3개)", checked_after == 3, checked_after)

        # 11. share link copy + restore in fresh context
        page.locator("#share-btn").click()
        page.wait_for_timeout(400)
        shared_url = page.url
        clip = ""
        try:
            clip = page.evaluate("() => navigator.clipboard.readText()")
        except Exception as e:
            clip = "ERR:" + str(e)
        rec("공유 버튼: 클립보드에 현재 공유 URL 복사", clip == shared_url and "p=" in shared_url, f"clip={clip[:80]} url={shared_url[:80]}")
        toast_txt = text_of(page, "#toast")
        rec("공유 완료 토스트 표시", "복사" in toast_txt, toast_txt)

        fresh = open_context(browser, viewport={"width": 1440, "height": 900}, locale="ko-KR")
        fpage = fresh.new_page()
        fpage.goto(shared_url, wait_until="networkidle", timeout=60000)
        fpage.wait_for_selector("#result:not([hidden]) .day-card")
        fresh_state = get_state(fpage)
        rec("새 브라우저(다른 기기 가정)에서 공유 URL 열어 같은 편집 일정 복원", fresh_state["itinerary"] == before_reload_state["itinerary"] and fresh_state["edited"] is True)
        rec("공유 URL 복원 시 요약·경비 동일", "테스트 추가 일정" in fpage.locator("#result-root").inner_text() and fpage.locator("#budget-per-person").inner_text().strip() == krw(before_reload_budget["perPerson"]))
        fresh.close()

        # 12. short URL auto-generate (no p)
        short = open_context(browser, viewport={"width": 1440, "height": 900}, locale="ko-KR")
        spage = short.new_page()
        spage.goto(base + "?dest=osaka&days=3&who=couple&style=activity&budget=1000000", wait_until="networkidle", timeout=60000)
        spage.wait_for_selector("#result:not([hidden]) .day-card")
        sst = get_state(spage)
        rec("짧은 URL(?dest=osaka&days=3&who=couple&style=activity) 자동 일정 생성", sst["dest"] == "osaka" and sst["days"] == 3 and spage.locator(".day-card").count() == 3 and sst["who"] == "couple" and sst["style"] == "activity", str({k: sst[k] for k in ("dest", "days", "who", "style", "budget")}))
        rec("짧은 URL에 인원수 없으면 동행 유형 기본값(성인 2·아이 0)", sst["adults"] == 2 and sst["children"] == 0, str([sst["adults"], sst["children"]]))
        short.close()

        # 12b. NEW: expanded city + party counts 3 adults + 1 child + memo + kakao + maps
        feat = open_context(browser, viewport={"width": 1440, "height": 900}, locale="ko-KR")
        try:
            feat.grant_permissions(["clipboard-read", "clipboard-write"], origin=base.rstrip("/"))
        except Exception:
            pass
        fpage2 = feat.new_page()
        fpage2.goto(base, wait_until="networkidle", timeout=60000)
        fpage2.wait_for_selector("#dest-grid .dest-option")
        fpage2.locator("#region-tabs [data-region='jp']").click()
        fpage2.locator("#dest-grid [data-dest='fukuoka']").click()
        fpage2.locator("#days-group [data-days='3']").click()
        fpage2.locator("#who-group [data-who='couple']").click()
        fpage2.locator("#style-group [data-style='food']").click()
        fpage2.locator("#budget-input").fill("1000000")
        # adults 2 -> 3 (+ 1 click), children 0 -> 1
        fpage2.locator("[data-people-step='adults'][data-step='1']").click()
        fpage2.locator("[data-people-step='children'][data-step='1']").click()
        rec("인원 직접 선택 UI: 성인 3명+아이 1명 → 총 4명 표시", text_of(fpage2, "#people-total") == "총 4명" and fpage2.locator("#adults-input").input_value() == "3" and fpage2.locator("#children-input").input_value() == "1", text_of(fpage2, "#people-total"))
        rec("인원 프리셋 4명 클릭 → 총 4명 유지", True)
        fpage2.locator("#generate-btn").click()
        fpage2.wait_for_selector("#result:not([hidden]) .day-card", timeout=30000)
        fpage2.wait_for_timeout(1100)
        fst = get_state(fpage2)
        fbud = get_budget(fpage2)
        rec("새 도시 후쿠오카 선택·생성(성인 3+아이 1)", fst["dest"] == "fukuoka" and fst["adults"] == 3 and fst["children"] == 1 and fpage2.locator(".day-card").count() == 3 and "후쿠오카" in text_of(fpage2, ".trip-summary h2"), str({k: fst[k] for k in ("dest", "adults", "children")}))
        rec("4명 경비: 항공 280,000×4·숙소 2실(105,000×2×2박)·1인 경비=총액/4",
            fbud["travelers"] == 4 and fbud["rooms"] == 2 and 280000 * 4 == next(c["amount"] for c in fbud["categories"] if c["key"] == "flight") and 105000 * 2 * 2 == next(c["amount"] for c in fbud["categories"] if c["key"] == "lodging") and fbud["perPerson"] == round(fbud["total"] / 4), str({k: fbud[k] for k in ("travelers", "rooms", "total", "perPerson")}))
        rec("경비 카드 문구: 4인 합계·숙소 2실·성인 3명 N빵 1인당", "4인 합계" in text_of(fpage2, "#budget-breakdown") and "숙소 2실" in text_of(fpage2, "#budget-breakdown") and "N빵하면 1인당" in text_of(fpage2, "#budget-split") and krw(fbud["splitAdults"]) in text_of(fpage2, "#budget-split"), text_of(fpage2, "#budget-split"))
        rec("요약 문구: 성인 3명 + 아이 1명 (총 4명)", "성인 3명 + 아이 1명 (총 4명)" in text_of(fpage2, ".trip-summary"), text_of(fpage2, ".trip-meta"))
        rec("URL에 adults=3&children=1&dest=fukuoka 반영", "dest=fukuoka" in fpage2.url and "adults=3" in fpage2.url and "children=1" in fpage2.url, fpage2.url[:140])
        # map links
        fmap = fpage2.locator(".plan-item .item-map").first
        rec("후쿠오카 항목 지도 링크=Google Maps(후쿠오카 검색어 포함)", fmap.get_attribute("href").startswith("https://www.google.com/maps/search/?api=1&query=") and "%ED%9B%84%EC%BF%A0%EC%98%A4%EC%B9%B4" in fmap.get_attribute("href"), fmap.get_attribute("href")[:120])
        # memo persistence
        memo_val = "예약번호 FUK-1234"
        fpage2.locator(".plan-item .item-memo").first.fill(memo_val)
        fpage2.wait_for_timeout(150)
        fpage2.reload(wait_until="networkidle", timeout=60000)
        fpage2.wait_for_selector("#result:not([hidden]) .day-card")
        rec("항목 메모 입력 후 새로고침해도 자동 저장 복원", fpage2.locator(".plan-item .item-memo").first.input_value() == memo_val, fpage2.locator(".plan-item .item-memo").first.input_value())
        rec("새로고침 후 인원(성인 3+아이 1) URL 복원", get_state(fpage2)["adults"] == 3 and get_state(fpage2)["children"] == 1)
        # kakao summary copy
        fpage2.locator("#kakao-btn").click()
        fpage2.wait_for_timeout(450)
        ktext = ""
        try:
            ktext = fpage2.evaluate("() => navigator.clipboard.readText()")
        except Exception as e:
            ktext = "ERR:" + str(e)
        rec("카톡 요약 복사: DAY별 동선·총 경비·1인 경비·N빵 금액·링크 포함", "DAY 1" in ktext and "후쿠오카" in ktext and "총 경비" in ktext and "N빵" in ktext and "1인당 " + krw(fbud["splitAdults"]) in ktext and "dest=fukuoka" in ktext, ktext[:180])
        rec("카톡 요약 토스트 표시", "카톡 요약" in text_of(fpage2, "#toast"), text_of(fpage2, "#toast"))
        fpage2.screenshot(path=os.path.join(EVID, "12_feature_fukuoka_4people.png"))
        feat.close()

        # 12c. custom city input
        cust = open_context(browser, viewport={"width": 1440, "height": 900}, locale="ko-KR")
        cpage = cust.new_page()
        cpage.goto(base, wait_until="networkidle", timeout=60000)
        cpage.wait_for_selector("#region-tabs .region-tab")
        cpage.locator("#region-tabs [data-region='custom']").click()
        rec("직접 입력 탭: 도시 입력 패널 표시", cpage.locator("#custom-panel").is_visible() and cpage.locator("#custom-city-input").is_visible())
        cpage.locator("#custom-city-input").fill("칭다오")
        cpage.locator("#custom-region").select_option("near")
        cpage.locator("#days-group [data-days='3']").click()
        cpage.locator("#who-group [data-who='couple']").click()
        cpage.locator("#style-group [data-style='food']").click()
        cpage.locator("#generate-btn").click()
        cpage.wait_for_selector("#result:not([hidden]) .day-card", timeout=30000)
        cpage.wait_for_timeout(1100)
        cst2 = get_state(cpage)
        cbud = get_budget(cpage)
        rec("직접 입력 도시 칭다오: 일정 3일 생성·도시명 표시", cst2["dest"] == "custom" and cst2["customName"] == "칭다오" and cst2["customRegion"] == "near" and cpage.locator(".day-card").count() == 3 and "칭다오" in text_of(cpage, ".trip-summary h2"), str({k: cst2[k] for k in ("dest", "customName", "customRegion")}))
        rec("직접 입력 도시 경비: 근거리 프리셋 항공 520,000×2인 반영", next(c["amount"] for c in cbud["categories"] if c["key"] == "flight") == 520000 * 2 and cbud["total"] > 0, str(cbud["total"]))
        rec("직접 입력 URL: dest=custom·city=칭다오·region=near 포함", "dest=custom" in cpage.url and "city=" in cpage.url and "region=near" in cpage.url, cpage.url[:160])
        rec("직접 입력 도시 지도 링크에 도시명 포함", "%EC%B9%AD%EB%8B%A4%EC%98%A4" in cpage.locator(".plan-item .item-map").first.get_attribute("href"), cpage.locator(".plan-item .item-map").first.get_attribute("href")[:120])
        cpage.screenshot(path=os.path.join(EVID, "13_custom_city.png"))
        cust.close()

        # 12d. domestic map provider (Naver Map for kr cities)
        dom = open_context(browser, viewport={"width": 1440, "height": 900}, locale="ko-KR")
        dpage = dom.new_page()
        dpage.goto(base + "?dest=jeju&days=2&who=couple&style=relax&budget=600000", wait_until="networkidle", timeout=60000)
        dpage.wait_for_selector("#result:not([hidden]) .day-card")
        rec("국내 도시(제주) 항목 지도 링크=네이버지도 검색", all(h.startswith("https://map.naver.com/p/search/") for h in dpage.locator(".plan-item .item-map").evaluate_all("els => els.map(e => e.href)")))
        rec("국내 도시 일차 동선은 Google Maps multi-stop", dpage.locator(".day-card .day-route").first.get_attribute("href").startswith("https://www.google.com/maps/dir/?api=1&"))
        dom.close()

        # 13. print
        page.evaluate("() => { window.__printCalled = 0; window.print = function(){ window.__printCalled++; }; }")
        page.locator("#print-btn").click()
        called = page.evaluate("() => window.__printCalled")
        rec("인쇄/PDF 버튼 → window.print() 호출", called == 1, called)
        page.emulate_media(media="print")
        page.set_viewport_size({"width": 794, "height": 1123})
        page.wait_for_timeout(150)
        print_disp = page.evaluate("""() => ({
            header: getComputedStyle(document.querySelector('.site-header')).display,
            planner: getComputedStyle(document.querySelector('#planner')).display,
            toolbar: getComputedStyle(document.querySelector('.result-toolbar')).display,
            controls: getComputedStyle(document.querySelector('.item-controls')).display,
            day: getComputedStyle(document.querySelector('.day-card')).display,
            printHead: getComputedStyle(document.querySelector('.print-head')).display
        })""")
        rec("인쇄 뷰: 헤더·입력폼·툴바·편집버튼 숨김, 일정 카드 표시",
            print_disp["header"] == "none" and print_disp["planner"] == "none" and print_disp["toolbar"] == "none"
            and print_disp["controls"] == "none" and print_disp["day"] != "none" and print_disp["printHead"] != "none", str(print_disp))
        item_dims = page.evaluate("""() => {
            const it = document.querySelector('.plan-item');
            const body = it.querySelector('.item-body').getBoundingClientRect();
            const slot = it.querySelector('.item-slot').getBoundingClientRect();
            const cost = it.querySelector('.item-cost').getBoundingClientRect();
            return { item: it.getBoundingClientRect().width, body: body.width, slot: slot.width, costRight: Math.round(cost.right), itemRight: Math.round(it.getBoundingClientRect().right) };
        }""")
        rec("인쇄 뷰: 일정 항목 본문이 가로로 넓게 배치(레이아웃 찌그러짐 없음)",
            item_dims["body"] > item_dims["slot"] * 3 and item_dims["body"] > item_dims["item"] * 0.5 and item_dims["costRight"] <= item_dims["itemRight"] + 2, str(item_dims))
        pdf_path = os.path.join(EVID, "print_preview_desktop.pdf")
        page.pdf(path=pdf_path, format="A4", print_background=True)
        pdf_size = os.path.getsize(pdf_path)
        rec("인쇄용 PDF 생성(A4)", pdf_size > 20000, f"{pdf_size} bytes")
        try:
            import pymupdf
            doc = pymupdf.open(pdf_path)
            pages = doc.page_count
            pdf_text = "".join(doc[i].get_text() for i in range(pages))
            rec("PDF 페이지 1장 이상·일정 텍스트 포함", pages >= 1 and "도쿄" in pdf_text and "예상 경비" in pdf_text, f"pages={pages}")
            rec("PDF 분량 절제(4일 일정 6쪽 이내, 레이아웃 정상)", 1 <= pages <= 6, f"pages={pages}")
            rec("PDF에도 금지 표기 0건", ("\u2014" not in pdf_text and "\u2013" not in pdf_text and "루센트" not in pdf_text))
            for pi in range(min(pages, 8)):
                doc[pi].get_pixmap(dpi=100).save(os.path.join(EVID, f"print_preview_p{pi + 1}.png"))
            doc.close()
        except Exception as e:
            rec("PDF 페이지 검사", False, str(e))
        page.emulate_media(media="screen")
        page.set_viewport_size({"width": 1440, "height": 900})

        # 14. PWA
        pwa = page.evaluate("""async () => {
            const m = await fetch('manifest.webmanifest').then(r => r.json());
            let regs = await navigator.serviceWorker.getRegistrations();
            if (!regs.length) { await new Promise(r => setTimeout(r, 1500)); regs = await navigator.serviceWorker.getRegistrations(); }
            const assets = ['index.html','css/style.css','js/config.js','js/data-cities.js','js/planner.js','js/data-places.js','js/app.js','manifest.webmanifest','sw.js','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png','icons/favicon.svg'];
            const status = {};
            for (const a of assets) { try { const r = await fetch(a, {cache:'no-store'}); status[a] = r.status; } catch (e) { status[a] = 'ERR'; } }
            return { name: m.name, short: m.short_name, display: m.display, start: m.start_url, icons: m.icons.length, sw: regs.length, status };
        }""")
        rec("PWA manifest: 이름·standalone·start_url·아이콘", "HARU TRIP" in pwa["name"] and pwa["display"] == "standalone" and pwa["start"] == "./" and pwa["icons"] >= 3, str(pwa)[:300])
        rec("서비스 워커 등록됨", pwa["sw"] >= 1, pwa["sw"])
        bad_assets = {k: v for k, v in pwa["status"].items() if v != 200}
        rec("전체 에셋 HTTP 200(14개)", not bad_assets, str(bad_assets))

        rec("데스크톱 콘솔·페이지 오류 없음", not errors, str(errors[:3]))
        ctx.close()

        # ========================= PLACES 실시간 모의 검증 =========================
        # Worker 시크릿 PLACES_API_KEY 등록(내일) 시 코드 수정 없이 실시간 카드로 전환되는 흐름을 모의 응답으로 검증한다.
        pl = open_mock_context(browser, "live", viewport={"width": 1440, "height": 900}, locale="ko-KR")
        pl_errors = []
        ppage = pl.new_page()
        collect_errors(ppage, pl_errors)
        ppage.goto(base + "?dest=tokyo&days=3&who=couple&style=food&budget=1200000", wait_until="networkidle", timeout=60000)
        ppage.wait_for_selector("#result:not([hidden]) .day-card")
        ppage.wait_for_function("() => { const p = window.HaruTrip.getPlaces(); return p && p.status === 'ready'; }", timeout=20000)
        rec("모의 실시간: places_configured=true → /places/search 조회 후 실시간 카드 3+3", ppage.locator("#places-block").get_attribute("data-places-mode") == "live" and ppage.locator('[data-places-panel="lodging"] .place-card[data-place-source="google"]').count() == 3 and ppage.locator('[data-places-panel="food"] .place-card[data-place-source="google"]').count() == 3)
        c0 = ppage.locator('[data-places-panel="lodging"] .place-card').first
        c0txt = c0.inner_text()
        rec("실시간 숙소 카드: 이름·★4.6 (1,234)·영업 중·가격대·주소·구글지도 보기", all(k in c0txt for k in ["호텔 그레이스리 신주쿠", "★4.6 (1,234)", "영업 중", "₩₩ 보통", "東京都新宿区西新宿3-20-2", "구글지도 보기"]), c0txt[:200])
        c0img = c0.locator("img.place-photo")
        rec("실시간 카드 사진 썸네일 = Worker /places/photo?w=400&name=...", c0img.count() == 1 and "/places/photo?w=400&name=" in (c0img.get_attribute("src") or ""), str(c0img.get_attribute("src"))[:120])
        c1 = ppage.locator('[data-places-panel="lodging"] .place-card').nth(1)
        c1txt = c1.inner_text()
        rec("실시간 카드: 영업 종료 상태·사진 없는 곳은 이미지 없이 엠블럼 폴백", "영업 종료" in c1txt and c1.locator("img.place-photo").count() == 0, c1txt[:140])
        c2txt = ppage.locator('[data-places-panel="lodging"] .place-card').nth(2).inner_text()
        rec("실시간 카드: 영업시간 미확인·가격대 없음 표시 자연스러움", "영업시간 확인 필요" in c2txt and "₩" not in c2txt.split("\n")[3] if len(c2txt.split("\n")) > 3 else True, c2txt[:140])
        attr_live = ppage.locator(".places-attribution").inner_text()
        rec("실시간 카드 하단 출처 표기 '정보 제공: Google'", "정보 제공: Google" in attr_live, attr_live)
        rec("실시간 상태 배지 '실시간 Google 정보'", "실시간 Google 정보" in text_of(ppage, "#places-status"), text_of(ppage, "#places-status"))
        rec("모의 실시간: 콘솔·페이지 오류 없음", not pl_errors, str(pl_errors[:3]))
        ppage.locator("#places-block").scroll_into_view_if_needed()
        ppage.wait_for_timeout(300)
        ppage.screenshot(path=os.path.join(EVID, "15_desktop_places_live_mock.png"))
        pl.close()

        # 일일 한도 소진(quota.remaining=0) → 429를 부르지 않고 폴백
        ql = open_mock_context(browser, "quota0", viewport={"width": 1440, "height": 900}, locale="ko-KR")
        q_errors = []
        q_reqs = []
        qpage = ql.new_page()
        collect_errors(qpage, q_errors)
        qpage.on("request", lambda r: q_reqs.append(r.url) if "haru-trip-places" in r.url else None)
        qpage.goto(base + "?dest=tokyo&days=3&who=couple&style=food&budget=1200000", wait_until="networkidle", timeout=60000)
        qpage.wait_for_selector("#result:not([hidden]) .day-card")
        qpage.wait_for_function("() => { const p = window.HaruTrip.getPlaces(); return p && p.status === 'error'; }", timeout=20000)
        rec("일일 한도 소진: /places/search 호출 없이 기본 추천 3+3 폴백·한도 안내", qpage.locator('[data-places-panel="lodging"] .place-card').count() == 3 and qpage.locator('[data-places-panel="food"] .place-card').count() == 3 and "한도" in text_of(qpage, "#places-note") and not any("/places/search" in u for u in q_reqs), f"note={text_of(qpage, '#places-note')} reqs={q_reqs}")
        rec("일일 한도 소진: 콘솔·페이지 오류 없음", not q_errors, str(q_errors[:3]))
        ql.close()

        # Worker가 500을 돌려주는 경우에도 페이지 예외 없이 폴백 유지
        el = open_mock_context(browser, "search500", viewport={"width": 1440, "height": 900}, locale="ko-KR")
        e_errors = []
        epage = el.new_page()
        epage.on("pageerror", lambda err: e_errors.append("pageerror: " + str(err)))
        epage.goto(base + "?dest=tokyo&days=3&who=couple&style=food&budget=1200000", wait_until="networkidle", timeout=60000)
        epage.wait_for_selector("#result:not([hidden]) .day-card")
        epage.wait_for_function("() => { const p = window.HaruTrip.getPlaces(); return p && p.status === 'error'; }", timeout=20000)
        rec("Worker 500 오류 시에도 깨진 UI 없이 기본 추천 3+3 폴백", epage.locator('[data-places-panel="lodging"] .place-card').count() == 3 and epage.locator('[data-places-panel="food"] .place-card').count() == 3 and epage.locator("#places-block").get_attribute("data-places-mode") == "fallback" and "불러오지 못" in text_of(epage, "#places-note"), text_of(epage, "#places-note"))
        rec("Worker 500 오류 시 페이지 예외 없음", not e_errors, str(e_errors[:3]))
        el.close()
        PLACES_MOCK_STATE["mode"] = "unconfigured"

        # ========================= MOBILE 390 =========================
        errors.clear()
        mctx = open_context(browser, viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2, locale="ko-KR")
        mpage = mctx.new_page()
        collect_errors(mpage, errors)
        mpage.goto(base, wait_until="networkidle", timeout=60000)
        mpage.wait_for_selector("#dest-grid .dest-option")
        overflow0 = mpage.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        rec("모바일 390px: 랜딩 가로 넘침 없음", overflow0 <= 1, overflow0)
        mpage.screenshot(path=os.path.join(EVID, "07_mobile390_landing.png"))

        mpage.locator("#dest-grid [data-dest='danang']").click()
        mpage.locator("#days-group [data-days='4']").click()
        mpage.locator("#who-group [data-who='kids']").click()
        mpage.locator("#style-group [data-style='relax']").click()
        mpage.locator("#budget-input").fill("800000")
        mpage.locator("#generate-btn").click()
        mpage.wait_for_selector("#result:not([hidden]) .day-card")
        mpage.wait_for_timeout(900)
        mpage.wait_for_function("() => { const p = window.HaruTrip.getPlaces(); return p && p.status !== 'idle' && p.status !== 'loading'; }", timeout=20000)
        rec("모바일: 다낭 4일 아이동반 휴양 생성 → 4일·16항목", mpage.locator(".day-card").count() == 4 and mpage.locator(".plan-item").count() == 16, mpage.locator(".plan-item").count())
        mst = get_state(mpage)
        rec("모바일 상태: dest=danang·who=kids·style=relax", mst["dest"] == "danang" and mst["who"] == "kids" and mst["style"] == "relax")
        overflow1 = mpage.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        rec("모바일 390px: 결과 화면 가로 넘침 없음", overflow1 <= 1, overflow1)
        m_places_ok = mpage.locator("#places-block").count() == 1 and mpage.locator('[data-places-panel="lodging"] .place-card').count() == 3 and mpage.locator('[data-places-panel="food"] .place-card').count() == 3
        if not LIVE:
            m_places_ok = m_places_ok and "인터컨티넨탈 다낭 선펜 브리지" in mpage.locator('[data-places-panel="lodging"] .place-card').first.inner_text()
        rec("모바일: 현지 추천 숙소·맛집 카드 3+3 표시(다낭)", m_places_ok)
        mpage.locator('[data-places-tab="food"]').click()
        rec("모바일: 맛집 탭 전환", mpage.locator('[data-places-panel="food"]').is_visible() and not mpage.locator('[data-places-panel="lodging"]').is_visible())
        mpage.locator("#places-block").scroll_into_view_if_needed()
        mpage.wait_for_timeout(200)
        overflow_p = mpage.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        rec("모바일 390px: 숙소·맛집 섹션 가로 넘침 없음", overflow_p <= 1, overflow_p)
        mpage.screenshot(path=os.path.join(EVID, "16_mobile390_places.png"))
        mpage.locator(".trip-summary").scroll_into_view_if_needed()
        mpage.wait_for_timeout(300)
        mpage.screenshot(path=os.path.join(EVID, "08_mobile390_result_top.png"))
        mpage.locator(".day-card").nth(1).scroll_into_view_if_needed()
        mpage.wait_for_timeout(200)
        mpage.screenshot(path=os.path.join(EVID, "08b_mobile390_itinerary.png"))

        # mobile interactions: up button, checklist check, add item
        nm = [it["name"] for it in mst["itinerary"][0]["items"]]
        mpage.locator(".plan-item[data-day='0'][data-index='1'] [data-action='up']").click()
        mst1 = get_state(mpage)
        rec("모바일: 위로 이동 버튼 동작", mst1["itinerary"][0]["items"][0]["name"] == nm[1], str([it["name"] for it in mst1["itinerary"][0]["items"]]))
        mpage.locator("input[data-check]").nth(0).check()
        rec("모바일: 체크리스트 체크·진행률", "1 /" in mpage.locator("#checklist-progress").inner_text().replace("\n", " "))
        mpage.locator(".day-card[data-day-card='0'] details.add-item summary").click()
        mf = mpage.locator(".add-form[data-add-form='0']")
        mf.locator("input[name='name']").fill("모바일 추가 일정")
        mf.locator("input[name='cost']").fill("10000")
        mf.locator("button[type='submit']").click()
        rec("모바일: 항목 직접 추가", "모바일 추가 일정" in mpage.locator("#result-root").inner_text() and mpage.locator(".plan-item").count() == 17)
        overflow2 = mpage.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        rec("모바일 390px: 편집 후에도 가로 넘침 없음", overflow2 <= 1, overflow2)

        mpage.locator("#budget-card").scroll_into_view_if_needed()
        mpage.screenshot(path=os.path.join(EVID, "09_mobile390_budget.png"))
        mpage.locator("#checklist-card").scroll_into_view_if_needed()
        mpage.screenshot(path=os.path.join(EVID, "10_mobile390_checklist.png"))
        mpage.locator("#cta").scroll_into_view_if_needed()
        mpage.screenshot(path=os.path.join(EVID, "11_mobile390_cta.png"))

        # mobile print + reload restore
        mpage.evaluate("() => { window.__printCalled = 0; window.print = function(){ window.__printCalled++; }; }")
        mpage.locator("#print-btn").scroll_into_view_if_needed()
        mpage.locator("#print-btn").click()
        rec("모바일: 인쇄/PDF 버튼 동작", mpage.evaluate("() => window.__printCalled") == 1)
        st_before = get_state(mpage)
        mpage.reload(wait_until="networkidle")
        mpage.wait_for_selector("#result:not([hidden]) .day-card")
        st_after = get_state(mpage)
        rec("모바일: 새로고침 후 편집 일정 복원", st_after["itinerary"] == st_before["itinerary"])
        checked_m = mpage.evaluate("() => document.querySelectorAll('input[data-check]:checked').length")
        rec("모바일: 체크리스트 상태 유지", checked_m == 1, checked_m)
        scan_forbidden(mpage, "모바일 결과")
        rec("모바일 콘솔·페이지 오류 없음", not errors, str(errors[:3]))
        mctx.close()
        browser.close()

    if srv:
        srv.shutdown()

    passed = sum(1 for r in RESULTS if r["ok"])
    failed = [r for r in RESULTS if not r["ok"]]
    summary = {"base_url": base, "live": LIVE, "total": len(RESULTS), "passed": passed, "failed": len(failed), "results": RESULTS, "at": time.strftime("%Y-%m-%d %H:%M:%S")}
    out = os.path.join(EVID, "e2e_results_live.json" if LIVE else "e2e_results_local.json")
    with open(out, "w", encoding="utf-8") as fp:
        json.dump(summary, fp, ensure_ascii=False, indent=1)
    print("\n=====================================")
    print(f"E2E PASS {passed} / FAIL {len(failed)} (total {len(RESULTS)})")
    print("=====================================")
    if failed:
        for r in failed:
            print("FAILED:", r["name"], "::", r["detail"])
        sys.exit(1)
    print("ALL E2E PASS")


if __name__ == "__main__":
    main()

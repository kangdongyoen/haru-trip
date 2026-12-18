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
    if re.search(r"루센트|명성|LUCENT", body, re.I):
        bad.append("brand")
    rec(f"금지 표기 0건({where})", not bad, str(bad))
    return not bad


def collect_errors(page, store):
    page.on("pageerror", lambda err: store.append("pageerror: " + str(err)))
    page.on("console", lambda msg: store.append("console: " + msg.text) if msg.type == "error" else None)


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
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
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
        rec("도시 선택 카드 6개", page.locator("#dest-grid .dest-option").count() == 6, page.locator("#dest-grid .dest-option").count())
        rec("인기 도시 카드 6개", page.locator("#destination-cards .dest-card").count() == 6)
        distinct_names = page.locator("#dest-grid .dest-name").all_inner_texts()
        rec("도시 프리셋(도쿄·오사카·다낭·제주·방콕·파리)",
            distinct_names == ["도쿄", "오사카", "다낭", "제주", "방콕", "파리"], str(distinct_names))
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
        rec("상태: dest=tokyo·days=4·who=couple·style=food·budget=1200000",
            st["dest"] == "tokyo" and st["days"] == 4 and st["who"] == "couple" and st["style"] == "food" and st["budget"] == 1200000, str({k: st[k] for k in ("dest", "days", "who", "style", "budget")}))
        rec("URL 파라미터 반영(?dest=tokyo&days=4...)", "dest=tokyo" in page.url and "days=4" in page.url and "who=couple" in page.url and "style=food" in page.url, page.url)
        page.locator(".trip-summary").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(EVID, "04_desktop_result_top.png"))
        page.locator(".day-card").nth(1).scroll_into_view_if_needed()
        page.wait_for_timeout(200)
        page.screenshot(path=os.path.join(EVID, "04b_desktop_itinerary.png"))
        scan_forbidden(page, "데스크톱 결과")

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

        fresh = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        fpage = fresh.new_page()
        fpage.goto(shared_url, wait_until="networkidle", timeout=60000)
        fpage.wait_for_selector("#result:not([hidden]) .day-card")
        fresh_state = get_state(fpage)
        rec("새 브라우저(다른 기기 가정)에서 공유 URL 열어 같은 편집 일정 복원", fresh_state["itinerary"] == before_reload_state["itinerary"] and fresh_state["edited"] is True)
        rec("공유 URL 복원 시 요약·경비 동일", "테스트 추가 일정" in fpage.locator("#result-root").inner_text() and fpage.locator("#budget-per-person").inner_text().strip() == krw(before_reload_budget["perPerson"]))
        fresh.close()

        # 12. short URL auto-generate (no p)
        short = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        spage = short.new_page()
        spage.goto(base + "?dest=osaka&days=3&who=couple&style=activity&budget=1000000", wait_until="networkidle", timeout=60000)
        spage.wait_for_selector("#result:not([hidden]) .day-card")
        sst = get_state(spage)
        rec("짧은 URL(?dest=osaka&days=3&who=couple&style=activity) 자동 일정 생성", sst["dest"] == "osaka" and sst["days"] == 3 and spage.locator(".day-card").count() == 3 and sst["who"] == "couple" and sst["style"] == "activity", str({k: sst[k] for k in ("dest", "days", "who", "style", "budget")}))
        short.close()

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
            const assets = ['index.html','css/style.css','js/config.js','js/data-cities.js','js/planner.js','js/app.js','manifest.webmanifest','sw.js','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png','icons/favicon.svg'];
            const status = {};
            for (const a of assets) { try { const r = await fetch(a, {cache:'no-store'}); status[a] = r.status; } catch (e) { status[a] = 'ERR'; } }
            return { name: m.name, short: m.short_name, display: m.display, start: m.start_url, icons: m.icons.length, sw: regs.length, status };
        }""")
        rec("PWA manifest: 이름·standalone·start_url·아이콘", "HARU TRIP" in pwa["name"] and pwa["display"] == "standalone" and pwa["start"] == "./" and pwa["icons"] >= 3, str(pwa)[:300])
        rec("서비스 워커 등록됨", pwa["sw"] >= 1, pwa["sw"])
        bad_assets = {k: v for k, v in pwa["status"].items() if v != 200}
        rec("전체 에셋 HTTP 200(13개)", not bad_assets, str(bad_assets))

        rec("데스크톱 콘솔·페이지 오류 없음", not errors, str(errors[:3]))
        ctx.close()

        # ========================= MOBILE 390 =========================
        errors.clear()
        mctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2, locale="ko-KR")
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
        rec("모바일: 다낭 4일 아이동반 휴양 생성 → 4일·16항목", mpage.locator(".day-card").count() == 4 and mpage.locator(".plan-item").count() == 16, mpage.locator(".plan-item").count())
        mst = get_state(mpage)
        rec("모바일 상태: dest=danang·who=kids·style=relax", mst["dest"] == "danang" and mst["who"] == "kids" and mst["style"] == "relax")
        overflow1 = mpage.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        rec("모바일 390px: 결과 화면 가로 넘침 없음", overflow1 <= 1, overflow1)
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

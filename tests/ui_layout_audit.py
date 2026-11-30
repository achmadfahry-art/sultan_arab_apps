"""Playwright UI Layout, Overflow, and Console Audit Gate.

Checks Mobile (390x844) and Desktop (1440x900) viewports for:
1. Horizontal page overflow (scrollWidth > innerWidth)
2. Card / stacked-row child overflow (badges, buttons, inputs sticking out)
3. Uncaught JS page errors or console errors

Usage:
  python tests/ui_layout_audit.py
  python tests/ui_layout_audit.py --url https://absen.sultanarab.store --user OWNER --pass SECRET
  python tests/ui_layout_audit.py --url https://sultanarab.id --routes "/,/shop/,/cart/"
"""

import argparse
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

CHECK_LAYOUT_JS = """
() => {
  const issues = [];
  const docW = document.documentElement.scrollWidth;
  const winW = window.innerWidth;
  if (docW > winW + 2) {
    issues.push(`Page horizontal overflow: scrollWidth=${docW} > innerWidth=${winW}`);
  }

  const containers = document.querySelectorAll('.card, .table-stack tr, .sa-home-mgmt-section, .sa-clock-dial-card');
  containers.forEach((box, idx) => {
    const style = window.getComputedStyle(box);
    if (style.display === 'none' || style.visibility === 'hidden') return;
    const bRect = box.getBoundingClientRect();
    if (bRect.width === 0 || bRect.height === 0) return;

    const children = box.querySelectorAll('.badge, .btn, input, select, .sa-recent-row');
    children.forEach((el) => {
      const es = window.getComputedStyle(el);
      if (es.display === 'none' || es.visibility === 'hidden') return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      if (r.right > bRect.right + 3 || r.left < bRect.left - 3) {
        const label = (el.innerText || el.className || el.tagName).trim().slice(0, 40);
        issues.push(`Overflow in container[${idx}]: "${label}" (el ${Math.round(r.left)}..${Math.round(r.right)} vs box ${Math.round(bRect.left)}..${Math.round(bRect.right)})`);
      }
    });
  });

  return issues;
}
"""


def run_audit(url: str, routes: list[str], username: str | None, password: str | None, screenshot_dir: str | None) -> int:
    viewports = [
        {"name": "mobile", "width": 390, "height": 844, "is_mobile": True},
        {"name": "desktop", "width": 1440, "height": 900, "is_mobile": False},
    ]
    all_failures: list[str] = []

    if screenshot_dir:
        Path(screenshot_dir).mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(headless=True, channel="chrome")
        except Exception:
            browser = p.chromium.launch(headless=True)
        for vp in viewports:
            context = browser.new_context(
                viewport={"width": vp["width"], "height": vp["height"]},
                is_mobile=vp["is_mobile"],
            )
            page = context.new_page()
            console_errors: list[str] = []
            page.on("pageerror", lambda err: console_errors.append(f"pageerror: {err}"))
            def _on_console(msg):
                if msg.type != "error":
                    return
                if not username and "status of 401" in msg.text:
                    return
                console_errors.append(f"console.error: {msg.text}")
            page.on("console", _on_console)

            page.goto(url, wait_until="networkidle", timeout=30000)

            if username and password:
                user_input = page.locator("#login-username, input[name='username']").first
                pass_input = page.locator("#login-password, input[type='password']").first
                if user_input.count() > 0 and pass_input.count() > 0:
                    user_input.fill(username)
                    pass_input.fill(password)
                    page.locator("#form-login button[type='submit'], button[type='submit']").first.click()
                    page.wait_for_timeout(1500)

            for route in routes:
                if route.startswith("#"):
                    page.evaluate(f"window.location.hash = '{route}'")
                    page.wait_for_timeout(900)
                else:
                    target = url.rstrip("/") + route
                    page.goto(target, wait_until="networkidle", timeout=30000)
                    page.wait_for_timeout(500)

                issues = page.evaluate(CHECK_LAYOUT_JS)
                tag = f"{vp['name']}:{route}"
                if issues:
                    for item in issues:
                        all_failures.append(f"[{tag}] {item}")
                else:
                    print(f"PASS [{tag}] 0 layout/overflow issues")

                if screenshot_dir:
                    safe_name = route.strip("/#") or "root"
                    safe_name = safe_name.replace("/", "_")
                    page.screenshot(path=str(Path(screenshot_dir) / f"{vp['name']}_{safe_name}.png"), full_page=True)

            if console_errors:
                for err in console_errors:
                    all_failures.append(f"[{vp['name']}] {err}")

            context.close()
        browser.close()

    if all_failures:
        print("\nFAILURES DETECTED:")
        for f in all_failures:
            print(" -", f)
        return 1

    print("\nALL UI LAYOUT CHECKS PASSED.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Playwright UI Layout & Overflow Audit")
    parser.add_argument("--url", default=os.environ.get("AUDIT_URL", "https://absen.sultanarab.store"))
    parser.add_argument("--routes", default="#home,#history,#payslips,#management")
    parser.add_argument("--user", default=os.environ.get("AUDIT_USER"))
    parser.add_argument("--password", default=os.environ.get("AUDIT_PASS"))
    parser.add_argument("--screenshots", default=None)
    args = parser.parse_args()

    routes = [r.strip() for r in args.routes.split(",") if r.strip()]
    if not args.user or not args.password:
        routes = [r for r in routes if not r.startswith("#")] or ["/"]

    return run_audit(args.url, routes, args.user, args.password, args.screenshots)


if __name__ == "__main__":
    sys.exit(main())

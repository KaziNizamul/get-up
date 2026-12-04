import json, os, sys, time
from playwright.sync_api import sync_playwright

# Override with env vars: GETUP_WEB_URL (running `pnpm web` server), GETUP_SHOTS_DIR (output folder), CHROME_PATH.
BASE = os.environ.get("GETUP_WEB_URL", "http://localhost:8099")
OUT = os.environ.get("GETUP_SHOTS_DIR", "shots")
os.makedirs(OUT, exist_ok=True)
alarm = {
  "id": "a1", "who": "dad", "label": "Dad", "bedtime": {"h": 22, "m": 0}, "wake": {"h": 6, "m": 30},
  "escalation": ["sweet", "firm", "angry"], "takes": {}, "presetId": "june", "presetChosen": False,
  "enabled": True, "configured": True, "notificationIds": [], "createdAt": 1,
}
state = {"onboarded": True, "alarms": [alarm], "lastComeback": None}
draft = dict(alarm, id="d1", configured=False, enabled=False)
state_onb = {"onboarded": False, "alarms": [draft], "lastComeback": None}

def ctx(b, st, reduce=False):
    c = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=3,
                      reduced_motion="reduce" if reduce else "no-preference")
    c.add_init_script(f"if(!sessionStorage.getItem('seeded')){{localStorage.setItem('getup:state:v1', {json.dumps(json.dumps(st))});sessionStorage.setItem('seeded','1')}}")
    return c

logs = []
def page(c):
    p = c.new_page()
    p.on("console", lambda m: logs.append(f"[{m.type}] {m.text}") if m.type in ("error", "warning") else None)
    p.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
    return p

which = sys.argv[1:] or ["all"]
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get("CHROME_PATH", "/usr/bin/google-chrome"), args=["--autoplay-policy=no-user-gesture-required"])
    # onboarding + preset sheet
    c = ctx(b, state_onb); p = page(c)
    p.goto(f"{BASE}/onboarding"); p.wait_for_timeout(2500)
    p.screenshot(path=f"{OUT}/01-onboarding.png")
    p.get_by_text("No one around? Use a preset").click(); p.wait_for_timeout(1200)
    p.screenshot(path=f"{OUT}/08-preset-sheet.png")
    p.get_by_label("Preview Sprout").click(); p.wait_for_timeout(900)
    p.screenshot(path=f"{OUT}/08b-preset-sheet-previewing.png")
    p.get_by_text("Cal", exact=True).click(); p.wait_for_timeout(300)
    p.get_by_label("Use Cal’s voice").click(); p.wait_for_timeout(1000)
    p.screenshot(path=f"{OUT}/01b-onboarding-preset-cal.png")
    p.get_by_text("Set the alarm →").click(); p.wait_for_timeout(1500)
    p.screenshot(path=f"{OUT}/02-alarm-setup.png")
    p.get_by_text("Save", exact=True).click(); p.wait_for_timeout(1500)
    p.screenshot(path=f"{OUT}/09-home-dev-tools.png")
    c.close()
    # ringing + snoozes
    for reduce in (False, True):
        c = ctx(b, state, reduce); p = page(c)
        for s in range(4):
            p.goto(f"{BASE}/ring?alarmId=a1&snooze={s}"); p.wait_for_timeout(2200)
            name = ["03-ringing", "04-snooze-1", "05-snooze-2", "06-snooze-3"][s]
            p.screenshot(path=f"{OUT}/{name}{'-reduce-motion' if reduce else ''}.png")
        c.close()
    # snooze flow: ring -> snooze -> snoozed view -> dev ring again (stage 1) -> comeback differs
    c = ctx(b, state); p = page(c)
    p.goto(f"{BASE}/ring?alarmId=a1&snooze=0"); p.wait_for_timeout(1500)
    p.get_by_role("button", name="Snooze", exact=True).click(); p.wait_for_timeout(800)
    p.screenshot(path=f"{OUT}/10-snoozed.png")
    labels = []
    for i in range(3):
        p.get_by_text("DEV: ring again now").click(); p.wait_for_timeout(900)
        btn = p.get_by_label("Stop alarm")
        labels.append(btn.inner_text().replace("\n", " "))
        if i < 2:
            p.get_by_role("button", name="Snooze", exact=True).click(); p.wait_for_timeout(600)
    p.screenshot(path=f"{OUT}/11-flow-snooze-3.png")
    print("dismiss labels seen:", labels)
    c.close()
    b.close()
print("\n".join(sorted(set(logs)))[:4000])

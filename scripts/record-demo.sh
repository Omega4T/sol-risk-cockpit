#!/usr/bin/env bash
# Record a silent screencast of the cockpit's dev routes for the hackathon demo.
# Runs Patchright Chromium under Xvfb and captures the display with ffmpeg.
set -euo pipefail

OUT=${1:-docs/demo-long-tail.mp4}
DISPLAY_NUM=:77
W=1280
H=720
BASE=${BASE_URL:-http://localhost:3128}
WALLET=${WALLET:-5tzFkiKscXHK5ZXCGbXZxdw7gTjjD1mBwuoFbhUvuAi9}
VENV=${VENV:-$HOME/.venvs/stealth}

mkdir -p "$(dirname "$OUT")"
Xvfb "$DISPLAY_NUM" -screen 0 "${W}x${H}x24" >/dev/null 2>&1 &
XPID=$!
sleep 2
trap 'kill $XPID $FFPID $SPID 2>/dev/null || true' EXIT

export DISPLAY=$DISPLAY_NUM
ffmpeg -hide_banner -loglevel error -y -f x11grab -framerate 25 -video_size "${W}x${H}" \
  -i "$DISPLAY_NUM" -c:v libx264 -pix_fmt yuv420p -preset veryfast "$OUT" &
FFPID=$!
sleep 2

"$VENV/bin/python" - "$BASE" "$WALLET" "$W" "$H" <<'PY' &
import sys, time
from patchright.sync_api import sync_playwright

base, wallet, w, h = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
pages = [
    (f"{base}/", 8),
    (f"{base}/dev-check?wallet={wallet}&limit=4", 16),
    (f"{base}/preview", 12),
]
with sync_playwright() as p:
    import json, os, tempfile
    profile = os.path.join(tempfile.gettempdir(), "longtail-demo-profile")
    prefs_dir = os.path.join(profile, "Default")
    os.makedirs(prefs_dir, exist_ok=True)
    with open(os.path.join(prefs_dir, "Preferences"), "w") as fh:
        json.dump({"translate": {"enabled": False}, "intl": {"accept_languages": "en-US,en"}}, fh)
    ctx = p.chromium.launch_persistent_context(
        profile,
        headless=False,
        viewport={"width": w, "height": h},
        args=[
            f"--window-size={w},{h}",
            "--disable-features=Translate,TranslateUI",
            "--lang=en-US",
        ],
    )
    page = ctx.pages[0] if ctx.pages else ctx.new_page()
    for url, dwell in pages:
        page.goto(url, wait_until="networkidle", timeout=90000)
        time.sleep(dwell)
    ctx.close()
PY
SPID=$!

wait $SPID
kill -INT $FFPID 2>/dev/null || true
wait $FFPID 2>/dev/null || true
echo "wrote $OUT"

#!/usr/bin/env python3
"""
Runs the mock-page tests in headless Chrome (or Edge).

    python tests/run.py            # all pages
    python tests/run.py sheets     # only pages whose path contains "sheets"

Serves the repository root on 127.0.0.1, opens each page under tests/site/ with
--dump-dom, and reads the PASS/FAIL lines the page writes into <pre id="out">.
The page paths mimic Google's URL shapes (/mail/u/1/, /spreadsheets/d/<id>/edit/) because
the extension reads the account and file id from location.pathname.
Exit code is non-zero if anything fails. Standard library only.
"""

import functools
import html
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# path under the server root (+ query/hash), extra virtual time in ms
PAGES = [
    ("tests/site/mail/u/1/", 15000),                                  # Gmail: thread, fetch, cache, states
    ("tests/site/mail/u/0/", 25000),                                  # Gmail: slow load, floating fallback
    ("tests/site/spreadsheets/d/1AbC_dEf-123/edit/?gid=0#gid=5", 15000),  # Sheets: links, ranges, gid
    ("tests/site/spreadsheets/d/ALIGN/edit/", 15000),                 # Sheets: alignment in a flex bar
    ("tests/site/spreadsheets/d/INLINE/edit/", 15000),                # Sheets: insertion must not move Google's icons
    ("tests/site/spreadsheets/d/ACCESS/edit/", 15000),                # Sheets: sharing-level toast colours
    ("tests/site/document/d/DOC1-aB_c/edit/?tab=t.k3x9p2", 15000),    # Docs: tab links, sharing toast
]


def find_browser() -> str:
    candidates = [os.environ.get("CHROME", "")]
    if sys.platform == "win32":
        for base in (os.environ.get("PROGRAMFILES", ""), os.environ.get("PROGRAMFILES(X86)", ""), os.environ.get("LOCALAPPDATA", "")):
            candidates += [
                os.path.join(base, "Google", "Chrome", "Application", "chrome.exe"),
                os.path.join(base, "Microsoft", "Edge", "Application", "msedge.exe"),
            ]
    elif sys.platform == "darwin":
        candidates += ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
    candidates += [shutil.which(n) or "" for n in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser")]
    for c in candidates:
        if c and os.path.isfile(c):
            return c
    sys.exit("Chrome/Edge not found. Set the CHROME environment variable to its path.")


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main() -> None:
    # Windows consoles default to a legacy code page; never crash on a non-ASCII character.
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    selected = [p for p in PAGES if not sys.argv[1:] or any(a in p[0] for a in sys.argv[1:])]
    browser = find_browser()
    server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    port = server.server_address[1]

    failures = 0
    with tempfile.TemporaryDirectory(prefix="wlc-tests-") as profile:
        for path, budget in selected:
            print(f"=== {path}")
            result = subprocess.run(
                [browser, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
                 f"--user-data-dir={profile}", "--window-size=1600,900", f"--virtual-time-budget={budget}",
                 "--dump-dom", f"http://127.0.0.1:{port}/{path}"],
                capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=120,
            )
            match = re.search(r'<pre id="out">(.*?)</pre>', result.stdout, re.S)
            if not match:
                print("  FAIL no output from page")
                failures += 1
                continue
            for line in html.unescape(match.group(1)).strip().splitlines():
                print(f"  {line}")
                failures += line.startswith("FAIL")

    server.shutdown()
    print(f"\n{'ALL PASSED' if not failures else f'{failures} FAILURE(S)'}")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()

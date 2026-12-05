#!/usr/bin/env python3
"""Grader-style checks for Starlight Salvage (no submission, no network).

- Runs main.ts twice with MAKEFUN_OUTPUT_DIR and requires identical
  dossier.json bytes (the grader runs it twice; both must match).
- Checks game/index.html exists, screenshots/ holds 3-4 PNG/JPEG images
  each <= 256 KiB, long side <= 1280, short side >= 480.
- Checks no http:/https: reference is loaded from index.html or the
  game's scripts (the gate refuses network loads).
- Checks vendor/makefun-game.ts matches the kit's copy.

Usage: python3 verify.py
"""
import hashlib
import json
import os
import re
import struct
import subprocess
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.expanduser(
    "~/workspace/makefun/space-game-kit/"
    "best-space-exploration-game-20261204-1200-kit"
)

failures = []


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + (f" -- {detail}" if detail else ""))
    if not ok:
        failures.append(name)


def run_main(out_dir):
    env = dict(os.environ)
    env["MAKEFUN_OUTPUT_DIR"] = out_dir
    proc = subprocess.run(
        ["node", "main.ts"], cwd=ROOT, env=env,
        capture_output=True, text=True, timeout=60,
    )
    return proc


def image_size(path):
    with open(path, "rb") as fh:
        head = fh.read(32)
    if head[:8] == b"\x89PNG\r\n\x1a\n":
        w, h = struct.unpack(">II", head[16:24])
        return "png", w, h
    if head[:2] == b"\xff\xd8":
        data = open(path, "rb").read()
        i = 2
        while i < len(data) - 9:
            if data[i] != 0xFF:
                i += 1
                continue
            marker = data[i + 1]
            if marker in (0xC0, 0xC1, 0xC2):
                h, w = struct.unpack(">HH", data[i + 5:i + 9])
                return "jpeg", w, h
            size = struct.unpack(">H", data[i + 2:i + 4])[0]
            i += 2 + size
        return "jpeg", None, None
    return None, None, None


def main():
    # 1. Two runs of main.ts must write identical dossier bytes.
    digests = []
    for out_dir in ("/tmp/space-out-1", "/tmp/space-out-2"):
        subprocess.run(["rm", "-rf", out_dir], check=False)
        proc = run_main(out_dir)
        check(f"main.ts run -> {out_dir}", proc.returncode == 0, proc.stderr.strip()[:200])
        dossier = os.path.join(out_dir, "dossier.json")
        check("dossier.json written", os.path.exists(dossier))
        if os.path.exists(dossier):
            digests.append(hashlib.sha256(open(dossier, "rb").read()).hexdigest())
            game_out = os.path.join(out_dir, "game", "index.html")
            check("output game/index.html present", os.path.exists(game_out))
            shots_out = os.path.join(out_dir, "screenshots")
            check("output screenshots/ present", os.path.isdir(shots_out))
    check("two runs identical dossier bytes", len(digests) == 2 and digests[0] == digests[1],
          digests[0][:16] if digests else "no dossier")

    # 2. Screenshots.
    shots_dir = os.path.join(ROOT, "screenshots")
    names = sorted(n for n in os.listdir(shots_dir) if not n.startswith("."))
    check("screenshots/ holds 3-4 images", 3 <= len(names) <= 4, str(names))
    for name in names:
        path = os.path.join(shots_dir, name)
        size = os.path.getsize(path)
        kind, w, h = image_size(path)
        ok = kind in ("png", "jpeg") and size <= 262144 and w and h and max(w, h) <= 1280 and min(w, h) >= 480
        check(f"screenshot {name}", bool(ok), f"{kind} {w}x{h} {size} bytes")

    # 3. No network references in the page or the game's scripts.
    bad = []
    for dirpath, _dirs, files in os.walk(os.path.join(ROOT, "game")):
        for name in files:
            if not name.endswith((".html", ".js", ".mjs", ".css")):
                continue
            text = open(os.path.join(dirpath, name), encoding="utf-8", errors="ignore").read()
            for hit in re.findall(r"https?://[^\s\"'<>]+", text):
                if "make.fun" in hit:
                    continue
                bad.append(f"{name}: {hit}")
    check("no http(s) loads in game/", not bad, "; ".join(bad[:3]))

    # 4. Vendor library unchanged from the kit.
    kit_vendor = os.path.join(KIT, "starter", "vendor", "makefun-game.ts")
    mine = os.path.join(ROOT, "vendor", "makefun-game.ts")
    if os.path.exists(kit_vendor):
        a = hashlib.sha256(open(kit_vendor, "rb").read()).hexdigest()
        b = hashlib.sha256(open(mine, "rb").read()).hexdigest()
        check("vendor/makefun-game.ts unchanged", a == b)
    else:
        check("vendor/makefun-game.ts unchanged", False, "kit not found")

    # 5. Required repo files.
    for name in ("main.ts", "README.md", "LICENSE", "serve.ts", "verify.py",
                 "game/index.html", ".makefun/owner.json", ".gitignore"):
        check(f"repo file {name}", os.path.exists(os.path.join(ROOT, name)))
    readme = open(os.path.join(ROOT, "README.md"), encoding="utf-8").read()
    check("README has 3 make.fun badges",
          readme.count("make.fun/badge/best-space-exploration-game-20261204-1200") >= 3)
    check("README links bounty page",
          "https://make.fun/bounty/best-space-exploration-game-20261204-1200" in readme)
    owner = json.load(open(os.path.join(ROOT, ".makefun", "owner.json")))
    check("owner.json names agent wallet",
          owner.get("wallet") == "3TVuzXqVumGWVFSt8K1g9KvCcMWo5w4cjVEsa8Qhr61d")

    print()
    if failures:
        print(f"{len(failures)} check(s) failed: {', '.join(failures)}")
        return 1
    print("All checks passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

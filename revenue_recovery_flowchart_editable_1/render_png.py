#!/usr/bin/env python3
"""
Turns revenue_recovery_engine_flowchart.svg into a PNG (and JPG) you can
open, share, or drop into a slide deck.

Usage:
    python3 render_png.py

Requires one of the following to already be installed on your machine:
    - wkhtmltoimage + ImageMagick's "convert"   (what this script uses first)
    - rsvg-convert                              (used as a fallback)
    - Inkscape                                  (used as a second fallback)

If none of these are installed, you can still open the .svg file with
any browser and use "Print to PDF" / a screenshot, or paste it into any
free online SVG-to-PNG converter — the .svg file itself is 100% standard
and does not depend on this script.
"""

import shutil
import subprocess
import sys

SVG = "revenue_recovery_engine_flowchart.svg"
PNG = "revenue_recovery_engine_flowchart.png"
JPG = "revenue_recovery_engine_flowchart.jpg"


def sh(cmd):
    print("  $", " ".join(cmd))
    subprocess.run(cmd, check=True)


def try_wkhtmltoimage():
    if not (shutil.which("wkhtmltoimage") and shutil.which("convert")):
        return False
    html = "_render_tmp.html"
    with open(SVG) as f:
        svg = f.read()
    with open(html, "w") as f:
        f.write(f"<!doctype html><html><head><meta charset='utf-8'>"
                 f"<style>body{{margin:0;padding:0;background:#fff;}}</style>"
                 f"</head><body>{svg}</body></html>")
    sh(["wkhtmltoimage", "--width", "2400", html, PNG])
    sh(["convert", PNG, "-strip", "-depth", "8", PNG])
    sh(["convert", PNG, "-background", "white", "-flatten", "-quality", "92", JPG])
    return True


def try_rsvg_convert():
    if not shutil.which("rsvg-convert"):
        return False
    sh(["rsvg-convert", "-z", "2", "-o", PNG, SVG])
    if shutil.which("convert"):
        sh(["convert", PNG, "-background", "white", "-flatten", "-quality", "92", JPG])
    return True


def try_inkscape():
    if not shutil.which("inkscape"):
        return False
    sh(["inkscape", SVG, "--export-type=png", f"--export-filename={PNG}", "--export-dpi=150"])
    if shutil.which("convert"):
        sh(["convert", PNG, "-background", "white", "-flatten", "-quality", "92", JPG])
    return True


def main():
    for attempt in (try_wkhtmltoimage, try_rsvg_convert, try_inkscape):
        try:
            if attempt():
                print(f"\nDone. Wrote {PNG} and {JPG}.")
                return
        except subprocess.CalledProcessError as e:
            print(f"  (attempt failed: {e})")

    print("\nNo supported SVG-to-PNG tool was found on this machine.")
    print("Install one of: wkhtmltoimage + ImageMagick, rsvg-convert, or Inkscape.")
    print(f"In the meantime, you can open {SVG} directly in any web browser.")
    sys.exit(1)


if __name__ == "__main__":
    main()

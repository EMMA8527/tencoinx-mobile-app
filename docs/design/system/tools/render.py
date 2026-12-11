"""Render design-system previews to PNG with headless Chrome, in light and dark.

Usage:
  python3 render.py <path-to-project> [--out DIR] [--only Name ...] [--themes dark light]
                    [--scale 2] [--write-heights] [--list]  (themes: none | dark | light)

Each components/<Name>/preview.html is wrapped with tokens.css and bundle.css inlined, so the page needs no
network and no artifact host. Previews are fragments written for the artifact viewer, which injects these two
stylesheets itself. Every preview shows BOTH themes in its own data-theme containers; the --themes option only
sets the host page's theme (default none: nothing forced, as the artifact renders it).

  --write-heights  measures every preview's real height and writes tools/heights.json;
                   gen.py reads it and uses it as the card height in line 1 of each preview.
                   Re-run gen.py afterwards.
  --out            where the PNGs go (default: a "render" folder next to this script).

Needs Google Chrome at the macOS default path (override with CHROME=/path/to/chrome).
"""
import argparse
import html
import json
import os
import re
import subprocess
import sys
import tempfile

CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
HERE = os.path.dirname(os.path.abspath(__file__))
# Writes the page's real size into the DOM so --dump-dom can read it back.
MEASURE = ('<script>addEventListener("load",function(){var d=document.documentElement;'
           'd.setAttribute("data-h",Math.ceil(document.body.getBoundingClientRect().bottom));'
           'd.setAttribute("data-w",d.scrollWidth);});</script>')


def wrap(project, name, theme):
    base = f'{project}/components'
    src = open(f'{base}/{name}/preview.html').read()
    css = open(f'{project}/tokens.css').read() + '\n' + open(f'{base}/bundle.css').read()
    if theme != 'none':  # 'none' renders the preview exactly as the artifact host would: no theme forced
        src = src.replace('<html lang="en">', f'<html lang="en" data-theme="{theme}">', 1)
    return src.replace('</head>', f'<style>{css}</style>{MEASURE}</head>', 1)


def chrome(args, timeout=60):
    cmd = [CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
           '--no-default-browser-check', f'--user-data-dir={tempfile.mkdtemp(prefix="tcx-chrome-")}',
           '--force-color-profile=srgb'] + args
    return subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)


def measure(path, width):
    out = chrome([f'--window-size={width},800', '--virtual-time-budget=3000', '--dump-dom', f'file://{path}']).stdout
    h = re.search(r'data-h="(\d+)"', out)
    w = re.search(r'data-w="(\d+)"', out)
    if not h:
        raise RuntimeError(f'could not measure {path}')
    return int(h.group(1)), int(w.group(1))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('project')
    ap.add_argument('--out', default=os.path.join(HERE, 'render'))
    ap.add_argument('--only', nargs='*')
    ap.add_argument('--themes', nargs='*', default=['none'],
                    help='host theme: none (default, as the artifact renders it), dark or light. Every preview already shows both themes in its own containers.')
    ap.add_argument('--scale', type=float, default=1)
    ap.add_argument('--width', type=int, help='viewport width; default 560, or 1400 for wide stages')
    ap.add_argument('--write-heights', action='store_true')
    ap.add_argument('--list', action='store_true')
    a = ap.parse_args()
    project = os.path.abspath(a.project)
    names = sorted(d for d in os.listdir(f'{project}/components')
                   if os.path.exists(f'{project}/components/{d}/preview.html'))
    if a.list:
        print('\n'.join(names)); return
    if a.only:
        names = [n for n in names if n in a.only]
    os.makedirs(a.out, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix='tcx-render-')
    heights = {}
    for name in names:
        wide = 'tcx-stage--wide' in open(f'{project}/components/{name}/preview.html').read()
        width = a.width or (1400 if wide else 560)
        title = html.unescape(re.search(r'<title>(.*?)</title>', open(f'{project}/components/{name}/preview.html').read()).group(1))
        for theme in a.themes:
            page = f'{tmp}/{name}-{theme}.html'
            open(page, 'w').write(wrap(project, name, theme))
            h, w = measure(page, width)
            if a.write_heights and theme == a.themes[0]:
                heights[title] = h
            png = f'{a.out}/{name}.png' if theme == 'none' else f'{a.out}/{name}-{theme}.png'
            if not a.write_heights:
                chrome([f'--window-size={max(w, width)},{h}', f'--force-device-scale-factor={a.scale}',
                        f'--screenshot={png}', '--virtual-time-budget=3000', f'file://{page}'])
            print(f'{name:22} {theme:5} {max(w, width)}x{h}' + ('' if a.write_heights else f'  {png}'))
    if a.write_heights:
        json.dump(heights, open(f'{HERE}/heights.json', 'w'), indent=1, sort_keys=True)
        print(f'wrote {HERE}/heights.json ({len(heights)} previews)')


if __name__ == '__main__':
    sys.exit(main())

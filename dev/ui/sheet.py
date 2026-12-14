"""Contact sheet of an area's screenshots: python3 dev/ui/sheet.py <area> <out.png> [name filter] (needs Google Chrome)."""
import pathlib, subprocess, sys, tempfile
root = pathlib.Path(__file__).resolve().parents[2]
area, out = sys.argv[1], sys.argv[2]
only = sys.argv[3] if len(sys.argv) > 3 else ''
shots = [p for p in sorted((root / 'docs/design/screens/app' / area).glob('*.png')) if only in p.name]
cols = min(7, max(1, len(shots)))
W = 270
cells = ''.join(f'<figure style="margin:0"><figcaption>{p.stem}</figcaption><img src="file://{p}" width="{W}"></figure>' for p in shots)
html = f'<body style="margin:8px;background:#555;color:#fff;font:11px sans-serif"><div style="display:grid;grid-template-columns:repeat({cols},{W}px);gap:10px;align-items:start">{cells}</div>'
page = pathlib.Path(tempfile.mkdtemp()) / 'sheet.html'
page.write_text(html)
rows = -(-len(shots) // cols)
subprocess.run(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '--headless', '--disable-gpu', '--allow-file-access-from-files',
                f'--window-size={cols * (W + 10) + 16},{rows * 640 + 20}', f'--screenshot={out}', f'file://{page}'], stderr=subprocess.DEVNULL, check=True)
print(len(shots), 'shots')

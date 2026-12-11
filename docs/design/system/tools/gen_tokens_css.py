"""Regenerate tokens.css from tokens.json.  Usage: python3 gen_tokens_css.py <path-to-project>

tokens.json is the source of truth. Line 1 of tokens.css must stay the generated-from comment.
"""
import json, sys

P = sys.argv[1]
t = json.load(open(f'{P}/tokens.json'))
ALIAS = {'tabIconSelected': 'var(--tint)', 'headerBg': 'var(--background)'}


def theme_block(selector, theme, shadows):
    lines = [f'{selector} {{']
    for tok in t['color']['tokens']:
        n = tok['name']
        v = ALIAS.get(n, tok['value'][theme])
        lines.append(f'  --{n}: {v};')
    for s in t['shadow']['tokens']:
        lines.append(f'  --{s["name"]}: {s["value"][theme]};')
    lines.append('}')
    return '\n'.join(lines)


out = ['/* TENCOINX design system — generated from tokens.json */',
       theme_block(':root, [data-theme="dark"]', 'dark', None),
       theme_block('[data-theme="light"]', 'light', None),
       ':root {']
for group in ('spacing', 'radius', 'size'):
    for tok in t[group]['tokens']:
        out.append(f'  --{tok["name"]}: {tok["value"]};')
out.append(f'  --font-sans: {t["type"]["families"]["sans"]};')
out.append('}')
for g in t['type']['groups']:
    for s in g['styles']:
        ls = f' letter-spacing: {s["letterSpacing"]};' if 'letterSpacing' in s else ''
        out.append(f'.{s["name"]} {{ font-family: var(--font-sans); font-size: {s["fontSize"]}; line-height: {s["lineHeight"]}; font-weight: {s["fontWeight"]};{ls} }}')
open(f'{P}/tokens.css', 'w').write('\n'.join(out) + '\n')

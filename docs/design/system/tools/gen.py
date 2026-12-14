import os,sys,json,re
P=sys.argv[1]  # .../project
# Measured by render.py --write-heights; the artifact uses it as the card height.
H=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'heights.json'))) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)),'heights.json')) else {}
I={
'plus':'<path d="M5 12h14"/><path d="M12 5v14"/>','minus':'<path d="M5 12h14"/>',
'send':'<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
'download':'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
'convert':'<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
'shield':'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
'chev':'<path d="m9 18 6-6-6-6"/>','chevdown':'<path d="m6 9 6 6 6-6"/>',
'eye':'<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
'sun':'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
'bell':'<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
'check':'<path d="M20 6 9 17l-5-5"/>',
'pie':'<path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z"/><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/>',
'qr':'<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1"/>',
'home':'<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
'card':'<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
'wallet':'<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
'market':'<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
'out':'<path d="M7 7h10v10"/><path d="M7 17 17 7"/>','in':'<path d="M17 7 7 17"/><path d="M17 17H7V7"/>',
'del':'<path d="M10 5a2 2 0 0 0-1.344.519l-6.328 5.74a1 1 0 0 0 0 1.481l6.328 5.741A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z"/><path d="m12 9 6 6m0-6-6 6"/>',
'finger':'<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4M14 13.12c0 2.38 0 6.38-1 8.88M17.29 21.02c.12-.6.43-2.3.5-3.02M2 12a10 10 0 0 1 18-6M2 16h.01M21.8 16c.2-2 .131-5.354 0-6M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2M8.65 22c.21-.66.45-1.32.57-2M9 6.8a6 6 0 0 1 9 5.2v2"/>',
'wifioff':'<path d="M12 20h.01M8.5 16.429a5 5 0 0 1 7 0M5 12.859a10 10 0 0 1 5.17-2.69M19 12.859a10 10 0 0 0-2.007-1.523M2 8.82a15 15 0 0 1 4.177-2.643M22 8.82a15 15 0 0 0-11.288-3.764M2 2l20 20"/>',
'alert':'<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
'ok':'<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
'star':'<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
'search':'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
'filter':'<path d="M3 6h18"/><path d="M7 12h10"/><path d="M10 18h4"/>',
'back':'<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
'copy':'<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
'link':'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
'share':'<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" x2="12" y1="2" y2="15"/>',
'up':'<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
'dn':'<polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/>',
'spark':'<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>',
'clock':'<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
'pencil':'<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
'trash':'<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
'history':'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
'users':'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
'shieldcheck':'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
'coins':'<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
'hourglass':'<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',
'refresh':'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
'circlecheck':'<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
'circlex':'<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
'list':'<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>',
'chat':'<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
'sms':'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
'more':'<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
'eyeoff':'<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
'userplus':'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>',
'candle':'<path d="M9 5v4"/><rect width="4" height="6" x="7" y="9" rx="1"/><path d="M9 15v2"/><path d="M17 3v2"/><rect width="4" height="8" x="15" y="5" rx="1"/><path d="M17 13v3"/><path d="M3 3v16a2 2 0 0 0 2 2h16"/>',
'gift':'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
'lock':'<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
'mail':'<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
'phone':'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
'userround':'<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
'grid':'<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
'bookmarkplus':'<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/><line x1="12" x2="12" y1="7" y2="13"/><line x1="15" x2="9" y1="10" y2="10"/>',
'x':'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
'chevup':'<path d="m18 15-6-6-6 6"/>',
'headset':'<path d="M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Zm0 0a9 9 0 1 1 18 0m0 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z"/><path d="M21 16v2a4 4 0 0 1-4 4h-5"/>',
'percent':'<line x1="19" x2="5" y1="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
'layers':'<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
'infinity':'<path d="M6 16c5 0 7-8 12-8a4 4 0 0 1 0 8c-5 0-7-8-12-8a4 4 0 1 0 0 8"/>',
'inbox':'<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
}
def ic(n,size='',label=None):
    cls='tcx-icon'+(f' tcx-icon--{size}' if size else '')
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true">{I[n]}</svg>'
def spark_path(vals,w,h,pad=4):
    lo,hi=min(vals),max(vals); n=len(vals)
    pts=[(pad+(w-2*pad)*i/(n-1), pad+(h-2*pad)*(1-(v-lo)/(hi-lo or 1))) for i,v in enumerate(vals)]
    return pts,' '.join(('M' if i==0 else 'L')+f'{x:.1f} {y:.1f}' for i,(x,y) in enumerate(pts))
HERO=[12,13,12.5,14,13.2,15,14.6,16.5,15.8,17.2,18.5,18,20]
def hero_spark(uid='h'):
    pts,d=spark_path(HERO,150,64,5); lx,ly=pts[-1]
    return (f'<svg class="tcx-hero__spark" viewBox="0 0 150 64" aria-hidden="true"><defs><linearGradient id="g{uid}" x1="0" y1="0" x2="0" y2="1">'
            f'<stop offset="0" style="stop-color:var(--primary);stop-opacity:.35"/><stop offset="1" style="stop-color:var(--primary);stop-opacity:0"/></linearGradient></defs>'
            f'<path d="{d} L{lx:.1f} 64 L5 64 Z" fill="url(#g{uid})"/><path d="{d}" fill="none" style="stroke:var(--primary)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>'
            f'<circle cx="{lx:.1f}" cy="{ly:.1f}" r="3" style="fill:var(--primary)"/><circle cx="{lx:.1f}" cy="{ly:.1f}" r="7" style="fill:var(--primary)" opacity=".2"/></svg>')
def mini_spark(vals,up=True):
    _,d=spark_path(vals,124,28,2); c='var(--success)' if up else 'var(--danger)'
    return f'<svg class="tcx-coin__spark" viewBox="0 0 124 28" preserveAspectRatio="none" aria-hidden="true"><path d="{d}" fill="none" style="stroke:{c}" stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>'
_pn=[0]
def uniq(h):
    """Every themed copy of a fragment needs its own ids: url(#id) resolves to the first match in the page,
    and a gradient's stop-colour var() would otherwise be read in the first copy's theme."""
    _pn[0]+=1; sfx=f'-p{_pn[0]}'
    for i in set(re.findall(r'\bid="([^"]+)"',h)):
        for attr in ('id','for','aria-describedby'): h=h.replace(f'{attr}="{i}"',f'{attr}="{i}{sfx}"')
        h=h.replace(f'url(#{i})',f'url(#{i}{sfx})')
    return h
SIDE={'Coin table','Create account form','Referral code card','Payment card','Choice tile'}  # tall previews: dark and light side by side
def doc(group,height,title,body,wide=False,extra='',themed=True):
    """themed=True shows the fragment twice, in a data-theme=dark and a data-theme=light container, so the card
    shows both themes whatever theme the host is in. Screens build their own panels (themed=False)."""
    height=H.get(title,height)
    if themed:
        cls=' tcx-themes--side' if title in SIDE else ''
        st=f'tcx-stage{" tcx-stage--wide" if wide else ""}'
        body=''.join(f'<section class="tcx-themed" data-theme="{t}"><div class="caption tcx-secondary tcx-themelabel">{t.title()}</div><div class="{st}">{uniq(body)}</div></section>' for t in ('dark','light'))
        body=f'<div class="tcx-themes{cls}">{body}</div>'
        stage=''
    else: stage='<div class="tcx-stage tcx-stage--wide">'
    inner=body if themed else f'{stage}{body}</div>'
    return f'''<!-- @dsCard group="{group}" height={height} -->
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>{title}</title>{extra}</head>
<body>
{inner}
</body>
</html>
'''
C={}  # name -> (preview, readme)
up=lambda t:f'<span class="tcx-change tcx-change--up captionStrong" aria-label="up {t}">▲ {t}</span>'
down=lambda t:f'<span class="tcx-change tcx-change--down captionStrong" aria-label="down {t}">▼ {t}</span>'

BADGE=('<svg class="tcx-verifiedicon" viewBox="0 0 24 24" role="img" aria-label="Verified"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" '
       'style="fill:var(--tint);stroke:var(--tint)" stroke-width="1.5" stroke-linejoin="round"/><path d="m9 12 2 2 4-4" fill="none" style="stroke:var(--onPrimary)" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"/></svg>')
def header(state='verified',name='Emma Paul',user='emmapaul',copied=False):
    mark={'verified':BADGE,
          'review':'<span class="tcx-verified tcx-verified--review caption">Under review</span>',
          'unverified':f'<button class="tcx-verified tcx-verified--unverified caption tcx-press tcx-hit">Verify identity{ic("chev","12")}</button>'}[state]
    if user is None: line3=''
    elif copied: line3=f'<button class="tcx-header__user tcx-hit tcx-press" aria-label="Username copied"><span class="caption tcx-secondary">@{user}</span><span class="tcx-gold" style="display:grid">{ic("check","12")}</span></button>'
    else: line3=f'<button class="tcx-header__user tcx-hit tcx-press" aria-label="Copy username @{user}"><span class="caption tcx-secondary">@{user}</span><span class="tcx-secondary" style="display:grid">{ic("copy","12")}</span></button>'
    return f'''<header class="tcx-header">
  <div class="tcx-avatar headline" aria-hidden="true">{name[0]}</div>
  <div class="tcx-header__who"><div class="caption tcx-secondary">Welcome back,</div><div class="tcx-header__name"><span class="headline tcx-ellipsis">{name}</span>{mark}</div>{line3}</div>
  <button class="tcx-iconbtn tcx-press" aria-label="Switch to light theme">{ic("sun")}</button>
  <button class="tcx-iconbtn tcx-press" aria-label="Notifications, 3 unread">{ic("bell")}<span class="tcx-badge" aria-hidden="true">3</span></button>
</header>'''
C['Header']=(doc('Navigation',230,'Header',header()+'\n'+header('review',copied=True)+'\n'+header('unverified')+'\n'+header(user=None)+'\n'+header(name='Oluwaseun Adebayo-Williams',user='oluwaseun_adebayo')),
'''# Header

The home screen's top row: who is signed in, whether they are verified, and two utility buttons. Matches the reference (D-013).

**Provide:** the user's **full name**, their username (or none yet), the KYC state (`verified`, `review` or `unverified`), the unread notification count, and handlers for the theme toggle, notifications, copy and the KYC route.

**Anatomy**
- Avatar, then three lines, then two icon buttons.
  1. "Welcome back," in `caption` and `textSecondary`.
  2. The **full name** ("Emma Paul") in `headline`, directly followed by the verified mark: a 16pt BadgeCheck icon, filled with `tint`, the check inside it in `onPrimary`. It is an icon only, with no "Verified" text. It is a `role="img"` named "Verified". The name truncates with an ellipsis before it pushes the mark off the row; the mark never shrinks.
  3. `@emmapaul` in `caption` and `textSecondary`, followed by a 12pt copy icon. **The whole line is one pressable** (`accessibilityRole="button"`, label "Copy username @emmapaul") with `hitSlop` to 44 pt, so the tap target is the line, not the icon.
- Never show a first name on its own, and never first and last name as two fields or two styles. The API returns one full name.
- The avatar is 36 (`size-avatar`), `surfaceLight` with a `primaryBorder` ring and the first letter of the full name in `primaryLight`.
- **Right side: only the theme toggle and the bell.** The hide-balances eye is not in the header; it lives on the HeroCard beside "Total balance". Each button is drawn at 36 (`size-header-button`) with `radius-control`, and hit at 44 (`touch-target`) with `hitSlop`. Labels say what they do: "Switch to light theme", "Notifications, 3 unread". The badge is a `primary` circle with `onPrimary` digits (10 pt); above 99 it shows "99+".
- Don't add a third icon button; move extra actions into Profile.

**States**
- **Verified:** the filled gold check after the name. Contrast: the check is `onPrimary` on `tint`, 9.5:1 in dark mode and 4.0:1 in light (a mark needs 3:1).
- **Under review:** the check is replaced by an "Under review" pill: `warning` text on a `primarySoft` wash over `surface`, a `primaryBorder` edge, 18 tall.
- **Unverified:** the check is replaced by a "Verify identity" pill with a chevron that opens KYC. Same shape, `text` label, a `borderStrong` edge.
- **No username yet** (a new account before the server has generated one): line 3 is hidden and the header shows two lines. Never show "@" alone or a placeholder.
- **Copied:** the copy icon becomes a tick in `primaryLight`, the label changes to "Username copied" and is announced as a status, and a light haptic fires. After 2 s it reverts. With reduce motion the swap is instant. The clipboard holds "@emmapaul" (the "@" included).
- **Long names:** the name ellipsises on one line; the mark and the buttons stay.

**Don't:** show "Welcome back, Emma" with the first name only, put a "Verified" word next to the check, or add a hide-balances button here.
''')

def hero(hidden=False):
    fig='••••••' if hidden else '$20,955.09'
    a='••••' if hidden else '$20,908.65'; b='••••' if hidden else '₦46,440.00'; b2='••••' if hidden else '≈ $46.44'
    spark=hero_spark() if not hidden else '<svg class="tcx-hero__spark" viewBox="0 0 150 64" aria-hidden="true"><path d="M5 40 L145 40" style="stroke:var(--primary)" stroke-width="2" opacity=".5"/></svg>'
    return f'''<section class="tcx-hero" aria-label="Total balance">
  <div class="tcx-hero__glow"></div>
  <div class="tcx-hero__body">
    <div class="tcx-hero__top"><div class="tcx-hero__title"><span class="headline">Total balance</span><button class="tcx-iconbtn tcx-press" style="width:28px;height:28px;background:transparent;border:0" aria-label="{'Show' if hidden else 'Hide'} balances">{ic("eye","16")}</button></div>
      <button class="tcx-pill caption tcx-press">{ic("pie","16")}My portfolio{ic("chev","16")}</button></div>
    <div class="caption tcx-secondary">USD equivalent</div>
    <div class="tcx-hero__figure"><div><div class="display tcx-num">{fig}</div><div class="tcx-row" style="gap:6px;margin-top:4px">{up("5.23%")}<span class="caption tcx-secondary">24h</span></div></div>{spark}</div>
  </div>
  <div class="tcx-hero__split">
    <div class="tcx-hero__half"><span class="bodyStrong"><i class="tcx-dot tcx-dot--crypto"></i>Crypto</span><span class="figure tcx-num tcx-gold">{a}</span><span class="tcx-hero__sub"><span class="captionStrong tcx-up">▲ 5.35%</span></span></div>
    <div class="tcx-hero__rule"></div>
    <div class="tcx-hero__half"><span class="bodyStrong"><i class="tcx-dot tcx-dot--fiat"></i>Fiat</span><span class="figure tcx-num tcx-gold">{b}</span><span class="tcx-hero__sub"><span class="caption tcx-secondary tcx-num">{b2}</span><span class="captionStrong tcx-up">▲ 0.12%</span></span></div>
  </div>
</section>'''
C['HeroCard']=(doc('Money',470,'Hero card',hero()+'\n'+hero(True)),
'''# HeroCard

The one figure a screen is about, framed in the only gold-bordered card on that screen.

**Provide:** the total in the display currency, the 24h change, a short balance history for the sparkline, the crypto and fiat split with their changes, the fiat balance in naira with its dollar equivalent, and the hidden-balance flag.

- `surface` fill, a 1px `primaryBorder` hairline, `radius-hero` (16) and `pad-hero` (16) inside. Dark mode adds a radial `primarySoft` glow behind the chart; light mode uses `shadow-hero` instead.
- The figure is `display` (26) with tabular numerals. It never wraps: scale it down to fit.
- The sparkline is a 2px `primary` line with a `primary` fade to transparent and an end dot. It draws once on load (600 ms) and is static when reduce motion is on.
- **The split row** (D-013) divides the total into Crypto and Fiat. Crypto shows its dollar value; Fiat shows the naira balance with "≈" and its dollar equivalent beside the change. Amounts are `figure` in `primaryLight`; changes are `captionStrong` in `success` or `danger` with ▲ or ▼.
- Hidden balances mask every figure as `••••••` and flatten the chart. The eye toggle says "Show balances" or "Hide balances".
- With no history from the API, draw a flat line. Never draw invented data.
- One per screen. On Send or Buy, the amount entry takes this role instead.
''')

tiles=[('plus','Buy'),('minus','Sell'),('send','Send'),('download','Receive'),('convert','Convert')]
def tiles_html(disabled=None):
    return '<nav class="tcx-tiles" aria-label="Quick actions">'+''.join(
        f'<button class="tcx-tile tcx-press"{" aria-disabled=\"true\"" if n==disabled else ""}><span class="tcx-tile__ring">{ic(i)}</span><span class="bodyStrong">{n}</span></button>' for i,n in tiles)+'</nav>'
C['ActionTile']=(doc('Actions',200,'Action tiles',tiles_html()+'\n<div class="caption tcx-secondary">Sell turned off for this account:</div>\n'+tiles_html('Sell')),
'''# ActionTile

One money action, shown as a gold icon ring over a label; five of them sit in one row under the hero card.

**Provide:** the lucide icon, the label, the route, and an optional disabled reason.

- Tile: `surface`, 1px `border`, `radius-tile`, 64 tall (`size-tile`). The five tiles share the row equally, with an 8 gap (`gap-row`).
- Ring: 32 (`size-icon-ring`), a 1.5px `tint` stroke with an 18pt `tint` icon. Use `tint`, not `primary`: in light mode primary is 2.0:1 on white.
- The label is `bodyStrong` in `text`, one word: Buy, Sell, Send, Receive, Convert.
- Icons: Plus, Minus, Send, Download, ArrowLeftRight.
- Pressed: scale 0.97 with a light haptic.
- Disabled: 40% opacity. It stays tappable and shows a toast with the reason ("Selling crypto is not available yet"). Never hide a tile silently.
''')

def notice(): return f'<button class="tcx-notice tcx-press"><span class="tcx-notice__well">{ic("shield")}</span><span class="tcx-notice__text"><span class="headline" style="display:block">Security notice</span><span class="caption tcx-secondary">Never share your PIN or OTP. TenCoinX will never ask for your password or private keys.</span></span><span class="tcx-chev">{ic("chev")}</span></button>'
C['NoticeCard']=(doc('Content',110,'Notice card',notice()),
'''# NoticeCard

A single message the user should read and can tap through: security advice, a KYC prompt, or a feature restriction.

**Provide:** an icon, a title, one or two sentences of body text, and an optional route.

- `surface`, 1px `border`, `radius-card`.
- A 36 `surfaceLight` well holds the `tint` outline icon. Padding is `pad-card` (12). The title is `headline`; the body is `caption` in `textSecondary`.
- A chevron appears only when the card navigates.
- At most one per screen. Don't use it for errors: use ErrorBanner.
''')

def section(t,live=False,end=None):
    end=end if end is not None else f'<a class="tcx-link bodyStrong" href="#">View all{ic("chev","16")}</a>'
    return f'<div class="tcx-section"><div class="tcx-section__title"><h2 class="section" style="margin:0">{t}</h2>{"<span class=\"tcx-live\">LIVE</span>" if live else ""}</div>{end}</div>'
C['SectionHeader']=(doc('Navigation',130,'Section header',section('Market',True)+'\n'+section('My wallet')),
'''# SectionHeader

The title over a row or list of content, with an optional LIVE badge and a View all link.

**Provide:** the title, whether the data is real-time, and the View all route.

- Title: `section` (16, 600) in `text`.
- LIVE badge: a `success` fill with `background`-coloured text (9.5:1 in dark mode, 4.9:1 in light; white fails at 2.2:1), 10pt bold uppercase. Only for data that updates in real time. LIVE and NEW are the only uppercase labels besides the tab bar.
- View all: `bodyStrong` in `primaryLight` with a chevron. Sentence case, not "View All" (D-013). The link is drawn at text height and hit at 44.
- 20 above (`gap-section`), 8 below.
''')

import random
def series(seed,up,n=14):
    """Deterministic stand-in series: the app draws the API's real 7-day closes."""
    r=random.Random(seed); v=50.0; out=[]
    for _ in range(n):
        v+=(1.6 if up else -1.6)+r.uniform(-4,4); out.append(v)
    return out
M=[('BTC','Bitcoin','$67,234.00','1.41%',True,series(1,True)),('ETH','Ethereum','$3,456.00','2.34%',True,series(2,True)),('USDT','Tether','$1.00','0.02%',False,series(3,False))]
def market_card(t,n,p,c,u,s): return f'<button class="tcx-coin tcx-press" aria-label="{n}, {p}, {"up" if u else "down"} {c}"><span class="tcx-coin__id"><span class="tcx-logo">{t[0]}</span><span class="tcx-coin__name"><span class="bodyStrong" style="display:block">{n}</span><span class="caption tcx-secondary">{t}</span></span></span><span class="figure tcx-num tcx-coin__fig">{p}</span><span class="captionStrong {"tcx-up" if u else "tcx-down"}">{"▲" if u else "▼"} {c}</span>{mini_spark(s,u)}</button>'
MOVERS=[('PEPE','Pepe','245.60%',series(11,True)),('FLOKI','Floki Inu','189.40%',series(12,True)),('WIF','Dogwifhat','152.35%',series(13,True))]
def mover_card(t,n,c,s): return f'<button class="tcx-coin tcx-press" aria-label="{n}, up {c[:-1]} percent in 24 hours"><span class="tcx-coin__id"><span class="tcx-logo">{t[0]}</span><span class="tcx-coin__name"><span class="bodyStrong" style="display:block">{t}</span><span class="caption tcx-secondary">{n}</span></span></span><span class="figure tcx-num tcx-up tcx-coin__fig">▲ {c}</span>{mini_spark(s,True)}</button>'
C['CoinCard']=(doc('Money',330,'Coin cards','<div class="caption tcx-secondary">Market: price, change and trend</div><div class="tcx-scroller">'+''.join(market_card(*m) for m in M)+'</div><div class="caption tcx-secondary">Top gainers: the move is the figure</div><div class="tcx-scroller">'+''.join(mover_card(*m) for m in MOVERS)+'</div>'),
'''# CoinCard

One coin in a row of three: a market price (Home, Markets) or a top mover (Markets, "Top gainers").

**Provide:** the coin's logo image, name and ticker, and either the price, 24h change and a short price series (market variant), or the change as the headline figure and a series (mover variant).

- `surface`, 1px `border`, `radius-card`, `pad-card` (12) inside. Three cards share the row equally with an 8 gap (`gap-row`); there is no horizontal scroll, "View all" opens the full list.
- The logo is the coin's real image at 24 (`size-coin-logo`, was 28). The lettered disc in this preview is only a stand-in. Coin brand colours appear only through the logo, never as UI colour.
- **Market variant:** name (`bodyStrong`) and ticker (`caption`), the price (`figure`, 15 tabular), the change (`captionStrong` with ▲ or ▼), and a 1.5px sparkline in `success` or `danger`.
- **Mover variant:** ticker (`bodyStrong`) and name (`caption`), then the change as the `figure` in `success` with ▲, and the sparkline. No price: the table below carries it.
- The accessible label reads the whole card: "Bitcoin, $67,234.00, up 1.41%".
- Names that don't fit truncate with an ellipsis; the figure never wraps and never truncates.

**Don't:** use a coin's brand colour for the card, or draw a sparkline from fewer than two points. With no series, omit the sparkline.
''')
W=[('BTC','Bitcoin','0.0345','≈ $2,319.57','1.41%',True),('ETH','Ethereum','1.25','≈ $4,320.00','2.34%',True),('USDT','Tether','2,500.00','≈ $2,500.00','0.02%',False)]
def holding_card(t,n,q,v,c,u,hidden=False):
    q,v=('••••','••••') if hidden else (q,v)
    return f'<button class="tcx-coin tcx-press" aria-label="{n} wallet, {q} {t}, worth {v}, {"up" if u else "down"} {c}"><span class="tcx-coin__id" style="justify-content:space-between"><span class="tcx-coin__id"><span class="tcx-logo">{t[0]}</span><span class="tcx-coin__name"><span class="bodyStrong" style="display:block">{t}</span><span class="caption tcx-secondary">{n}</span></span></span><span class="tcx-chev">{ic("chev","16")}</span></span><span class="figure tcx-num tcx-coin__fig">{q}</span><span class="caption tcx-secondary tcx-num">{v}</span><span class="{"tcx-up" if u else "tcx-down"} captionStrong">{"▲" if u else "▼"} {c}</span></button>'
C['HoldingCard']=(doc('Money',330,'Holding card','<div class="caption tcx-secondary">My wallet</div><div class="tcx-scroller">'+''.join(holding_card(*w) for w in W)+'</div><div class="caption tcx-secondary">Balances hidden</div><div class="tcx-scroller">'+''.join(holding_card(*w,hidden=True) for w in W)+'</div>'),
'''# HoldingCard

One coin the user owns, in the "My wallet" row on Home and at the top of Assets. It is its own component (D-013), split from CoinCard because it answers a different question: how much do I have, not what is it worth.

**Provide:** the coin's logo image, ticker and name, the quantity held (a decimal string), its fiat value, the 24h change of the position, and the route to the coin's wallet.

- Same shell as CoinCard: `surface`, 1px `border`, `radius-card`, `pad-card` (12), three to a row with an 8 gap.
- Top row: logo (24), ticker (`bodyStrong`), name (`caption`), and a chevron that says the card opens the wallet.
- The quantity is the `figure` (15, tabular), trailing zeros trimmed, **without the ticker** (it is already in the card's title; adding it would wrap "2,500.00 USDT" at 393). Then the fiat value in `caption` and `textSecondary`, prefixed "≈", then the change.
- Hidden balances mask the quantity and the value as `••••`. The change stays: it reveals no amount.
- A coin with a zero balance is not shown on Home. In Assets it shows "0" and a "Buy" action.
- Accessible label: "Bitcoin wallet, 0.0345 BTC, worth 2,319 dollars 57 cents, up 1.41 percent".

**Don't:** show the balance in the coin's own colour, or round a quantity to fit. Scale the type down one step before cutting digits.
''')

PROMO_ART='<svg class="tcx-promo__art" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--primaryLight)"/><stop offset="1" style="stop-color:var(--primary)"/></linearGradient></defs><circle cx="50" cy="52" r="40" style="fill:var(--primarySoft)"/><path d="M50 14c9 7 19 10 28 10v24c0 20-13 32-28 38-15-6-28-18-28-38V24c9 0 19-3 28-10z" fill="url(#pg)"/><path d="m38 50 9 9 16-18" fill="none" style="stroke:var(--onPrimary)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
def promo(): return f'<button class="tcx-promo tcx-press"><span class="tcx-promo__text"><span class="headline" style="display:block">Trade smarter.<br>Grow your assets securely.</span><span class="caption tcx-secondary">Advanced tools, real-time data and bank-grade security.</span></span>{PROMO_ART}<span class="tcx-chev">{ic("chev")}</span></button>'
C['PromoCard']=(doc('Content',150,'Promo card',promo()),
'''# PromoCard

A single promotion or feature introduction at the end of a screen, the one place illustration appears.

**Provide:** a two-line title, a one-line body, the art (bitmap or Lottie, gold on dark), and the route.

- `surfaceLight`, 1px `border`, `radius-card`.
- Copy on the left: `headline` title and `caption` body in `textSecondary`. The art sits on the right at no more than 28% of the card's width, with a chevron after it.
- At most one per screen, always last. The shield in this preview stands in for the real 3D art in the reference.
''')

def tabbar(active='Home'):
    tabs=[('home','Home'),('card','Card'),None,('wallet','Assets'),('market','Market')]
    out=[]
    for t in tabs:
        if t is None: out.append(f'<button class="tcx-pay tcx-press" aria-label="Pay"><span class="tcx-pay__disc">{ic("qr","24")}<span class="tab">PAY</span></span></button>'); continue
        i,n=t; out.append(f'<button class="tcx-tab tcx-press"{" aria-current=\"page\"" if n==active else ""}>{ic(i,"24")}<span class="tab">{n}</span></button>')
    return '<nav class="tcx-tabbar" aria-label="Main">'+''.join(out)+'</nav>'
C['TabBar']=(doc('Navigation',140,'Tab bar',tabbar()),
'''# TabBar

The app's five destinations, with Pay as a raised gold button in the centre.

**Provide:** the active route. The tabs are fixed: Home, Card, Pay, Assets, Market.

- `background` fill with a 1px `border` top line, above the home indicator's safe area.
- Tabs: 24pt lucide icons, with uppercase `tab` labels. Active tabs use `tabIconSelected`; inactive ones use `tabIconDefault`.
- **Pay:** a 60 disc (`size-pay`) raised 18 above the bar, ringed in `background` so it reads as cut out of the bar. In dark mode it has a `primaryLight`-to-`primary` radial fill and `shadow-pay`; in light mode it is a flat `primary` fill. The QR icon and the PAY label are `onPrimary`: the reference shows white, which is 2.0:1 on gold.
- Tab switches cross-fade in 150 ms; there's no bounce.
''')

C['ChangePill']=(doc('Money',70,'Change pill','<div class="tcx-card"><div class="tcx-row">'+up('5.23%')+down('0.02%')+'<span class="captionStrong tcx-up">▲ 1.41%</span><span class="captionStrong tcx-down">▼ 0.02%</span></div></div>'),
'''# ChangePill

A price or balance movement over a period.

**Provide:** a signed change as a decimal string (never a float), and the period it covers.

- The pill form sits beside a hero figure: `successSoft` with `success` text, or `dangerSoft` with `danger` text, in `captionStrong` with tabular numerals.
- The bare form (text only) goes in cards and split rows.
- Always show ▲ or ▼. Colour is never the only signal, and the accessible label says "up" or "down".
- Zero shows as "0.00%" in `textSecondary`, with no arrow.
- **Put the pill on `surface`.** In light mode `success` on `successSoft` over `background` is 4.3:1 and `danger` on `dangerSoft` is 4.2:1, both under AA at 11pt; over `surface` they are 4.7 and 4.6.
- **In a table row** (CoinTable) the pill carries a signed figure instead of an arrow, "+1.41%" or "−0.02%" with a true minus: the sign is the non-colour cue and a ▲ would cost 10pt of width per row.
''')

C['StatusChip']=(doc('Content',70,'Status chip','<div class="tcx-card"><div class="tcx-row"><span class="tcx-chip tcx-chip--completed captionStrong">Completed</span><span class="tcx-chip tcx-chip--pending captionStrong">Pending</span><span class="tcx-chip tcx-chip--pending captionStrong">In process</span><span class="tcx-chip tcx-chip--pending captionStrong">Under review</span><span class="tcx-chip tcx-chip--failed captionStrong">Failed</span></div></div>'),
'''# StatusChip

The state of a transaction, verification or request, in one word.

**Provide:** a status from the API's enum. Map it with an exhaustive switch, so a new status fails to compile instead of showing blank.

- Completed: `success` on `successSoft`.
- Pending, In process and Under review: `warning` on `primarySoft`. "In process" is the customer-facing word for the API's processing status (D-013).
- Failed and Cancelled: `danger` on `dangerSoft`.
- The text is the status word in `captionStrong`, sentence case. All three pairs pass 4.5:1 in both themes **on `surface`**; on `background` in light mode they drop to about 4.2:1, so chips live inside cards and list groups.
''')

C['Button']=(doc('Actions',260,'Buttons',f'''<button class="tcx-btn tcx-btn--primary tcx-btn--block tcx-press">Send ₦5,000</button>
<button class="tcx-btn tcx-btn--primary tcx-btn--block" aria-busy="true" aria-label="Sending"><span class="tcx-spinner"></span></button>
<div class="tcx-row"><button class="tcx-btn tcx-btn--secondary tcx-press">Cancel</button><button class="tcx-btn tcx-btn--primary tcx-press" aria-disabled="true">Confirm sale</button><button class="tcx-btn tcx-btn--text tcx-press">Use max</button></div>'''),
'''# Button

The action a person takes on a screen, in three weights.

**Provide:** a label that says exactly what happens ("Send ₦5,000", "Confirm sale"), a handler, and the loading and disabled flags.

- **Primary:** a `primary` fill with an `onPrimary` label (`bodyStrong`), 48 tall (`size-control`), `radius-tile` (12), full width at the bottom of the screen. Pressed, it uses `primaryLight` in dark mode. One per screen.
- **Secondary:** transparent, with a 1px `borderStrong` edge and a `text` label.
- **Text:** a `primaryLight` label only, for small inline actions.
- **Loading:** an inline spinner replaces the label at the same width, with `aria-busy` set. The button can't be pressed again while loading, because money actions must not double-submit.
- **Disabled:** 40% opacity. Say why nearby: "Enter an amount".
- The success screen echoes the same verb: Send becomes "Sent".
''')

C['Input']=(doc('Input',290,'Input',f'''<div class="tcx-field"><label class="bodyStrong" for="a">Account number</label><input class="tcx-input tcx-num" id="a" inputmode="numeric" value="0123456789"></div>
<div class="tcx-field"><label class="bodyStrong" for="b">Email</label><input class="tcx-input" id="b" type="email" placeholder="you@example.com"></div>
<div class="tcx-field"><label class="bodyStrong" for="c">Amount</label><input class="tcx-input tcx-num" id="c" inputmode="decimal" value="500,000" aria-invalid="true" aria-describedby="ce"><span id="ce" class="caption tcx-down">Daily limit reached. You can send ₦4,500 more today.</span></div>'''),
'''# Input

A labelled single-line field.

**Provide:** a visible label, the value, the right keyboard (`numeric`, `decimal`, `email-address`, `phone-pad`), and an error message from validation.

- 48 tall (`size-control`), `inputBg`, a 1px `borderStrong` edge and `radius-tile`.
- Focus: a 1.5px `tint` edge.
- Error: a `danger` edge, with the message below in `caption` `danger`. It names the cause and the fix.
- The label sits above in `bodyStrong` (13). Text is `body` (13). A placeholder is an example, never the label.
- It keeps what was typed after an error. It never clears money or account fields on failure.
''')

C['AmountInput']=(doc('Money',230,'Amount entry',f'''<div class="tcx-amount">
  <button class="tcx-pill caption tcx-press">NGN{ic("chevdown","16")}</button>
  <div class="display tcx-num" aria-live="polite">₦5,000.00</div>
  <div class="tcx-amount__meta"><span class="caption tcx-secondary">Balance ₦46,440.00</span><button class="tcx-max tcx-press">Max</button></div>
  <div class="caption tcx-muted">Daily limit ₦500,000 · ₦4,500 left today</div>
</div>'''),
'''# AmountInput

The amount being sent, bought, sold or withdrawn: the hero of every money flow.

**Provide:** the currency (with a switcher if more than one is allowed), the amount as a decimal string, the balance, and the limits from the server.

- The amount is `display`, centred and tabular, with the currency switcher pill above it.
- The balance and a Max chip (`primarySoft` with `primaryLight` text) sit below. Limits show in `caption`.
- Parse and format with decimal strings in minor-unit precision: fiat to 2 places, crypto to the coin's precision. Never use floats.
- Validate against the server's rules and show the server's message inline. Never trust a client-side total.
''')

rows=[('in','Deposit','From GTBank •• 4821','+₦50,000.00','Completed','completed','tcx-up'),('out','Sent to Ada Obi','Today, 14:02','₦5,000.00','Pending','pending',''),('out','Withdrawal','Yesterday, 09:15','₦20,000.00','Failed','failed','')]
C['ListRow']=(doc('Content',260,'List rows','<div class="tcx-list">'+''.join(f'<button class="tcx-listrow tcx-press" style="width:100%;text-align:left"><span class="tcx-listrow__well">{ic(i)}</span><span class="tcx-listrow__main"><span class="bodyStrong" style="display:block">{t}</span><span class="caption tcx-secondary">{s}</span></span><span class="tcx-listrow__end"><span class="figure tcx-num {c}">{a}</span><span class="tcx-chip tcx-chip--{k} captionStrong">{st}</span></span></button>' for i,t,s,a,st,k,c in rows)+'</div>'),
'''# ListRow

One item in a grouped list: a transaction, a setting, a recipient.

**Provide:** an icon, a title, a subtitle, and optionally an amount with a status or a trailing chevron.

- 56 tall (`size-row-list`), inside a `surface` group with `radius-card` and `pad-card` side padding. Hairline separators are inset 56 from the left, so they line up after the icon.
- A 32 `surfaceLight` icon well holds the icon in `textSecondary`. The title is `bodyStrong`; the subtitle is `caption` in `textSecondary`.
- Amounts: credits are `success` with "+", debits are `text`. Both are `figure` and tabular. The StatusChip sits under the amount.
- Mask account numbers to their last four digits.
''')

C['BottomSheet']=(doc('Input',330,'Bottom sheet',f'''<div class="tcx-scrim"><div class="tcx-sheet" role="dialog" aria-label="Confirm transfer">
<div class="tcx-grabber"></div>
<div class="title">Confirm transfer</div>
<div class="tcx-list"><div class="tcx-listrow"><span class="tcx-listrow__main"><span class="caption tcx-secondary">To</span><span class="bodyStrong" style="display:block">Ada Obi · GTBank •• 4821</span></span></div><div class="tcx-listrow"><span class="tcx-listrow__main"><span class="caption tcx-secondary">Amount</span><span class="figure tcx-num" style="display:block">₦5,000.00</span></span><span class="caption tcx-secondary">Fee ₦10.00</span></div></div>
<button class="tcx-btn tcx-btn--primary tcx-btn--block tcx-press">Send ₦5,010.00</button>
</div></div>'''),
'''# BottomSheet

A short task layered over the current screen: a picker, a confirmation, or PIN entry.

**Provide:** a title, the content, and one primary action. Dismissal is a swipe down, the scrim, or a Cancel text button.

- `surface` with `radius-sheet` top corners and a 36×4 grabber in `border`, over an `overlay` scrim.
- It slides up in 250 ms; with reduce motion it fades in.
- A money confirmation shows exactly what will move: recipient, amount, fee and total. The button names the total.
- Focus moves into the sheet when it opens and returns to the trigger when it closes.
''')

keys=''.join(f'<button class="tcx-key tcx-press tcx-num">{k}</button>' for k in '123456789')
C['PinPad']=(doc('Input',470,'PIN pad',f'''<div class="tcx-pin">
<div class="headline">Enter your PIN</div>
<div class="tcx-pin__dots" role="img" aria-label="2 of 4 digits entered"><i class="tcx-pin__dot tcx-pin__dot--on"></i><i class="tcx-pin__dot tcx-pin__dot--on"></i><i class="tcx-pin__dot"></i><i class="tcx-pin__dot"></i></div>
<div class="tcx-pin__keys">{keys}<button class="tcx-key tcx-key--ghost tcx-press" aria-label="Use Face ID">{ic("finger","24")}</button><button class="tcx-key tcx-press tcx-num">0</button><button class="tcx-key tcx-key--ghost tcx-press" aria-label="Delete">{ic("del","24")}</button></div>
<div class="caption tcx-down">Wrong PIN. 2 attempts left.</div>
</div>''',wide=True),
'''# PinPad

The custom keypad for the transaction PIN and PIN sign-in.

**Provide:** the number of digits (4), a submit handler, the attempts left and the lockout time from the server, and whether biometrics are available.

- Four dots: 14 rings in `borderStrong`, filled `primary` as digits are entered.
- A 3×4 grid of 64 circular keys in `surfaceLight`, with digits in `title` weight. Biometrics sit bottom left and delete bottom right, each with a label.
- A wrong PIN shakes the dots with an error haptic and shows the attempts left in `danger` `caption`. A lockout states when it ends ("Try again at 14:30").
- Never log, store or echo the digits. Clear them after each submit.
''')

C['Toast']=(doc('Feedback',140,'Toast',f'<div class="tcx-toast" role="status"><span class="tcx-up">{ic("ok")}</span><span class="body">Sent ₦5,000 to Ada Obi</span></div><div class="tcx-toast" role="status"><span class="tcx-gold">{ic("alert")}</span><span class="body">Selling crypto is not available yet</span></div>'),
'''# Toast

One line confirming an action or explaining a blocked one.

**Provide:** the message and its tone (success, info or error).

- Shown at the top: `surfaceLight`, 1px `border`, `radius-tile`, with the icon in its status colour and one line of `body`.
- It auto-dismisses after 4 s, stays while touched, and is announced as a status.
- Use the same verb as the action ("Sent", "Saved"). Errors that need a fix go inline or in an ErrorBanner, not in a toast.
''')

C['Skeleton']=(doc('Feedback',300,'Skeleton','''<div class="tcx-hero" aria-busy="true" aria-label="Loading balance"><div class="tcx-hero__body"><div class="tcx-skel" style="width:120px;height:18px"></div><div class="tcx-skel" style="width:200px;height:40px;margin-top:12px"></div><div class="tcx-skel" style="width:90px;height:20px;margin-top:10px"></div></div></div>
<div class="tcx-tiles"><div class="tcx-skel" style="height:64px;border-radius:12px"></div><div class="tcx-skel" style="height:64px;border-radius:12px"></div><div class="tcx-skel" style="height:64px;border-radius:12px"></div><div class="tcx-skel" style="height:64px;border-radius:12px"></div><div class="tcx-skel" style="height:64px;border-radius:12px"></div></div>
<div class="tcx-list"><div class="tcx-listrow"><div class="tcx-skel" style="width:36px;height:36px;border-radius:999px"></div><div style="flex:1"><div class="tcx-skel" style="width:60%;height:14px"></div><div class="tcx-skel" style="width:40%;height:12px;margin-top:8px"></div></div></div></div>'''),
'''# Skeleton

The loading state, drawn in the exact layout of the content it stands in for.

**Provide:** nothing but the layout: compose blocks to match the real component's sizes and radii.

- Blocks are `surfaceLight` with a slow 1.2 s shimmer in `border`. With reduce motion, they are static.
- Keep the real containers (hero border, tile grid, list group), so nothing jumps when data arrives.
- No full-screen spinners. Buttons use their own inline spinner.
''')

C['EmptyState']=(doc('Feedback',260,'Empty state',f'<div class="tcx-card"><div class="tcx-empty"><span class="tcx-empty__ring">{ic("inbox","24")}</span><div class="headline">No transactions yet</div><div class="caption tcx-secondary">Fund your wallet to send, buy and pay.</div><button class="tcx-btn tcx-btn--primary tcx-press">Fund wallet</button></div></div>'),
'''# EmptyState

What a screen shows when there is nothing to list yet: what is missing, and the action that fills it.

**Provide:** an icon, a `headline` naming what is missing, one line on what to do, and one primary action.

- The icon sits in a 48 `tint` ring.
- Write it as an invitation: "No transactions yet" with "Fund wallet", not "Nothing here".
''')

C['ErrorBanner']=(doc('Feedback',190,'Error and offline banners',f'''<div class="tcx-banner" role="alert"><span class="tcx-banner__icon">{ic("alert")}</span><div style="flex:1"><div class="bodyStrong">Prices didn't load</div><div class="caption tcx-secondary">Showing prices from 14:02. Check your connection, then try again.</div></div><button class="tcx-btn tcx-btn--text tcx-press" style="min-height:44px">Retry</button></div>
<div class="tcx-banner tcx-banner--offline" role="status"><span class="tcx-banner__icon">{ic("wifioff")}</span><div class="caption">You're offline. Balances may be out of date.</div></div>'''),
'''# ErrorBanner

A failure or offline state shown above content that is still useful.

**Provide:** what happened, what to do, and a Retry handler. Also the time of the cached data, if any.

- **Error:** `dangerSoft` fill, a `danger` icon, a `bodyStrong` title and a `caption` explanation, plus a Retry text button.
- **Offline:** a `surfaceLight` fill under the header. Money actions are disabled, with that as the reason.
- Keep the cached data on screen below the banner. Never apologise; never say just "Something went wrong".
- A partial failure (one provider down) gets an inline note in that section only, not a page banner.
''')

# ====================================================================================
# v2 (D-013): shared helpers for the market and referral components and the screens
# ====================================================================================
def area_spark(vals,up,uid,w=60,h=24):
    pts,d=spark_path(vals,w,h,2); lx,ly=pts[-1]; c='var(--success)' if up else 'var(--danger)'
    return (f'<svg class="tcx-stat__spark" viewBox="0 0 {w} {h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="a{uid}" x1="0" y1="0" x2="0" y2="1">'
            f'<stop offset="0" style="stop-color:{c};stop-opacity:.3"/><stop offset="1" style="stop-color:{c};stop-opacity:0"/></linearGradient></defs>'
            f'<path d="{d} L{lx:.1f} {h} L2 {h} Z" fill="url(#a{uid})"/><path d="{d}" fill="none" style="stroke:{c}" stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>')
def row_spark(vals,up):
    _,d=spark_path(vals,40,20,2); c='var(--success)' if up else 'var(--danger)'
    return f'<svg class="tcx-rowspark" viewBox="0 0 40 20" preserveAspectRatio="none" aria-hidden="true"><path d="{d}" fill="none" style="stroke:{c}" stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>'
def seed_of(sym): return sum(ord(c)*(i+3) for i,c in enumerate(sym))
MINUS='−'
def pct(v):  # '+1.41' / '-0.02' -> display with a true minus
    return v.replace('-',MINUS) if v.startswith('-') else v
def star(on,label,lg=False):
    return f'<button class="tcx-star tcx-press{" tcx-star--lg" if lg else ""}" aria-pressed="{"true" if on else "false"}" aria-label="{label}">{ic("star")}</button>'
def new_badge(): return '<span class="tcx-new">NEW</span>'
def fchip(icon,label,on=False,disabled=False,radio=True):
    attr=(f'role="radio" aria-checked="{"true" if on else "false"}"' if radio else f'aria-pressed="{"true" if on else "false"}"')
    return f'<button class="tcx-fchip tcx-press" {attr}{" aria-disabled=\"true\"" if disabled else ""}>{ic(icon,"16") if icon else ""}<span class="bodyStrong">{label}</span></button>'
MARKET_CHIPS=[('grid','All coins'),('up','Gainers'),('dn','Losers'),('spark','New'),('star','Watchlist')]
def chips(active='All coins',fit=False):
    return f'<div class="tcx-chips{" tcx-chips--fit" if fit else ""}" role="radiogroup" aria-label="Filter coins">'+''.join(fchip(i,l,l==active) for i,l in MARKET_CHIPS)+'</div>'
def seg(labels,active,kind='radio',aria='Period'):
    if kind=='radio':
        items=''.join(f'<button class="tcx-seg__item bodyStrong tcx-press" role="radio" aria-checked="{"true" if l==active else "false"}">{l}</button>' for l in labels)
        return f'<div class="tcx-seg" role="radiogroup" aria-label="{aria}">{items}</div>'
    items=''.join(f'<button class="tcx-seg__item bodyStrong tcx-press" role="tab" aria-selected="{"true" if l==active else "false"}">{l}</button>' for l in labels)
    return f'<div class="tcx-seg" role="tablist" aria-label="{aria}">{items}</div>'
PERIODS=['24h','7d','30d','1y']
def stat_card(label,fig,chg,up_,uid):
    sym='▲' if up_ else '▼'; cls='tcx-up' if up_ else 'tcx-down'
    return (f'<div class="tcx-stat" role="group" aria-label="{label} {fig}, {"up" if up_ else "down"} {chg} in 24 hours"><span class="caption tcx-secondary">{label}</span><span class="figure tcx-num">{fig}</span>'
            f'<div class="tcx-stat__foot"><span class="captionStrong tcx-num {cls}">{sym} {chg}</span>{area_spark(series(seed_of(uid),up_),up_,uid)}</div></div>')
def stat_skel(): return '<div class="tcx-stat" aria-hidden="true"><div class="tcx-skel" style="width:60px;height:11px"></div><div class="tcx-skel" style="width:78px;height:15px;margin-top:4px"></div><div class="tcx-skel" style="width:100%;height:24px;margin-top:6px"></div></div>'
def stat_unavailable(label): return f'<div class="tcx-stat" role="group" aria-label="{label}, not available right now"><span class="caption tcx-secondary">{label}</span><span class="figure tcx-num tcx-secondary">–</span><span class="caption tcx-secondary" style="margin-top:4px">Not available right now</span></div>'
STATS=[('Market cap','$2.41T','2.35%',True,'mc'),('24h volume','$89.42B','6.12%',True,'vol'),('BTC dominance','52.68%','0.45%',False,'dom')]

# ---- Coin table ---------------------------------------------------------------
# (name, ticker, price, change %, volume, listed, watched)
MKT=[('Bitcoin','BTC','$67,234.00','+1.41','$38.2B','',True),('Ethereum','ETH','$3,456.00','+2.34','$16.4B','',False),('Tether','USDT','$1.00','-0.02','$52.8B','',False),
     ('BNB','BNB','$587.74','+0.82','$1.9B','',False),('Solana','SOL','$145.30','+5.67','$3.2B','',False),('XRP','XRP','$0.52','-1.23','$1.4B','',False),
     ('USD Coin','USDC','$1.00','+0.01','$6.1B','',False),('Cardano','ADA','$0.45','+1.56','$412.6M','',False)]
GAIN=[('Pepe','PEPE','$0.00001234','+245.60','$1.23B','',False),('Floki Inu','FLOKI','$0.0002345','+189.40','$856.21M','',False),('Dogwifhat','WIF','$2.35','+152.35','$643.12M','',False),
      ('Bonk','BONK','$0.00001876','+98.72','$512.38M','',False),('Shiba Inu','SHIB','$0.00002567','+73.21','$478.65M','',False),('Book of Meme','BOME','$0.01234','+62.45','$412.91M','',False),
      ('JasmyCoin','JASMY','$0.02456','+45.32','$398.47M','',False),('The Graph','GRT','$0.2345','+38.67','$362.11M','',False),('Render','RNDR','$7.45','+32.14','$321.78M','',False),('Arweave','AR','$28.74','+29.11','$298.64M','',False)]
LOSE=[('eCash','XEC','$0.0000234','-18.75','$128.34M','',False),('Terra Classic','LUNC','$0.0000912','-12.42','$98.21M','',False),('Conflux','CFX','$0.1234','-9.88','$76.11M','',False),
      ('FTX Token','FTT','$1.23','-8.67','$65.47M','',False),('Stacks','STX','$1.45','-7.32','$58.92M','',False),('Dash','DASH','$24.56','-6.21','$54.31M','',False),
      ('Zcash','ZEC','$28.74','-5.43','$47.28M','',False),('Chiliz','CHZ','$0.0678','-4.98','$41.18M','',False),('Internet Computer','ICP','$7.89','-4.32','$38.75M','',False),('Basic Attention','BAT','$0.1567','-3.91','$32.62M','',False)]
NEWL=[('Echelon Prime','PRIME','$5.67','+12.45','','2h ago',False),('ZK Jellies','ZKJ','$0.89','+8.76','','4h ago',False),('Mode Network','MODE','$0.021','+6.34','','6h ago',False),
      ('Ethena','ENA','$0.78','+5.21','','8h ago',False),('Drift Protocol','DRIFT','$1.25','+4.32','','10h ago',False),('Pixels','PIXEL','$0.152','+3.87','','12h ago',False),
      ('Saga','SAGA','$1.78','+3.21','','14h ago',False),('Heroes of Mavia','MAVIA','$0.45','+2.76','','16h ago',False),('Dymension','DYM','$2.35','+2.41','','18h ago',False),('AltLayer','ALT','$0.105','+2.13','','20h ago',False)]
WATCH=[('Bitcoin','BTC','$67,234.00','+1.41','','',True),('Ethereum','ETH','$3,456.00','+2.34','','',True),('Solana','SOL','$145.30','+5.67','','',True),
       ('XRP','XRP','$0.52','-1.23','','',True),('Cardano','ADA','$0.45','+1.56','','',True),('BNB','BNB','$587.74','+0.82','','',True)]
RECENT=[('Bitcoin','BTC','$67,234.00','+1.41','','',True),('Ethereum','ETH','$3,456.00','+2.34','','',True),('Tether','USDT','$1.00','-0.02','','',False),
        ('BNB','BNB','$587.74','+0.82','','',True),('Solana','SOL','$145.30','+5.67','','',True),('XRP','XRP','$0.52','-1.23','','',True)]
TRAIL={'volume':'Volume','listed':'Listed','watch':'Watch'}
SUBS=str.maketrans('0123456789','₀₁₂₃₄₅₆₇₈₉')
def fmt_price(p):
    """Prices under $0.001 use a subscript zero count: $0.00001234 shows as $0.0₄1234 (the full value is in the accessible label)."""
    v=p.lstrip('$')
    if v.startswith('0.'):
        frac=v[2:]; z=len(frac)-len(frac.lstrip('0'))
        if z>=3: return '$0.0'+str(z).translate(SUBS)+frac[z:z+4]
    return p
def coin_row(i,c,trailing,show_new=False):
    name,tick,price,chg,vol,listed,watched=c
    upv=not chg.startswith('-'); mag=chg.lstrip('+-')
    cls='tcx-change--up' if upv else 'tcx-change--down'
    label=f'{name}, {price}, {"up" if upv else "down"} {mag} percent'+(f', listed {listed}' if trailing=='listed' else '')
    if trailing=='volume': end=f'<span class="caption tcx-num tcx-trow__end">{vol}</span>'; label+=f', 24 hour volume {vol}'
    elif trailing=='listed': end=f'<span class="caption tcx-num tcx-trow__end">{listed}</span>'
    else:
        end=star(watched,f'{"Remove" if watched else "Add"} {name} {"from" if watched else "to"} watchlist'); label+=', in your watchlist' if watched else ''
    badge=new_badge() if show_new else ''
    return (f'<div class="tcx-trow tcx-press" role="row" tabindex="0" aria-label="{label}"><span class="caption tcx-num tcx-trow__rank" role="cell">{i}</span>'
            f'<span class="tcx-trow__coin" role="cell"><span class="tcx-logo">{tick[0]}</span><span class="tcx-trow__name"><span class="bodyStrong tcx-ellipsis">{name}</span><span class="tcx-tick"><span class="caption tcx-secondary">{tick}</span>{badge}</span></span></span>'
            f'<span class="body tcx-num" role="cell">{fmt_price(price)}</span><span role="cell">{row_spark(series(seed_of(tick),upv),upv)}</span>'
            f'<span class="tcx-change {cls} captionStrong tcx-num" role="cell">{pct(chg)}%</span><span role="cell" style="display:flex;justify-content:flex-end">{end}</span></div>')
def coin_head(trailing):
    return ('<div class="tcx-thead caption" role="row"><span role="columnheader">#</span><span role="columnheader" style="justify-self:start">Coin</span>'
            f'<span role="columnheader">Price</span><span role="columnheader">7d</span><span role="columnheader">24h</span><span role="columnheader">{TRAIL[trailing]}</span></div>')
def coin_table(rows,trailing,aria,new_all=False,foot=None,head=True):
    body=''.join(coin_row(i+1,c,trailing,show_new=new_all) for i,c in enumerate(rows))
    return f'<div class="tcx-table{" tcx-table--watch" if trailing=="watch" else ""}" role="table" aria-label="{aria}">{coin_head(trailing) if head else ""}{body}{foot or ""}</div>'
def table_skeleton(n=6,trailing='watch'):
    row=('<div class="tcx-trow" aria-hidden="true"><div class="tcx-skel" style="width:8px;height:10px"></div><div class="tcx-trow__coin"><div class="tcx-skel" style="width:24px;height:24px;border-radius:999px;flex:none"></div>'
         '<div><div class="tcx-skel" style="width:52px;height:12px"></div><div class="tcx-skel" style="width:30px;height:10px;margin-top:4px"></div></div></div>'
         '<div class="tcx-skel" style="width:50px;height:12px"></div><div class="tcx-skel" style="width:32px;height:12px"></div><div class="tcx-skel" style="width:50px;height:18px;border-radius:999px"></div><div class="tcx-skel" style="width:24px;height:12px"></div></div>')
    return f'<div class="tcx-table tcx-table--loading{" tcx-table--watch" if trailing=="watch" else ""}" aria-busy="true" aria-label="Loading coins">{coin_head(trailing)}{row*n}</div>'
def err_banner(title,body):
    return f'<div class="tcx-banner" role="alert"><span class="tcx-banner__icon">{ic("alert")}</span><div style="flex:1"><div class="bodyStrong">{title}</div><div class="caption tcx-secondary">{body}</div></div><button class="tcx-btn tcx-btn--text tcx-press" style="min-height:44px">Retry</button></div>'
def empty_card(icon,title,body,action=None):
    btn=f'<button class="tcx-btn tcx-btn--primary tcx-press">{action}</button>' if action else ''
    return f'<div class="tcx-card"><div class="tcx-empty"><span class="tcx-empty__ring">{ic(icon,"24")}</span><div class="headline">{title}</div><div class="caption tcx-secondary" style="max-width:260px">{body}</div>{btn}</div></div>'

# ---- FilterChip -----------------------------------------------------------------
C['FilterChip']=(doc('Navigation',250,'Filter chip',f'''<div class="caption tcx-secondary">Single choice: one chip is on</div>
{chips('All coins',fit=False)}
<div class="caption tcx-secondary">Another chip on, one disabled</div>
<div class="tcx-chips tcx-chips--fit" role="radiogroup" aria-label="Filter coins">{fchip('grid','All coins')}{fchip('up','Gainers',True)}{fchip('dn','Losers',disabled=True)}</div>
<div class="caption tcx-secondary">Multi-select toggle (aria-pressed)</div>
<div class="tcx-chips tcx-chips--fit">{fchip('filter','Under $1',True,radio=False)}{fchip('star','In watchlist',False,radio=False)}</div>'''),
'''# FilterChip

A pill that narrows a list in place: "All coins", "Gainers", "Losers", "New", "Watchlist" above the Markets table.

**Provide:** a label, an optional lucide icon, whether it is on, and a handler. A row of chips is either single-choice (`radiogroup`, one chip always on) or multi-select (each chip a toggle button with `aria-pressed`).

**Anatomy**
- A pill 32 tall (`size-chip`), `radius-full`, a 1px `border` and a `surface` fill. 10 on the icon side and 12 on the other, a 16pt icon, a 4 gap, then the label in `bodyStrong` (13).
- The icon is optional. Use one only where it helps scanning (a trend arrow for Gainers, a star for Watchlist); "All coins" gets the grid because a row where only some chips have icons looks broken.
- The row scrolls horizontally with the last chip peeking and a fade at the right edge. Never wrap chips onto a second line.

**States**
- **Default:** `surface` fill, `border` edge, `text` label, `textSecondary` icon.
- **On:** a `primarySoft` wash layered over `surface`, a `primaryBorder` edge, `primaryLight` label and `tint` icon. The wash is layered over `surface` on purpose: straight over `background` in light mode `primaryLight` is 4.2:1, over `surface` it is 4.6:1 (AA).
- **Pressed:** scale 0.97 and a light haptic. **Focus:** the 2px `tint` ring. **Disabled:** 40% opacity, and say why nearby if it matters.
- The visible chip is 32 tall; the hit area extends to 44 top and bottom (`hitSlop`), and neighbouring chips are 8 apart so hit areas never overlap sideways.

**Accessibility**
- Single-choice: the row is a `radiogroup` with a label ("Filter coins"), and each chip is a `radio` with `accessibilityState.checked`. Multi-select: each chip is a button with `accessibilityState.selected`.
- Changing the chip announces the result: "Gainers, 24 coins".

**Do**
- Keep labels to one or two words in sentence case.
- Keep the first chip as the "everything" reset.

**Don't**
- Don't fill the chip solid gold: the one gold fill on a screen is its primary action (or the Pay disc).
- Don't use a chip to navigate to another screen; use a row or a link.
''')

# ---- SegmentedControl -----------------------------------------------------------
C['SegmentedControl']=(doc('Navigation',230,'Segmented control',f'''<div class="caption tcx-secondary">Period: four equal segments</div>
{seg(PERIODS,'24h')}
{seg(PERIODS,'30d')}
<div class="caption tcx-secondary">Two tabs, with content below</div>
{seg(['My watchlist','Recently viewed'],'My watchlist','tab','Watchlist')}
{seg(['My watchlist','Recently viewed'],'Recently viewed','tab','Watchlist')}'''),
'''# SegmentedControl

Switches between two to four peer views of the same list: the period on Gainers, Losers and New listings (24h, 7d, 30d, 1y), and the two tabs on Watchlist (My watchlist, Recently viewed).

**Provide:** the labels, the selected one, and a handler. Use `radiogroup` for a setting that re-queries the same list (period) and `tablist` when each segment is a different list under it (Watchlist).

**Anatomy**
- A track in `surface` with a 1px `border` and `radius-control` (10), 2 of padding. Segments share the width equally.
- Each segment is 32 tall (`size-chip`) with the label in `bodyStrong` (13), centred. Labels are lower case for periods ("24h", "7d", "30d", "1y") and sentence case for tabs.

**States**
- **Selected:** a `primarySoft` wash over `surface`, a `primaryBorder` edge and a `primaryLight` label (4.6:1 in light mode).
- **Unselected:** `textSecondary` label on the track (7.3:1 in light mode).
- **Pressed:** scale 0.97. **Focus:** the 2px `tint` ring. The selection moves with a 150 ms cross-fade, not a slide; with reduce motion it is instant.
- **Loading:** keep the control live. Only the list below shows a skeleton, so a slow period does not freeze the control.
- The visible segment is 32 tall and the hit area extends to 44 vertically; segments are never narrower than 44.

**Accessibility**
- Period: `radiogroup` labelled "Period", each segment a `radio` ("24 hours" as the accessible name, "24h" on screen).
- Tabs: `tablist`, each segment a `tab` with `selected`, controlling the list below.

**Do**
- Reset scroll to the top when the period changes, and keep the same sort.

**Don't**
- Don't use more than four segments, and don't colour a segment by what it shows (no red "Losers" tab): green and red mean a market move, never a selection.
''')

# ---- MarketStatCard -------------------------------------------------------------
C['MarketStatCard']=(doc('Markets',270,'Market stat card',f'''<div class="caption tcx-secondary">Market-wide figures, three to a row</div>
<div class="tcx-scroller">{''.join(stat_card(*s) for s in STATS)}</div>
<div class="caption tcx-secondary">Loading</div>
<div class="tcx-scroller">{stat_skel()*3}</div>
<div class="caption tcx-secondary">One figure unavailable</div>
<div class="tcx-scroller">{stat_card(*STATS[0])}{stat_unavailable('24h volume')}{stat_card(*STATS[2])}</div>'''),
'''# MarketStatCard

One market-wide figure with its 24h move and a trend: Market cap, 24h volume, BTC dominance. They sit three to a row at the top of Markets.

**Provide:** a label, the figure as a pre-formatted string with a compact suffix ($2.41T, $89.42B, 52.68%), the 24h change as a signed decimal, and the series for the sparkline.

**Anatomy**
- `surface`, 1px `border`, `radius-card`, `pad-card` (12). Three cards share the row with an 8 gap (`gap-row`), so each is about 115 wide at 393.
- Top to bottom: the label (`caption`, `textSecondary`), the figure (`figure`, 15, tabular), then a foot row with the change (`captionStrong`, ▲ or ▼) on the left and a 24 tall sparkline on the right, in `success` or `danger` with a faint fade underneath.
- No coin logo, no card background colour. BTC dominance does not get a Bitcoin orange.

**States**
- **Default:** as above. Press is not defined: these cards inform, they don't navigate.
- **Loading:** a skeleton in the same three-line layout.
- **Unavailable:** an en dash for the figure and "Not available right now" below. Never show 0 for a missing figure.
- **Stale:** if the data is older than a few minutes, the whole row gets a quiet "Updated 14:02" in `caption` under it, and the ErrorBanner is shown if a refresh failed.

**Accessibility**
- Each card is one element reading "Market cap $2.41T, up 2.35 percent in 24 hours". The sparkline is decorative.
- The figure stays on one line: scale it down one step before cutting digits.

**Do**
- Format large figures with one compact suffix (K, M, B, T) and two decimals.

**Don't**
- Don't use the green or red of the change as a card or border colour; it applies to the change and the trend line only.
- Don't link the card anywhere unless there is a screen for it.
''')

# ---- WatchStar ------------------------------------------------------------------
C['WatchStar']=(doc('Markets',250,'Watch star',f'''<div class="caption tcx-secondary">Not watching, then watching. The dashed square is the 44 hit area.</div>
<div class="tcx-row" style="gap:24px"><div style="outline:1px dashed var(--borderStrong);border-radius:4px">{star(False,'Add Bitcoin to watchlist',True).replace('<button ','<button style="margin:0" ')}</div><div style="outline:1px dashed var(--borderStrong);border-radius:4px">{star(True,'Remove Bitcoin from watchlist',True).replace('<button ','<button style="margin:0" ')}</div></div>
<div class="caption tcx-secondary">In a table row (18pt icon)</div>
<div class="tcx-list"><div class="tcx-trow" style="grid-template-columns:1fr auto"><span class="bodyStrong">Bitcoin</span>{star(True,'Remove Bitcoin from watchlist')}</div><div class="tcx-trow" style="grid-template-columns:1fr auto"><span class="bodyStrong">Ethereum</span>{star(False,'Add Ethereum to watchlist')}</div></div>'''),
'''# WatchStar

The toggle that adds a coin to, or removes it from, the user's watchlist. It lives in the last column of the Markets table and on the coin screen.

**Provide:** whether the coin is watched, the coin's name for the label, and a handler that returns the new state.

**Anatomy**
- A star icon, 18pt in table rows and 22pt on a coin screen, inside a 44×44 hit area (`touch-target`). The visual is small; the target is not.
- **Off:** an outline star in `textSecondary` (7.3:1 on `surface` in light mode; marks need 3:1).
- **On:** a filled star in `tint`: 9.7:1 in dark mode and 5.0:1 in light. It is the only gold in the row, so it reads as "mine".

**Behaviour**
- It is a toggle: `accessibilityRole="button"` with `accessibilityState.checked` (web: `aria-pressed`). The label names the action and the coin, "Add Bitcoin to watchlist", and flips to "Remove Bitcoin from watchlist" when on.
- The change applies at once (optimistic, a light haptic) and rolls back with a toast ("Couldn't update your watchlist. Try again.") if the request fails. A toast confirms the first add only: "Added to watchlist".
- With reduce motion, no scale pop; the fill swaps instantly.
- Tapping the star never opens the coin: the row's tap target excludes it.

**Don't**
- Don't use the star for anything else (favourites, ratings, rewards).
- Don't colour it green or red: gold is "mine", not a market move.
''')

# ---- NewBadge -------------------------------------------------------------------
C['NewBadge']=(doc('Markets',210,'New badge',f'''<div class="tcx-card" style="display:flex;flex-direction:column;gap:12px">
<div class="tcx-row"><span class="tcx-new">NEW</span><span class="caption tcx-secondary">The badge alone</span></div>
<div class="tcx-row" style="gap:6px"><span class="bodyStrong">Echelon Prime</span><span class="tcx-new">NEW</span></div>
<div class="tcx-row" style="gap:6px"><span class="caption tcx-secondary">PRIME</span><span class="tcx-new">NEW</span><span class="caption tcx-secondary">Listed 2h ago</span></div>
<div class="tcx-row" style="gap:8px"><h2 class="section" style="margin:0">New listings</h2><span class="tcx-live">LIVE</span></div></div>
<div class="caption tcx-secondary">NEW is gold on a wash. LIVE stays green: it means real-time data, NEW means a recent listing.</div>'''),
'''# NewBadge

Marks a coin listed recently. In the CEO's references it is a blue pill; here it is gold-toned, because blue is not in our palette and gold is the colour of things worth looking at.

**Provide:** nothing but the coin's listing time: show the badge while the coin is under 7 days old (the threshold is a product call, see the data list in DESIGN.md).

**Anatomy**
- 14 tall, `radius-full`, a `primarySoft` wash layered over `surface`, a 1px `primaryBorder` edge, and the word NEW in `primaryLight`, 10pt bold, uppercase, 0.4 tracking. 4.6:1 in light mode and 10:1 in dark.
- It sits after the ticker on the coin's second line, never in its own column, so it costs no row width. On a screen title it sits after the title.
- LIVE (green fill) and NEW are the only uppercase labels besides the tab bar.

**States**
- Static. It does not pulse, and it disappears when the coin ages out.

**Accessibility**
- The badge is read as part of the row: "Echelon Prime, new, listed 2 hours ago". It is not a separate focus stop.
- It never carries meaning alone: the "Listed" column says when.

**Do**
- Put it on a `surface`, so the contrast numbers above hold.

**Don't**
- Don't use blue or purple, and don't use a solid gold fill: ten solid gold chips in a table would out-shout the single gold fill the screen is allowed.
''')

# ---- CoinTable ------------------------------------------------------------------
tbl_note=lambda t:f'<div class="caption tcx-secondary">{t}</div>'
C['CoinTable']=(doc('Markets',1800,'Coin table',
 tbl_note('Trailing column: volume (Gainers, Losers)')+coin_table(GAIN[:3],'volume','Top gainers')+
 tbl_note('Trailing column: listing time, with the NEW badge (New listings)')+coin_table(NEWL[:3],'listed','New listings',new_all=True)+
 tbl_note('Trailing column: the watch star (Markets, Watchlist)')+coin_table(MKT[:3],'watch','All coins')+
 tbl_note('Loading')+table_skeleton(3)+
 tbl_note('Error, with the last prices kept on screen')+err_banner("Prices didn't refresh","Showing prices from 14:02. Check your connection, then try again.")+coin_table(MKT[:2],'watch','All coins, cached')+
 tbl_note('Empty: a filter with no matches')+empty_card('search','No coins match these filters','Try a different filter, or clear them to see every coin.','Clear filters')),
'''# CoinTable

A ranked, scannable list of coins. A header row, then one **RankedCoinRow** per coin. It carries Markets (All coins), Gainers, Losers, New listings and Watchlist; only the last column changes.

**Provide:** the rows (rank, name, ticker, price as a formatted string, the 24h change as a signed decimal, a 7-day series, and the trailing value), the trailing kind, and the loading and error state.

**Columns** (6 between columns; 393 wide: 361 for the card, 343 inside after 8 of side padding. Table rows use `space-sm` side padding, not `pad-card`, because a ranked table is the densest thing in the app)

| Column | Width | Content |
|---|---|---|
| Rank | 12 | `caption`, `textSecondary`, tabular |
| Coin | fills the rest | a 24 logo (`size-coin-logo`), the name (`bodyStrong`, truncates with an ellipsis), the ticker (`caption`, `textSecondary`) |
| Price | 70 | `body`, tabular, right-aligned. Prices under $0.001 use a subscript zero count: $0.00001234 shows as "$0.0₄1234" (four zeros), so it fits 70. The full value is on the coin screen and in the accessible label |
| 7d | 28 | a 1.5px sparkline, 20 tall |
| 24h | 58 | a change pill: `successSoft` or `dangerSoft`, `captionStrong`, **signed** ("+1.41%", "−0.02%" with a true minus) |
| Trailing | 50 (44 for the star) | one of **volume** ("$856.21M", `caption`), **listed** ("2h ago", `caption`, with the NEW badge after the ticker), or **watch** (the WatchStar) |

- Rows are 52 tall (`size-row-table`), the header is 28. Rows are separated by a hairline `border`, inside one `surface` card with `radius-card`. The header uses `caption` in `textSecondary` (the 11 pt table-header use D-013 allows), sentence case ("Price", "7d", "24h", "Volume", "Listed", "Watch").
- The whole row is one pressable that opens the coin. The WatchStar is its own 44×44 target inside it, so a tap on the star never opens the coin.
- The sparkline's colour comes from the series itself (its first and last point), not from the 24h pill, because a coin can be up on the week and down on the day. With fewer than two points, leave the cell empty.
- In a table the **sign** (+ or −) is the non-colour cue for direction. A ▲ would cost 10 pt per row. Everywhere else the ▲ or ▼ rule stands.

**States**
- **Loading:** a skeleton in the same grid (rank, logo and two lines, price, trend, pill, trailing). The header stays live. Skeleton rows keep the 52 height, so nothing jumps when data arrives.
- **Error:** an ErrorBanner above the table says what happened and the time of the cached prices, with Retry. The last good rows stay below it.
- **Empty:** an EmptyState inside the card with the cause and the fix: "No coins match these filters", "Clear filters". On Watchlist the empty state is different (see the screen).
- **Partial:** if volume or the series is missing for some coins, show an en dash or leave the sparkline empty; never a 0.
- **Live update:** a changed price tints for 400 ms and never reflows the row.

**Accessibility**
- The table is a `table`, with column headers. Each row's label is the whole sentence: "Bitcoin, $67,234.00, up 1.41 percent, in your watchlist".
- Type: prices and changes are tabular. At the largest Dynamic Type, the 7d column is dropped before anything else wraps, and the rank column goes next.

**Do**
- Format prices by magnitude (two decimals above $1, significant digits below), with the currency symbol.
- Keep the sort stable between refreshes; re-sort only when the user asks.

**Don't**
- Don't use colour for the volume or listed columns, and don't add a sixth column: rank, coin, price, trend, change and one trailing value is the ceiling at 393.
- Don't render a separate card per row; rows share one card, as the ListRow does.
''')

# ---- HoldingCard is above; TransactionShortcuts ---------------------------------
SHORT=[('list','All',None,None),('hourglass','Pending',2,'pending'),('refresh','In process',1,'pending'),('circlecheck','Successful',None,None),('circlex','Failed',1,'failed')]
def shortcuts(counts=True,current=None):
    out=[]
    for ic_,lab,n,k in SHORT:
        cnt=f'<span class="tcx-short__count tcx-short__count--{k}" aria-hidden="true">{n}</span>' if (counts and n) else ''
        aria=f'{lab}{f", {n}" if (counts and n) else ""}'
        out.append(f'<button class="tcx-short tcx-press"{" aria-current=\"true\"" if lab==current else ""} aria-label="{aria}">{cnt}{ic(ic_)}<span class="captionStrong">{lab}</span></button>')
    return '<nav class="tcx-shortcuts" aria-label="Transactions by status">'+''.join(out)+'</nav>'
C['TransactionShortcuts']=(doc('Content',330,'Transaction shortcuts',
 section('Transactions')+shortcuts()+'<div class="caption tcx-secondary">Without counts (while they load, or when the API has none)</div>'+shortcuts(False)),
'''# TransactionShortcuts

Five status filters into the transaction history, at the end of Home: All, Pending, In process, Successful, Failed. Each opens History with that status already applied.

**Provide:** the five statuses (fixed order), and optionally a count for each: the number of Pending, In process and Failed transactions.

**Anatomy**
- Five equal tiles with an 8 gap, 56 tall, `surface`, 1px `border`, `radius-tile`. An 18pt icon over a one-word label.
- **Icons are neutral**: `textSecondary` for all five. The reference colours each icon; we don't, because colour here would mean nothing the label doesn't already say. Colour appears only where it carries meaning: a **count badge** on Pending and In process (`warning` on a `primarySoft` wash) and on Failed (`danger` on `dangerSoft`). Successful never gets a badge, since there is nothing to act on.
- Labels are `captionStrong` (11), the one place 11 pt carries a navigation label. They are single words of up to 10 characters, and "In process" and "Successful" do not fit at 13 in a fifth of the row. They are repeated in full in the accessible label.
- Icons: List (All), Hourglass (Pending), RefreshCw (In process), CircleCheck (Successful), CircleX (Failed).

**States**
- Default, pressed (scale 0.97), and focus. When History is open with a status applied, the matching tile in this row is not highlighted (the row is only on Home).
- **No counts:** the badges are simply omitted. Counts are an enhancement; the row works without them.
- **Loading:** the five tiles are drawn at once; only the badges wait.

**Accessibility**
- Each tile reads "Pending, 2". The row is a navigation landmark, "Transactions by status".
- Touch: 56 tall by about 66 wide, over the 44 minimum.

**Do**
- Keep the order. It runs from everything, through what's waiting, to the outcomes.

**Don't**
- Don't colour the icons per status, and don't add a sixth tile; "Cancelled" is part of Failed here.
''')

# ---- ReferralCodeCard -----------------------------------------------------------
def copyfield(txt,kind='code',copied=False,label='Copy'):
    cls='figure tcx-code tcx-num' if kind=='code' else 'body tcx-ellipsis'
    ico=f'<span class="tcx-up">{ic("check")}</span>' if copied else ic('copy')
    return f'<div class="tcx-copyfield"><span class="{cls}">{txt}</span><button class="tcx-copyfield__btn tcx-press" aria-label="{"Copied" if copied else label}">{ico}</button></div>'
def ref_code_card(copied=None,loading=False):
    code=copyfield('TX8246','code',copied=='code','Copy referral code') if not loading else '<div class="tcx-skel" style="height:40px;border-radius:12px"></div>'
    link=copyfield('tencoinx.com/ref/TX8246','link',copied=='link','Copy referral link') if not loading else '<div class="tcx-skel" style="height:40px;border-radius:12px"></div>'
    dis=' aria-disabled="true"' if loading else ''
    return f'''<section class="tcx-card" aria-label="Your referral code"{" aria-busy=\"true\"" if loading else ""} style="display:flex;flex-direction:column;gap:12px">
  <div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><span class="bodyStrong">Your referral code</span><div style="width:152px">{code}</div></div>
  <div style="display:flex;flex-direction:column;gap:6px"><span class="bodyStrong">Your referral link</span>{link}</div>
  <div class="tcx-refgrid"><button class="tcx-btn tcx-btn--primary tcx-press"{dis}>{ic("share")}Share invitation</button><button class="tcx-btn tcx-btn--secondary tcx-btn--icon tcx-press"{dis} aria-label="Show QR code">{ic("qr")}</button></div>
  <div class="tcx-targets" role="group" aria-label="Share with"><button class="tcx-target tcx-press"><span class="tcx-target__well">{ic("chat")}</span><span class="caption">WhatsApp</span></button><button class="tcx-target tcx-press"><span class="tcx-target__well">{ic("send")}</span><span class="caption">Telegram</span></button><button class="tcx-target tcx-press"><span class="tcx-target__well">{ic("sms")}</span><span class="caption">SMS</span></button><button class="tcx-target tcx-press"><span class="tcx-target__well">{ic("more")}</span><span class="caption">More</span></button></div>
</section>'''
C['ReferralCodeCard']=(doc('Referral',500,'Referral code card',ref_code_card()+'<div class="caption tcx-secondary">After tapping copy on the code</div>'+ref_code_card('code')),
'''# ReferralCodeCard

Everything the user needs to invite a friend, in one card: their code, their link, the one Share button, a QR code, and quick share targets. **Designed only: Refer & Earn has no backend yet (D-013).**

**Provide:** the referral code and the link (both from the server), and handlers for copy, the system share sheet, the QR sheet, and each share target.

**Anatomy**
- A `surface` card (`pad-card` 12, `radius-card`), top to bottom: the code row, the link row, the action row, the share targets.
- **Code and link** are read-only copy fields: 40 tall, `inputBg`, a 1px `borderStrong` edge, `radius-tile`. The code is `figure` with 1pt tracking so TX8246 reads as characters; the link is `body` and truncates with an ellipsis in the middle of the path, never at the host. Each has a 44×44 copy button inside the field.
- **Share invitation** is the screen's one primary action: a gold button 48 tall with the share icon. Beside it a secondary 48×48 icon button shows the QR code in a sheet.
- **Share targets**: WhatsApp, Telegram, SMS and More, each a 36 `surfaceLight` well with a `caption` label and a 44 minimum target. The wells use neutral lucide icons (message, send, message-square, ellipsis): brand logos and their brand colours are not part of the palette and not in lucide. The labels say which app.

**States**
- **Copied:** the copy icon becomes a check in `success`, "Copied" is announced as a status, and a light haptic fires. It reverts after 2 s. With reduce motion the swap is instant.
- **Loading:** two skeleton fields; Share is disabled until the code exists.
- **Error:** "We couldn't load your code. Check your connection and try again." with Retry in place of the fields.
- **Share cancelled:** nothing happens. No toast.

**Accessibility**
- Copy buttons say what they copy: "Copy referral code", "Copy referral link". The Share button's name is its visible label. The QR button is "Show QR code".
- The code is read character by character ("T X 8 2 4 6") via `accessibilityLabel`.

**Do**
- Share a message that names TenCoinX and carries the link; let the system sheet add the rest.

**Don't**
- Don't put the code in a share target's URL without the link's tracking path, and don't colour share targets by brand.
- Don't show a second gold-filled button.
''')

# ---- StatStrip ------------------------------------------------------------------
def stat_strip(vals=('12','8','₦56,400','₦12,300')):
    cells=[('users','Friends invited'),('shieldcheck','Active referrals'),('coins','Total earned'),('hourglass','Pending')]
    return '<section class="tcx-statstrip" aria-label="Your referrals">'+''.join(f'<div class="tcx-statstrip__cell" role="group" aria-label="{l}, {v}">{ic(i)}<span class="figure tcx-num tcx-ellipsis">{v}</span><span class="caption tcx-secondary">{l}</span></div>' for (i,l),v in zip(cells,vals))+'</section>'
FACTS=[('percent','20%','Commission rate'),('layers','5','Commissions per friend'),('infinity','No limit','Friends you can invite')]
def facts_strip(loading=False):
    # The rate, the limit and the friends rule come from the server: while it loads, the figures are skeleton blocks.
    cell=lambda i,v,l:(f'<div class="tcx-statstrip__cell" role="group" aria-label="{l}, {v}">{ic(i)}'+('<div class="tcx-skel" style="width:48px;height:15px;margin:3px 0 2px"></div>' if loading else f'<span class="figure tcx-num tcx-ellipsis">{v}</span>')+f'<span class="caption tcx-secondary">{l}</span></div>')
    return f'<section class="tcx-statstrip tcx-statstrip--facts" aria-label="Programme facts"{" aria-busy=\"true\"" if loading else ""}>'+''.join(cell(*c) for c in FACTS)+'</section>'
C['StatStrip']=(doc('Referral',420,'Stat strip','<div class="caption tcx-secondary">Four figures: the Refer &amp; earn summary</div>'+stat_strip()+'<div class="caption tcx-secondary">No referrals yet</div>'+stat_strip(('0','0','₦0.00','₦0.00'))+'<div class="caption tcx-secondary">Three facts: the programme at a glance (all from the server)</div>'+facts_strip()+'<div class="caption tcx-secondary">Facts while they load</div>'+facts_strip(True)),
'''# StatStrip

Four numbers in a row that summarise a programme: friends invited, active referrals, total earned and pending. Used on Refer & Earn; it is generic enough for any short set of related figures. A **three-cell facts variant** (`statstrip--facts`) states the programme's terms at a glance, under the headline on Refer & earn and on Referral rules: commission rate, commissions per friend, and how many friends you can invite.

**Provide:** four (or, for facts, three) label and value pairs. Money values are strings already formatted with the currency symbol; counts are integers. **For the facts, the rate (20%), the limit (5) and the friends rule are read from the server; the design never hard-codes them.**

**Anatomy**
- One `surface` card, `radius-card`, four equal cells divided by hairline `border` rules. Each cell is left-aligned: a 16pt neutral icon in `textSecondary`, the value in `figure` (15, tabular), the label in `caption` in `textSecondary`, wrapping to two lines.
- Icons are neutral. Pending is not drawn in `warning` here: it is a figure, not a status.
- Values never wrap; they truncate only as a last resort, and the type steps down first.

**States**
- **Zero:** the real zeros, "0" and "₦0.00". An empty programme is not an error.
- **Loading:** a skeleton block per value, labels stay (the facts variant shows the same).
- **Error:** an en dash for each value and a Retry in the section above, not four separate errors.
- **Facts cells** are the same cell: a 16 neutral icon (percent, layers, infinity), the value in `figure` ("20%", "5", "No limit"), the label in `caption` ("Commission rate", "Commissions per friend", "Friends you can invite"). Three cells share the width, so each label wraps to two lines at most. The reference puts the label above the value and draws coloured icon discs; ours keeps the StatStrip order (value, then label) and neutral icons.

**Accessibility**
- Each cell reads as "Total earned, 56,400 naira". The strip is a group labelled "Your referrals" (the facts strip: "Programme facts").

**Do**
- Keep the order from the front of the funnel (invited) to the money (earned, pending).

**Don't**
- Don't turn it into four tappable cards; if the numbers need drilling into, add a "View referrals" link below.
''')

# ---- StepFlow -------------------------------------------------------------------
STEPS=[('Share your link','Send your code or link to a friend.'),('A friend joins','They sign up with your code and verify their identity.'),('They trade','Their eligible trades count.'),('You earn 20%','You earn 20% of the trading fee, up to 5 times per friend.')]
def step_flow(terms=True):
    li=''.join(f'<li class="tcx-step"><span class="tcx-step__n bodyStrong" aria-hidden="true">{i+1}</span><div><div class="bodyStrong">{t}</div><div class="caption tcx-secondary">{d}</div></div></li>' for i,(t,d) in enumerate(STEPS))
    return f'<section class="tcx-card" aria-label="How it works" style="display:flex;flex-direction:column;gap:12px"><div class="tcx-section"><h2 class="headline" style="margin:0">How it works</h2>{f'<a class="tcx-link bodyStrong" href="#">Referral terms{ic("chev","16")}</a>' if terms else ''}</div><ol class="tcx-steps">{li}</ol></section>'
C['StepFlow']=(doc('Referral',330,'Step flow',step_flow()),
'''# StepFlow

"How it works": an ordered sequence the user follows, so numbering is the right device here (it is a real sequence, not a list of features).

**Provide:** the steps in order, each with a short title and one line of explanation, and the route for the terms. Step 4 states the rate and the limit as the programme does ("You earn 20% of the trading fee, up to 5 times per friend."); both come from the server.

**Anatomy**
- A `surface` card with a `headline` title and, optionally, a "Referral terms" link in `primaryLight` on the right. On the Referral rules screen the link is left out, because that screen is the terms.
- A vertical list. Each step is a 24 numbered circle (a `primarySoft` wash over `surface`, a `primaryBorder` edge, the digit in `primaryLight`, tabular) joined to the next by a 1px `borderStrong` line, then the title in `bodyStrong` and the explanation in `caption`.
- Vertical rather than the reference's four across: at 393 a horizontal row leaves each step 70 wide, which forces the text under 11 pt or into four lines. Vertical keeps the step title at 13.

**States**
- Static. It does not animate. If the rate or limit is unknown, step 4 reads "You earn a share of the trading fee".

**Accessibility**
- It is an ordered list (`ol`), so a screen reader says "list, 4 items" and "1 of 4". The digit circles are decorative and hidden from it, so the number is not read twice.

**Do**
- Keep each title to two or three words, a verb or a short noun phrase.
- Show the rate and any limits ("on eligible trades") exactly as the programme terms define them.

**Don't**
- Don't number things that aren't a sequence, and don't use arrows between steps: the order is the numbering.
''')

# ---- ReferralWalletCard ---------------------------------------------------------
def ref_wallet(amount='₦44,100.00',sub='Available to withdraw',zero=False,loading=False):
    fig='<span class="tcx-skel" style="width:96px;height:24px"></span>' if loading else f'<span class="title tcx-num {"tcx-secondary" if zero else "tcx-gold"}">{amount}</span>'
    return (f'<button class="tcx-refwallet tcx-press"{" aria-busy=\"true\"" if loading else ""} aria-label="Referral wallet, {sub.lower()}, {"loading" if loading else amount}"><span class="tcx-refwallet__well">{ic("wallet")}</span><span class="tcx-refwallet__text"><span class="headline" style="display:block">Referral wallet</span><span class="caption tcx-secondary">{sub}</span></span>'
            f'{fig}<span class="tcx-chev">{ic("chev")}</span></button>')
C['ReferralWalletCard']=(doc('Referral',230,'Referral wallet card',ref_wallet()+'<div class="caption tcx-secondary">Nothing earned yet</div>'+ref_wallet('₦0.00','Nothing to withdraw yet',True)),
'''# ReferralWalletCard

The commission the user has earned from referrals and can take out. It is the one money figure on Refer & Earn, so it takes the screen's gold border. **Designed only: it moves money, so it needs a product spec before it is built (D-013).**

**Provide:** the withdrawable balance (a decimal string), and the route to the withdrawal flow.

**Anatomy**
- `surface`, `radius-hero` (16), a 1px `primaryBorder`, and in light mode `shadow-hero`: the same framing as the HeroCard, because it plays the same role on this screen.
- Left to right: a 36 `surfaceLight` well with a `tint` wallet icon; the title "Referral wallet" (`headline`) over "Available to withdraw" (`caption`, `textSecondary`); the amount in `title` (18, tabular) in `primaryLight`; a chevron.
- The whole card is one pressable that opens the withdrawal flow. There is no separate Withdraw button, so the screen keeps one primary action (Share invitation).
- It is pinned at the bottom of Refer & earn, as in the CEO's reference (that screen is pushed, so there is no tab bar), so the balance is always in view. Tapping it opens the ReferralWalletScreen, where Withdraw lives.

**States**
- **Zero:** "₦0.00" in `textSecondary` and "Nothing to withdraw yet". The card stays, so the user can see what they will earn; it still opens the wallet, which explains.
- **Loading:** a skeleton for the amount. **Hidden balances:** `••••••`, like every money figure in the app.
- **Error:** an en dash for the amount and an inline Retry. Never show 0 for an unknown balance.

**Accessibility**
- Label: "Referral wallet, available to withdraw, 44,100 naira". Role button.

**Do**
- Show the amount in the currency the wallet is held in. **Which currency that is (naira, dollars or the coin) is an open point:** the figures here are naira only because the reference's are.

**Don't**
- Don't add a gold-filled Withdraw button next to Share, and don't let this card compete with another gold border on the same screen.
''')

# ---- Create account form (CEO reference IMG-20261211-WA0013, with one Full name field: D-013) ----
I['arrowright']='<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'
I['ticket']='<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>'
REQ='<span class="tcx-req" aria-hidden="true">*</span>'
def su_label(text,idn,req=True,opt=False):
    tail=REQ if req else ('<span class="body tcx-secondary"> (Optional)</span>' if opt else '')
    return f'<label class="bodyStrong" for="{idn}">{text}{tail}</label>'
def su_field(label,idn,control,req=True,opt=False,hint=None,err=None):
    e=f'<span class="caption tcx-down" id="{idn}-e" role="alert">{err}</span>' if err else ''
    h=f'<span class="caption tcx-secondary" id="{idn}-h">{hint}</span>' if hint and not err else ''
    return f'<div class="tcx-field">{su_label(label,idn,req,opt)}{control}{e}{h}</div>'
def su_input(idn,icon,attrs,value=None,err=False,hint=False,toggle=False,req=True):
    desc=f' aria-describedby="{idn}-e"' if err else (f' aria-describedby="{idn}-h"' if hint else '')
    v=f' value="{value}"' if value is not None else ''
    inv=' aria-invalid="true"' if err else ''
    rq=' required aria-required="true"' if req else ''
    end=(f'<button type="button" class="tcx-inputwrap__eye tcx-press" aria-label="Show password" aria-pressed="false">{ic("eyeoff","18")}</button>' if toggle else '')
    return (f'<div class="tcx-inputwrap tcx-inputwrap--icon"{" data-invalid=\"true\"" if err else ""}>'
            f'<span class="tcx-inputwrap__lead">{ic(icon,"18")}</span>'
            f'<input class="tcx-input" id="{idn}" {attrs}{v}{inv}{rq}{desc}>{end}</div>')
def su_phone(idn,value=None,err=None):
    v=f' value="{value}"' if value else ''
    inv=f' aria-invalid="true" aria-describedby="{idn}-e"' if err else ''
    return (f'<div class="tcx-inputwrap tcx-inputwrap--icon"{" data-invalid=\"true\"" if err else ""}>'
            f'<button type="button" class="tcx-country tcx-press" aria-label="Country code, Nigeria, plus 234. Change country">'
            f'<span class="tcx-country__flag" aria-hidden="true">🇳🇬</span><span class="bodyStrong tcx-num">+234</span>{ic("chevdown","14")}</button>'
            f'<span class="tcx-inputwrap__lead">{ic("phone","18")}</span>'
            f'<input class="tcx-input tcx-num" id="{idn}" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="Enter phone number"{v}{inv} required aria-required="true"></div>')
def su_check(idn,doc_name,checked=False,err=None):
    box=f'<span class="tcx-check__box" aria-hidden="true">{ic("check","14") if checked else ""}</span>'
    e=f'<span class="caption tcx-down tcx-check__err" id="{idn}-e" role="alert">{err}</span>' if err else ''
    return (f'<div class="tcx-check"><label class="tcx-check__row tcx-press" for="{idn}">'
            f'<input type="checkbox" class="tcx-check__input" id="{idn}"{" checked" if checked else ""} required aria-required="true"{" aria-invalid=\"true\" aria-describedby=\""+idn+"-e\"" if err else ""}>'
            f'{box}<span class="body">I agree to the TENCOINX <a class="tcx-link-u" href="#">{doc_name}</a>{REQ}</span></label>{e}</div>')
def create_form(state='empty'):
    """state: empty | error | ready"""
    s=state; err=s=='error'; ready=s=='ready'; filled=err or ready
    name=su_input(f'n{s}','userround','autocomplete="name" autocapitalize="words" placeholder="Enter your full name"','Emma Paul' if filled else None,hint=True)
    phone_=su_phone(f'p{s}','803 123 4567' if filled else None)
    email=su_input(f'e{s}','mail','type="email" inputmode="email" autocomplete="email" autocapitalize="none" placeholder="Enter your email address"',
                   'emma.paul@gmail' if err else ('emma.paul@gmail.com' if ready else None),err=err)
    invite=su_input(f'i{s}','ticket','autocomplete="off" autocapitalize="characters" placeholder="Enter invitation code"','TCX-EMMA24' if ready else None,req=False)
    pw=su_input(f'w{s}','lock','type="password" autocomplete="new-password" placeholder="Create a password"','tencoin2026' if filled else None,hint=True,toggle=True)
    cpw=su_input(f'c{s}','lock','type="password" autocomplete="new-password" placeholder="Confirm your password"',
                 'tencoin2025' if err else ('tencoin2026' if ready else None),err=err,toggle=True)
    btn=(f'<button class="tcx-btn tcx-btn--primary tcx-btn--block tcx-press"{"" if ready or err else " aria-disabled=\"true\""}>Continue{ic("arrowright","18")}</button>')
    return f'''<form class="tcx-form tcx-form--signup" aria-label="Create account" novalidate onsubmit="return false">
{su_field('Full name',f'n{s}',name,hint='As it appears on your ID. You need it to verify your identity.')}
{su_field('Phone number',f'p{s}',phone_)}
{su_field('Email address',f'e{s}',email,err='Enter a full email address, like emma@example.com.' if err else None)}
{su_field('Invitation code',f'i{s}',invite,req=False,opt=True)}
{su_field('Password',f'w{s}',pw,hint='8 or more characters, with a letter and a number.')}
{su_field('Confirm password',f'c{s}',cpw,err="Passwords don't match. Type the same password again." if err else None)}
<div class="tcx-checks">{su_check(f't{s}','Terms and Conditions',ready,'Accept the Terms and Conditions to continue.' if err else None)}{su_check(f'v{s}','Privacy Policy',ready or err)}</div>
{btn}
<p class="body tcx-legal" style="margin:0">Already have an account? <a class="tcx-link-inline" href="#">Log in</a></p>
</form>'''
C['CreateAccountForm']=(doc('Input',1000,'Create account form','<div class="caption tcx-secondary">Empty: Continue is dimmed until the required fields have a value</div>'+create_form('empty')+'<div class="caption tcx-secondary" style="margin-top:12px">With errors, after Continue: every field keeps what was typed</div>'+create_form('error')),
'''# CreateAccountForm

The sign-up form, built from the CEO's reference (`references/ceo-2026-12-11/signup.jpg`) with one change: **one Full name field** in place of First name, Middle name and Last name (D-013). Every form in the app that asks who someone is asks for one "Full name".

**Provide:** the six values and two agreements, field errors from the server, and the submit handler. The API takes one `fullName`. Where a provider (KYC, a bank, a card issuer) needs name parts, the backend takes them from the verified identity record; the app never splits the name.

**Anatomy, top to bottom (as in the reference)**
1. **Full name** \\* with a person icon. Placeholder "Enter your full name". Hint: "As it appears on your ID. You need it to verify your identity."
2. **Phone number** \\* with a country button (flag, "+234", a chevron) then a divider, a phone icon and the number. The country button opens the country sheet; Nigeria is the default.
3. **Email address** \\* with a mail icon.
4. **Invitation code** (Optional) with a ticket icon. Prefilled when the app is opened from an invite link.
5. **Password** \\* with a lock icon and an eye button. Hint: "8 or more characters, with a letter and a number." (the server rule).
6. **Confirm password** \\* with a lock icon and an eye button.
7. Two agreement checkboxes, each required: "I agree to the TENCOINX **Terms and Conditions**" and "I agree to the TENCOINX **Privacy Policy**". The document names are underlined links in `primaryLight` that open the document in a sheet without losing what was typed.
8. One primary button, **Continue** with a trailing arrow, full width.
9. "Already have an account? **Log in**", centred.

**Field pattern**
- Label above in `bodyStrong`; a required field ends in a `danger` asterisk; the optional field says "(Optional)" in `textSecondary`. The asterisk is decoration: the input carries `required`.
- Field: 48 tall, `inputBg`, 1px `borderStrong`, `radius-tile`; an 18 pt leading icon in `textSecondary`, 12 from the left edge; the value in `body`; placeholder in `textMuted`.
- Eye button: 18 pt eye-off icon, a 44 pt hit area, label "Show password" (then "Hide password").
- Checkbox: 20 pt box, `radius` 6, 1.5px `borderStrong`; checked fills with `tint` and shows the check in `onPrimary`. The whole row is the hit area (at least 44 tall).
- Gaps: 12 between fields, 4 between a label, its field and its hint.

**States**
- **Empty:** Continue is dimmed (`aria-disabled`) until every required field has a value and both boxes are ticked. It still responds to a press by listing what is missing.
- **Focus:** a 1.5px `tint` border.
- **Error:** a `danger` border and a `caption` message under the field that names the fix ("Passwords don't match. Type the same password again."). The field keeps what was typed. Validate on blur and on Continue; never block typing. An unticked agreement gets its message under the row.
- **Submitting:** the button shows its spinner at the same width; the form is read-only.
- **Server error:** a banner above the form for what no single field explains.

**Keyboards and autofill:** Full name `textContentType="name"`, word capitalisation; Phone `phone-pad`, `telephoneNumber`; Email `email-address`, no capitalisation; Invitation code upper case, no autocorrect; both passwords `newPassword`, secure entry.

**Accessibility:** every field has a real label linked to its input; errors are linked with `aria-describedby` and announced; the country button reads "Country code, Nigeria, plus 234. Change country".

**Don't**
- Don't ask for first, middle and last name as separate fields.
- Don't rely on the placeholder as the label.
- Don't put a tab bar on this screen: the user is not signed in.
''')
# ====================================================================================
# Screens: 393 pt phone compositions from the components above
# ====================================================================================
def phone(body,tab='Home',bar=True,min_h=852,label='Screen',foot=None):
    foot=foot if foot is not None else (tabbar(tab) if bar else '<div style="height:28px"></div>')
    return (f'<div class="tcx-phone" style="min-height:{min_h}px" role="group" aria-label="{label}">'
            f'<div class="tcx-status" aria-hidden="true"><span>9:41</span><i class="tcx-status__batt"></i></div><div class="tcx-phone__body">{body}</div>{foot}</div>')
def screens(items):
    """items: (body, tab, theme, caption, kwargs). Each phone sits in its own data-theme panel with a Dark or Light label."""
    out=[]
    for body,tab,theme,cap,kw in items:
        label=theme.title()+(f': {cap}' if cap else '')
        out.append(f'<div class="tcx-themed tcx-themed--screen" data-theme="{theme}"><div class="caption tcx-secondary tcx-themelabel">{label}</div>{uniq(phone(body,tab,label=label,**kw))}</div>')
    return '<div class="tcx-screens">'+''.join(out)+'</div>'
def screenbar(title,sub=None,back=True,end='',star_=False,badge=''):
    b=f'<button class="tcx-iconbtn tcx-press" aria-label="Back">{ic("back")}</button>' if back else ''
    st=f'<span class="tcx-gold" style="display:grid">{ic("star","24")}</span>' if star_ else ''
    s=f'<div class="caption tcx-secondary">{sub}</div>' if sub else ''
    return f'<header class="tcx-screenbar">{b}{st}<div class="tcx-screenbar__text"><div class="tcx-row" style="gap:8px;flex-wrap:nowrap"><h1 class="title" style="margin:0">{title}</h1>{badge}</div>{s}</div>{end}</header>'
def ibtn(icon,label): return f'<button class="tcx-iconbtn tcx-press" aria-label="{label}">{ic(icon)}</button>'
GAP='<div class="tcx-gap-section"></div>'

# ---- Home -----------------------------------------------------------------------
def home_body(hidden=False,state='verified'):
    cards=''.join(market_card(*m) for m in M)
    hold=''.join(holding_card(*w,hidden=hidden) for w in W)
    return (header(state)+hero(hidden)+tiles_html()+notice()+GAP+section('Market',True)+f'<div class="tcx-scroller">{cards}</div>'
            +GAP+section('My wallet')+f'<div class="tcx-scroller">{hold}</div>'+promo()+GAP+section('Transactions')+shortcuts(True))
home=screens([(home_body(),'Home','dark',None,{}),(home_body(),'Home','light',None,{}),(home_body(True,'review'),'Home','dark','balances hidden, identity check under review',{})])
C['HomeScreen']=(doc('Screens',1400,'Home screen',home,wide=True,themed=False),
'''# HomeScreen

The home tab, composed from the system's components. Updated for D-013: the full-name header, the crypto and fiat split in the hero, five action tiles, and the transaction-status shortcuts at the end. The second phone shows the same screen with balances hidden and the identity check under review.

**Primary action:** Buy, the first tile. The Pay disc in the tab bar is the second gold element and is part of the navigation.

**Provide (from the API):** the profile (full name, username, KYC state), the unread count, the total and the crypto and fiat split with 24h changes, a balance history series, the fiat balance in naira and its dollar equivalent, market prices, the user's wallets, and (optional) the count of pending, in-process and failed transactions.

- Order, top to bottom: Header, HeroCard, ActionTile row (Buy, Sell, Send, Receive, Convert), NoticeCard, Market (SectionHeader, three CoinCards), My wallet (SectionHeader, three HoldingCards), PromoCard, Transactions (SectionHeader, TransactionShortcuts), then TabBar.
- 16 screen padding, 10 between stacked blocks (`gap-stack`), 20 above each section header (`gap-section`).
- One orchestrated moment: the hero sparkline draws in, then its end dot pulses once. Nothing else animates on load.
- Every state is designed: skeletons on first load, cached data under an ErrorBanner on failure, the offline banner, and hidden balances across every figure. If the user has no transactions yet, the Transactions section is omitted.
- Convert has no backend flow yet (D-013): the tile is drawn, and until the flow exists it is disabled with a toast.
- Figures are the references' own example numbers; the app shows live data and never ships placeholder numbers.
''')

# ---- Markets --------------------------------------------------------------------
def mk_stats(kind='data'):
    if kind=='skeleton': return f'<div class="tcx-scroller">{stat_skel()*3}</div>'
    return f'<div class="tcx-scroller">{"".join(stat_card(*s) for s in STATS)}</div>'
def mk_movers(kind='data'):
    if kind=='skeleton':
        sk='<div class="tcx-coin" aria-hidden="true"><div class="tcx-row" style="gap:6px;flex-wrap:nowrap"><div class="tcx-skel" style="width:24px;height:24px;border-radius:999px"></div><div><div class="tcx-skel" style="width:40px;height:12px"></div><div class="tcx-skel" style="width:28px;height:10px;margin-top:4px"></div></div></div><div class="tcx-skel" style="width:70px;height:15px"></div><div class="tcx-skel" style="height:22px"></div></div>'
        return f'<div class="tcx-scroller">{sk*3}</div>'
    return f'<div class="tcx-scroller">{"".join(mover_card(*m) for m in MOVERS)}</div>'
filter_btn=f'<button class="tcx-iconbtn tcx-press" style="width:32px;height:32px;margin:-6px 0" aria-label="Sort and filter">{ic("filter","16")}</button>'
def markets_body(kind='data'):
    top=screenbar('Markets','Track the global crypto market',back=False,end=ibtn('search','Search coins'))
    all_end=f'<div class="tcx-row" style="gap:12px;flex-wrap:nowrap"><a class="tcx-link bodyStrong" href="#">View all{ic("chev","16")}</a>{filter_btn}</div>'
    if kind=='skeleton':
        return (top+chips()+mk_stats('skeleton')+GAP+section('Top gainers',end='<span></span>')+mk_movers('skeleton')+GAP+section('All coins',end='<span></span>')+table_skeleton(6))
    banner=err_banner("Prices didn't refresh","Showing prices from 14:02. Check your connection, then try again.") if kind=='error' else ''
    return (top+chips()+banner+mk_stats()+GAP+section('Top gainers')+mk_movers()+GAP+section('All coins',end=all_end)+coin_table(MKT,'watch','All coins'))
markets=screens([(markets_body(),'Market','dark',None,{}),(markets_body(),'Market','light',None,{}),(markets_body('skeleton'),'Market','dark','loading, skeletons in the exact layout',{}),(markets_body('error'),'Market','dark','error, the last prices stay on screen',{})])
C['MarketsScreen']=(doc('Screens',1300,'Markets screen',markets,wide=True,themed=False),
'''# MarketsScreen

The Market tab: the market at a glance, the day's biggest movers, and every coin in one scannable table. Shown in three states: the default, loading, and a failed refresh with the last prices kept.

**Primary action:** open a coin (every row is one tap). The one gold fill on screen is the active filter chip's wash and the Pay disc; the screen has no button because its job is to find a coin.

**Components:** ScreenBar (title and subtitle, a search button), FilterChip row (All coins, Gainers, Losers, New, Watchlist), three MarketStatCards, a SectionHeader and three CoinCards (mover variant) for Top gainers, a SectionHeader with a sort-and-filter button, the CoinTable (trailing: watch star), and the TabBar with Market active.

**Behaviour**
- The chips filter the all-coins table in place. "View all" next to Top gainers opens the Gainers screen, which has its own period selector and the volume column.
- The sort-and-filter button (36 drawn, 44 hit) opens a sheet with sort (market cap, price, 24h change, volume) and a price range. The sheet is not drawn here.
- Watching a coin from the table is optimistic and rolls back with a toast.

**States**
- **Loading:** skeletons in the exact layout: chips stay live, three stat skeletons, three mover skeletons, six table rows.
- **Error:** a `dangerSoft` ErrorBanner above the stats ("Prices didn't refresh. Showing prices from 14:02."), the cached data below, Retry in the banner.
- **Empty:** a chip with no results (for example Watchlist with nothing watched) shows the table's EmptyState: "No coins match these filters" and "Clear filters". See CoinTable.
- **Offline:** the slim offline banner under the title; the table shows the last prices.

**Data each screen needs (backend gaps to check)**
- Market cap, 24h volume and BTC dominance, each with a 24h change and a short series.
- Per coin: price, 24h change, 24h volume, market cap rank, and a 7-day series (about 14 to 28 points).
- The top gainers by 24h change (the same list as the Gainers screen, first three).
- The user's watchlist (coin ids) and an endpoint to add and remove.
- A way to search and to sort server-side.
''')

# ---- Gainers and Losers ---------------------------------------------------------
def movers_body(title,sub,rows,aria):
    return (screenbar(title,sub,end=ibtn('search','Search coins'))+seg(PERIODS,'24h')+coin_table(rows,'volume',aria))
GB=movers_body('Gainers','Top performing coins',GAIN,'Top gainers, last 24 hours')
LB=movers_body('Losers','Worst performing coins',LOSE,'Biggest losers, last 24 hours')
gl=screens([(GB,'Market','dark','Gainers',{}),(GB,'Market','light','Gainers',{}),(LB,'Market','dark','Losers',{}),(LB,'Market','light','Losers',{})])
C['GainersLosersScreen']=(doc('Screens',1020,'Gainers and losers screen',gl,wide=True,themed=False),
'''# GainersLosersScreen

The best and worst movers over a chosen period, side by side. One layout, two lists: only the sort and the sign change.

**Primary action:** open a coin (every row is one tap). No button: the job is to compare.

**Components:** ScreenBar (back, title, one-line subtitle, search), SegmentedControl (24h, 7d, 30d, 1y), the CoinTable (trailing: volume), and the TabBar with Market active.

**Behaviour**
- The period re-queries the same list. The list keeps its position at the top; the control stays live while the table shows skeleton rows.
- Gainers sort by change descending, Losers ascending. Ten rows, then a "Show more" row for the next ten.
- The Losers screen is not red. Only the change pills and sparklines are, because they are market moves; the control, the title and the chrome are the same as Gainers.
- The sign (+ or −) is the direction cue in the table, with the pill colour as reinforcement.

**States**
- **Loading:** table skeleton (CoinTable), control live.
- **Error:** the ErrorBanner above the table, cached rows kept.
- **Empty:** unlikely for a period; if the API returns none: "No data for this period yet. Try 24h."
- **Stale period:** if a period fails, keep the previous period's rows dimmed to 60% and show the banner.

**Data each screen needs**
- Per coin and per period (24h, 7d, 30d, 1y): the percentage change, so the list can be sorted server-side.
- 24h volume per coin (shown for the selected period if the API can supply period volume; otherwise 24h volume, labelled).
- Price, name, ticker, logo, and a 7-day series.
- Paging (cursor or offset), because lists beyond ten are common.
''')

# ---- New listings ---------------------------------------------------------------
foot_all=f'<button class="tcx-table__foot bodyStrong tcx-press" style="width:100%"><span>View all new listings</span>{ic("chev")}</button>'
nl_main=screenbar('New listings','Recently listed coins',end=ibtn('search','Search coins'))+seg(PERIODS,'24h')+coin_table(NEWL,'listed','New listings, last 24 hours',new_all=True,foot=foot_all)
nl_empty=(screenbar('New listings','Recently listed coins',end=ibtn('search','Search coins'))+seg(PERIODS,'24h')
  +empty_card('spark','No new listings in the last 24 hours','New coins show up here as soon as they are listed. Try a longer period.','Show 7 days'))
nl=screens([(nl_main,'Market','dark',None,{}),(nl_main,'Market','light',None,{}),(nl_empty,'Market','dark','empty, nothing listed in this period',{'min_h':700})])
C['NewListingsScreen']=(doc('Screens',1020,'New listings screen',nl,wide=True,themed=False),
'''# NewListingsScreen

Coins listed recently, newest first. Each row says how long ago the coin was listed and carries the gold NEW badge.

**Primary action:** "View all new listings", the full-width row at the end of the table. Opening a coin is the row tap.

**Components:** ScreenBar, SegmentedControl (24h, 7d, 30d, 1y), CoinTable (trailing: listed, NewBadge after each ticker), the "View all new listings" row, and the TabBar with Market active.

**Behaviour**
- The segmented control picks how far back to look. "Listed" is relative ("2h ago", "3d ago") and its accessible label gives the date.
- The list is sorted by listing time, newest first, not by change. The change pill still shows the move since listing.
- The NEW badge shows for coins under the NewBadge threshold; the "Listed" column stays for all rows.

**States**
- **Loading:** table skeleton, control live.
- **Error:** ErrorBanner above the cached table.
- **Empty** (second phone): an EmptyState saying what is missing and the action that fills it: "No new listings in the last 24 hours" with "Show 7 days", which sets the control and reloads.

**Data each screen needs**
- A listing timestamp (UTC) per coin, and a query for coins listed since a date. **This is likely missing today**: the backend may not record when a coin was added.
- Price, change since listing or over 24h, name, ticker, logo, and a 7-day series (a new coin may have fewer than 7 days: draw what exists).
''')

# ---- Watchlist ------------------------------------------------------------------
def action_bar(label,end_icon,icon=None,gold=True,aria=None):
    lead=f'<span class="tcx-secondary" style="display:grid">{ic(icon)}</span>' if icon else ''
    return (f'<button class="tcx-card tcx-press" style="display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:48px;padding-top:0;padding-bottom:0;width:100%;text-align:left" aria-label="{aria or label}">'
            f'<span class="tcx-row" style="gap:8px;flex-wrap:nowrap">{lead}<span class="bodyStrong {"tcx-gold" if gold else ""}">{label}</span></span><span class="{"tcx-gold" if gold else "tcx-secondary"}" style="display:grid">{ic(end_icon)}</span></button>')
wl_bar=screenbar('Watchlist',None,back=False,star_=True,end=ibtn('pencil','Edit watchlist'))
wl_tabs=lambda a:seg(['My watchlist','Recently viewed'],a,'tab','Watchlist')
wl_my=wl_bar+wl_tabs('My watchlist')+coin_table(WATCH,'watch','My watchlist')+action_bar('Add coins to watchlist','plus')
wl_recent=wl_bar+wl_tabs('Recently viewed')+coin_table(RECENT,'watch','Recently viewed')+action_bar('Clear recent views','trash','history',gold=False)
wl_empty=(wl_bar+wl_tabs('My watchlist')+empty_card('star','No coins on your watchlist yet','Tap the star on any coin to follow its price here.','Add coins to watchlist'))
wl=screens([(wl_my,'Market','dark','My watchlist',{}),(wl_my,'Market','light','My watchlist',{}),(wl_recent,'Market','dark','Recently viewed',{}),(wl_empty,'Market','dark','empty watchlist',{'min_h':700})])
C['WatchlistScreen']=(doc('Screens',1000,'Watchlist screen',wl,wide=True,themed=False),
'''# WatchlistScreen

The coins the user follows, plus the ones they looked at recently. Two tabs, shown side by side, and the empty watchlist.

**Primary action:** "Add coins to watchlist" on My watchlist, the one gold action on that tab (gold text on a card, with a plus). On Recently viewed the only action is the quiet "Clear recent views".

**Components:** ScreenBar (a gold star, the title "Watchlist", an Edit button), SegmentedControl (tabs: My watchlist, Recently viewed), CoinTable (trailing: watch), the action bar, and the TabBar with Market active.

**Behaviour**
- **My watchlist** lists watched coins in the user's order. Edit lets the user remove and reorder them; the stars are on. Removing a coin with its star removes the row with a 150 ms fade and an "Undo" toast.
- **Recently viewed** lists the coins opened lately, newest first, with their star state, so adding one is a single tap. It keeps the last 20.
- **Add coins to watchlist** opens a searchable picker (a sheet). **Clear recent views** clears the list after one tap and shows a toast with Undo: "Recent views cleared". It is not a confirmation dialog, because it is reversible and low-stakes.

**States**
- **Empty watchlist** (third phone): an EmptyState with a star ring, "No coins on your watchlist yet", "Tap the star on any coin to follow its price here." and the primary action "Add coins to watchlist".
- **Empty recently viewed:** "Nothing viewed yet. Coins you open show up here."; no Clear action.
- **Loading:** table skeleton in the same grid (CoinTable), tabs live. **Error:** ErrorBanner above the cached rows.
- **Offline:** the cached watchlist stays; add and remove are queued or disabled with the reason.

**Data each screen needs**
- **Watchlist storage:** a per-user list of coin ids with order, and endpoints to read, add, remove and reorder. **Likely missing**: there may be nothing on the backend, so the guide's first build can keep it on-device and sync later; that decision is the CTO's.
- **Recently viewed:** a per-user, capped list of coin ids with the last-viewed time. It can live on the device. It should be cleared on logout.
- Price, 24h change, name, ticker, logo and a 7-day series per coin.
''')

_pn[0]+=3  # the old Refer & earn screen drew 3 phones here; keeping the id suffixes of every later preview unchanged
# ---- Create account -------------------------------------------------------------
WAVES=('<svg class="tcx-waves tcx-waves--top" viewBox="0 0 220 140" aria-hidden="true"><path d="M220 0v118c-34-36-78-40-118-30C62 98 30 70 18 0Z"/><path class="tcx-waves__line" d="M220 34c-30 22-70 30-104 20C86 46 64 26 56 0"/></svg>'
       '<svg class="tcx-waves tcx-waves--bottom" viewBox="0 0 220 120" aria-hidden="true"><path d="M0 120V36c34 28 76 38 116 30 40-8 74 2 104 54Z"/><path class="tcx-waves__line" d="M0 78c38 22 80 26 118 18 34-7 62 4 84 24"/></svg>')
def ca_top():
    return ('<div class="tcx-signup__top"><button class="tcx-iconbtn tcx-iconbtn--round tcx-press" aria-label="Back">'+ic('back')+'</button>'
            '<div class="tcx-brand"><span class="tcx-appicon" role="img" aria-label="TENCOINX"></span>'
            '<span class="tcx-wordmark" aria-hidden="true">TENCOIN<span>X</span></span></div></div>'
            '<div class="tcx-signup__head"><h1 class="display" style="margin:0">Create your account</h1>'
            '<p class="body tcx-secondary" style="margin:0">Join TENCOINX and enjoy secure crypto and fiat services across Africa.</p></div>')
def ca_body(state): return f'<div class="tcx-signup">{WAVES}{ca_top()}{create_form(state)}</div>'
ca=screens([(ca_body('empty'),None,'dark',None,{'bar':False}),(ca_body('empty'),None,'light',None,{'bar':False}),
            (ca_body('error'),None,'dark','with errors after Continue',{'bar':False}),(ca_body('ready'),None,'light','ready to continue',{'bar':False})])
C['CreateAccountScreen']=(doc('Screens',900,'Create account screen',ca,wide=True,themed=False),
'''# CreateAccountScreen

The sign-up screen, as the CEO's reference lays it out (`references/ceo-2026-12-11/signup.jpg`), with one Full name field in place of First, Middle and Last name (D-013).

**Primary action:** "Continue" (to the phone-code step).

**Layout, top to bottom**
- A round back button (40 pt, 44 pt hit area) at the top left.
- The brand, centred: the app icon (56 pt, `radius-tile` 14) and the TENCOINX wordmark under it, "TENCOIN" in `text` and the "X" in `tint`, 18 pt, weight 800.
- Title "Create your account" in `display`, centred; one line under it in `body` and `textSecondary`: "Join TENCOINX and enjoy secure crypto and fiat services across Africa."
- CreateAccountForm: Full name, Phone number, Email address, Invitation code (optional), Password, Confirm password, the two agreements, Continue, and "Already have an account? Log in".
- Two soft gold waves in the top-right and bottom-left corners, the brand's version of the reference's orange swoosh: `primarySoft` fill and a 1px `primaryBorder` line, behind everything, decorative only (hidden from screen readers), never under a field.

**No tab bar:** the user is not signed in.

**Behaviour**
- Validate on blur and on Continue; never block typing. Continue is dimmed until every required field has a value and both boxes are ticked; a press while dimmed lists what is missing.
- The invitation code is prefilled from an invite link and stays editable.
- After Continue the user confirms the phone with a code; nothing typed here is asked again. The Home greeting later shows the full name exactly as typed ("Emma Paul"), and the `@username` is generated by the server.

**States shown:** empty (dark and light), with errors after Continue (dark: the email is malformed, the passwords don't match, Terms not accepted; every field keeps its text), and ready (light: everything filled, both boxes ticked, Continue enabled).

**Data the screen needs**
- Sign-up payload: `fullName`, phone (with country code), email, optional `invitationCode`, password, and the accepted Terms and Privacy Policy versions. **Contract change (D-013):** today's API takes `firstName`, `lastName` and a `username`; it moves to one `fullName` and a server-generated username.
- Field errors from the server for a taken email or phone and an unknown invitation code.
- The password rule from the server (today: 8 to 72 characters, at least one letter and one number).
- The country list for the code picker (Nigeria first).
''')

# ====================================================================================
# Cards (CEO references 2026-12-13). DESIGNED ONLY: there is no card issuer and no backend yet.
# ====================================================================================
I.update({
'upload':'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
'snowflake':'<line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>',
'keyround':'<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
'sliders':'<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
'calendar':'<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
'globe':'<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
'mappin':'<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
'building':'<rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>',
'truck':'<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
'laptop':'<path d="M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z"/><path d="M20.054 15.987H3.946"/>',
'info':'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
'help':'<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
})

# ---- Payment card -----------------------------------------------------------------
# Rough Africa coastline as (lon, lat), clockwise from Tangier, and Madagascar. The card face draws it as a
# halftone of dots: enough for the continent to read at a glance, not a survey.
AFRICA=[(-5.9,35.8),(-2.9,35.2),(0,35.9),(3.0,36.8),(6.5,37.1),(9.8,37.3),(10.9,36.8),(11.1,35.2),(10.2,34.0),(11.5,33.1),(13.2,32.9),(15.2,32.4),(15.3,31.4),
 (18.5,30.3),(19.9,30.9),(20.1,32.1),(21.5,32.9),(23.0,32.6),(25.1,31.7),(27.0,31.3),(29.9,31.2),(31.2,31.5),(32.3,31.3),(32.6,29.9),(33.6,27.9),(34.2,26.2),(35.5,24.0),
 (36.9,22.0),(37.3,20.0),(37.2,18.4),(38.5,16.5),(39.4,15.5),(41.2,14.2),(42.4,13.1),(43.2,12.0),(44.9,10.4),(47.5,11.1),(49.5,11.4),(51.2,11.8),(51.0,10.5),(50.8,9.0),
 (49.9,7.0),(48.3,5.0),(46.0,2.3),(44.0,1.0),(42.5,-0.9),(41.0,-2.0),(40.2,-2.8),(39.5,-4.3),(39.2,-5.9),(39.3,-7.9),(39.6,-9.8),(40.4,-10.8),(40.5,-12.5),(40.6,-14.7),
 (39.5,-16.2),(37.0,-17.8),(35.0,-19.8),(35.3,-21.8),(35.5,-23.8),(32.9,-26.0),(32.9,-28.0),(31.4,-29.5),(30.0,-31.2),(28.0,-32.9),(26.0,-33.8),(24.0,-34.2),(22.0,-34.1),
 (20.0,-34.8),(18.5,-34.4),(18.2,-33.0),(17.9,-31.0),(16.5,-28.7),(15.2,-26.8),(14.5,-23.0),(14.0,-21.0),(12.5,-18.0),(11.8,-16.0),(11.8,-14.0),(13.2,-12.0),(13.2,-8.8),
 (12.2,-6.0),(11.9,-5.0),(11.1,-3.9),(9.5,-2.0),(9.3,-0.5),(9.4,0.4),(9.8,2.3),(9.7,3.4),(9.3,4.0),(8.5,4.6),(7.0,4.4),(6.0,4.3),(5.0,5.4),(3.4,6.4),(2.4,6.3),(1.2,6.1),
 (-0.2,5.6),(-1.8,4.9),(-3.0,5.1),(-4.0,5.3),(-5.5,5.1),(-7.5,4.4),(-8.5,4.6),(-9.7,5.5),(-10.8,6.3),(-12.5,7.3),(-13.3,8.4),(-14.5,9.5),(-15.0,10.8),(-16.4,12.2),
 (-16.8,13.5),(-17.5,14.7),(-16.5,16.0),(-16.2,17.5),(-16.5,19.5),(-17.0,21.0),(-16.0,23.0),(-15.0,24.5),(-14.5,26.2),(-13.2,27.7),(-11.5,28.2),(-10.0,29.5),(-9.7,30.4),
 (-9.8,31.6),(-8.6,33.0),(-7.6,33.6),(-6.8,34.0),(-6.2,35.0)]
MADAGASCAR=[(49.3,-12.0),(50.4,-15.0),(49.7,-17.2),(48.5,-20.5),(47.3,-24.7),(45.4,-25.5),(43.7,-23.5),(43.9,-21.0),(44.4,-19.5),(44.3,-17.0),(46.0,-15.7),(47.5,-14.8),(48.5,-13.3)]
def _inside(x,y,poly):
    """Ray casting: O(n) per point."""
    c=False
    for i in range(len(poly)):
        x1,y1=poly[i]; x2,y2=poly[(i+1)%len(poly)]
        if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1: c=not c
    return c
def _edge_dist(x,y,poly):
    best=1e9
    for i in range(len(poly)):
        x1,y1=poly[i]; x2,y2=poly[(i+1)%len(poly)]
        dx,dy=x2-x1,y2-y1; t=max(0,min(1,((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy or 1)))
        best=min(best,((x-x1-t*dx)**2+(y-y1-t*dy)**2)**.5)
    return best
def africa_dots(pitch=2.4,s=1.9):
    """A staggered grid of points kept when they fall inside the coastline. Returns ((core, rim, nigeria) as SVG
    path data, width, height). Dots within a cell of the coast are the rim and are drawn smaller, which softens the
    edge like a halftone. About 35 rows by 30 columns, so 1,000 point-in-polygon tests of ~140 edges, once."""
    kx=s*0.93; core=[]; rim=[]; row=0; lat=37.5
    while lat>-35.6:
        lon=-18.0+(pitch/2 if row%2 else 0)
        while lon<52:
            if _inside(lon,lat,AFRICA) or _inside(lon,lat,MADAGASCAR):
                d=min(_edge_dist(lon,lat,AFRICA),_edge_dist(lon,lat,MADAGASCAR))
                (rim if d<pitch*0.7 else core).append(((lon+18)*kx,(37.5-lat)*s))
            lon+=pitch
        lat-=pitch*0.866; row+=1
    path=lambda pts:''.join(f'M{x:.1f} {y:.1f}h.01' for x,y in pts)
    return path(core),path(rim),((8.0+18)*kx,(37.5-9.5)*s),(70*kx,73*s)
_MAP_CORE,_MAP_RIM,_MAP_NG,(_MAP_W,_MAP_H)=africa_dots()
def card_art():
    """Fine line work for the face, all in gold tokens: the dotted continent (Nigeria marked by one brighter dot) and
    a fan of thin curves sweeping up from the bottom right. Decorative only, and it keeps out of the type: the map
    starts under the network mark, and an alpha mask fades the fan behind the CVV."""
    mask=('<defs><radialGradient id="quiet" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(306 173) scale(40 30)">'
          '<stop offset=".55" style="stop-opacity:.06"/><stop offset="1" style="stop-opacity:1"/></radialGradient>'
          '<mask id="calm" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="330" height="208"><rect width="330" height="208" fill="url(#quiet)"/></mask></defs>')
    swoosh=''.join(f'<path d="M{196+12*k} 208C{250+8*k} {200-3*k} {296+4*k} {176-8*k} 330 {138-8*k}" fill="none" style="stroke:var(--tint)" stroke-width=".8" opacity="{.5-.07*k:.2f}"/>' for k in range(6))
    fill='<path d="M196 208C250 200 296 176 330 138V208Z" style="fill:var(--primarySoft)"/>'
    mx,my,ms=206,41,.83; nx,ny=_MAP_NG
    mp=(f'<g transform="translate({mx} {my}) scale({ms})" fill="none" stroke-linecap="round"><path d="{_MAP_CORE}" style="stroke:var(--tint)" stroke-width="2.1" opacity=".5"/>'
        f'<path d="{_MAP_RIM}" style="stroke:var(--tint)" stroke-width="1.4" opacity=".4"/>'
        f'<circle cx="{nx:.1f}" cy="{ny:.1f}" r="2.4" style="fill:var(--primaryLight);stroke:none"/><circle cx="{nx:.1f}" cy="{ny:.1f}" r="5.5" style="stroke:var(--primaryLight)" stroke-width=".8" opacity=".7"/></g>')
    return f'<svg class="tcx-pcard__art" viewBox="0 0 330 208" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{mask}{fill}<g mask="url(#calm)">{swoosh}</g>{mp}</svg>'
CHIP='<span class="tcx-pcard__chip" aria-hidden="true"><svg viewBox="0 0 40 30"><path d="M.5 10.5h12.5v9H.5M39.5 10.5H27v9h12.5M13 .5v29M27 .5v29M13 15h14"/></svg></span>'
NFC='<svg class="tcx-pcard__nfc" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9a4 4 0 0 1 0 6"/><path d="M9 6.5a7.5 7.5 0 0 1 0 11"/><path d="M13 4a11 11 0 0 1 0 16"/><path d="M17 1.5a14.5 14.5 0 0 1 0 21"/></svg>'
CARD_FULL='4829 1573 0846 6789'; CARD_CVV='412'
def pcard(kind='virtual',net='Visa',frozen=False,revealed=False,holder='Emma Paul',width=None):
    """The TENCOINX card face. The network name is plain text on purpose: the app uses the issuer's official artwork."""
    kind_t='Virtual card' if kind=='virtual' else 'Physical card'
    num=(f'<span>{CARD_FULL}</span>' if revealed else '<span class="tcx-pcard__mask">•••• •••• ••••</span> <span>6789</span>')
    cvv=CARD_CVV if revealed else '•••'
    aria=(f'TENCOINX {kind_t.lower()}, {net}, '+(f'number {CARD_FULL}, CVV {CARD_CVV}' if revealed else 'number ending 6789')+f', cardholder {holder}, valid thru 08/29'+(', frozen' if frozen else ''))
    fz=f'<span class="tcx-pcard__freeze bodyStrong">{ic("snowflake","16")}Frozen</span>' if frozen else ''
    st=f' style="width:{width}px"' if width else ''
    return (f'<div class="tcx-pcardwrap"{st}><article class="tcx-pcard{" tcx-pcard--frozen" if frozen else ""}" data-theme="dark" role="group" aria-label="{aria}">{card_art()}'
            f'<div class="tcx-pcard__face" aria-hidden="true"><div class="tcx-pcard__top"><div><span class="tcx-wordmark tcx-pcard__brand">TENCOIN<span>X</span></span><div class="caption tcx-pcard__kind">{kind_t}</div></div><span class="tcx-pcard__net">{net}</span></div>'
            f'<div class="tcx-pcard__mid">{CHIP}{NFC}</div><div class="tcx-pcard__num">{num}</div>'
            f'<div class="tcx-pcard__meta"><div><span class="caption tcx-pcard__lab">Cardholder</span><span class="bodyStrong tcx-pcard__val tcx-ellipsis">{holder}</span></div>'
            f'<div><span class="caption tcx-pcard__lab">Valid thru</span><span class="bodyStrong tcx-pcard__val">08/29</span></div>'
            f'<div><span class="caption tcx-pcard__lab">CVV</span><span class="bodyStrong tcx-pcard__val">{cvv}</span></div></div></div>{fz}</article></div>')
def reveal_note():
    return (f'<div class="tcx-pcardnote"><span class="tcx-secondary" style="display:grid">{ic("clock","16")}</span><span class="caption tcx-secondary" role="timer" aria-live="off">Hides in 28 s</span>'
            f'<span style="flex:1"></span><button class="tcx-btn tcx-btn--text tcx-press" style="min-height:44px">Hide now</button></div>'
            '<div class="caption tcx-secondary">Screenshots are off while the details show.</div>')
C['PaymentCard']=(doc('Money',900,'Payment card',
  '<div class="caption tcx-secondary">Virtual card, active</div>'+pcard()+
  '<div class="caption tcx-secondary">Physical card</div>'+pcard('physical','Mastercard')+
  '<div class="caption tcx-secondary">Frozen: the word and the snowflake say it, not the grey alone</div>'+pcard(frozen=True)+
  '<div class="caption tcx-secondary">Details revealed after the PIN, for a short time</div>'+pcard(revealed=True)+reveal_note()),
'''# PaymentCard

The TENCOINX card face: the one bold object on the Cards screens and the screen's single hero. **Designed only: there is no card issuer and no backend yet.** The CEO's references (`references/ceo-2026-12-13/`) show the content and layout; the colours stay our night vault.

**Provide:** the card kind (virtual or physical), the network name as text, the cardholder's full name, the last four digits, the expiry, and whether the card is frozen. The full number and CVV are not part of the normal data: they come from the issuer only after the PIN check, for the reveal below.

**Anatomy** (a real card, 1.586 : 1, so 329 wide is 207 tall)
- Top left: the TENCOINX wordmark with the "X" in `tint`, as on Create account, and "Virtual card" or "Physical card" under it in `caption` and `textSecondary`. Top right: the network name as plain text.
- A gold chip and a contactless mark. Then the masked number "•••• •••• •••• 6789" in 17 pt, tabular, with the last four in `text` and the dots in `textSecondary`.
- Bottom row: Cardholder, Valid thru and CVV (masked as "•••"). The name, labels and values are typed in normal case and set in capitals by CSS, because cards print capitals. Everywhere else in the app copy stays sentence case.
- Face: graphite. A diagonal gradient from `border` through `surfaceLight` to `surface`, with a faint `primarySoft` glow at the bottom right. Fine gold line work in `tint` and `primarySoft`: a dotted Africa (built from dots on a grid, Nigeria marked by one brighter dot) and a fan of thin curves rising from the bottom right. There is no purple and no neon glow.
- The edge is `primaryBorder`. **This card is the screen's one gold border.** Nothing else on the Cards screens gets one. In light mode the wrapper adds `shadow-hero`, as on the HeroCard.
- Radius `radius-hero` (16). The width follows its container; on the Cards screen it is 329 so the next card peeks.

**Always dark.** A card is an object, so its face keeps the dark tokens in both themes (the element carries `data-theme="dark"`). In the app, build the face from the dark palette, not from `useTheme()`.

**Network marks.** The network is set as plain text ("Visa", "Mastercard"). We never draw or approximate the Visa, Mastercard, Verve or AfriGO logos. The app uses the official artwork the card issuer supplies, in the same top-right spot, at the size the network's brand rules allow.

**Variants**
- **Active virtual:** as above.
- **Physical:** the same face, labelled "Physical card".
- **Frozen:** the face turns grey and dims, and a "Frozen" pill with a snowflake sits on it, so the state is a word and an icon as well as a colour. The details are still readable; nothing can be spent.
- **Details revealed:** the full number (in groups of four) and the CVV show, with "Hides in 28 s", a "Hide now" button and the line "Screenshots are off while the details show." The number is never on screen for long: see below.

**Showing the full number and CVV**
- Both are masked on the card, as in the reference.
- To reveal them the user enters their PIN first. They hide again after a short time (30 s here) and as soon as the user leaves the screen or the app goes to the background.
- On that view the app blocks screenshots and screen recording (the platform's secure flag).
- Copying the number also needs the PIN, and the clipboard is cleared after a short time.
- Never log the number or CVV, never cache them, and never put them in a push or an email.

**States**
- **Loading:** a skeleton in the card's shape (same aspect ratio and radius), no chip or text.
- **Error:** the card is replaced by an ErrorBanner with Retry. Never draw a card with made-up digits.
- **Offline:** the masked card still shows from cache with the last four digits; the reveal is disabled with the reason "You're offline."

**Accessibility**
- Each card is a group named "TENCOINX virtual card, Visa, number ending 6789, cardholder Emma Paul, valid thru 08/29" (and ", frozen" when it is). The text inside is hidden from screen readers so it is not read twice.
- Text on the face passes 4.5:1: `text` is 17:1 and `textSecondary` is 6.3:1 even on the lightest part of the gradient, in both themes, because the face is always dark. The gold line work is decoration.

**Do**
- Keep the cardholder's full name exactly as verified, "Emma Paul", and let the face set it in capitals.
- Use it once per screen as the hero. In a carousel, only the centred card has the `primaryBorder`; the peeking cards keep the same face but are not another hero.

**Don't**
- Don't draw the network's logo, don't show the full number by default, and don't colour the face by network.
''')

# ---- Choice tile ------------------------------------------------------------------
def choice(label,state='off',desc=None,reason=None,lead=None,idn='c'):
    """One option of a radiogroup. state: on | off | disabled. A reason is only given for a disabled tile."""
    chk=ic('check') if state=='on' else ''
    dis=' aria-disabled="true"' if state=='disabled' else ''
    desc_id=f'{idn}-d'; why=reason or desc
    d=f' aria-describedby="{desc_id}"' if why else ''
    lead_=f'<span class="tcx-choice__lead" aria-hidden="true">{ic(lead)}</span>' if lead else ''
    sub=(f'<span class="{"caption" if reason else "body"} tcx-secondary" id="{desc_id}">{why}</span>' if why else '')
    return (f'<button type="button" class="tcx-choice tcx-press" role="radio" aria-checked="{"true" if state=="on" else "false"}"{dis}{d}>{lead_}'
            f'<span class="tcx-choice__text"><span class="bodyStrong tcx-choice__label">{label}</span>{sub}</span><span class="tcx-choice__mark" aria-hidden="true">{chk}</span></button>')
def choices(aria,tiles,cols=1):
    return f'<div class="tcx-choices{" tcx-choices--2" if cols==2 else ""}" role="radiogroup" aria-label="{aria}">{"".join(tiles)}</div>'
NET_NOT_USD='Not available for USD cards'
C['ChoiceTile']=(doc('Input',700,'Choice tile',
  '<div class="caption tcx-secondary">Card network: two to a row, one disabled with its reason</div>'+
  choices('Card network',[choice('Visa','on',idn='n1'),choice('Mastercard','off',idn='n2'),choice('Verve','disabled',reason=NET_NOT_USD,idn='n3'),choice('AfriGO','off',idn='n4')],2)+
  '<div class="caption tcx-secondary">Card type: full-width rows with an icon and a description</div>'+
  choices('Card type',[choice('Virtual card','on','Get it instantly. Online payments only.',lead='laptop',idn='t1'),choice('Physical card','off','Delivered to your address. Use it in stores and online.',lead='card',idn='t2')])+
  '<div class="caption tcx-secondary">A row disabled with its reason</div>'+
  choices('Card type, one unavailable',[choice('Virtual card','off','Get it instantly. Online payments only.',lead='laptop',idn='u1'),choice('Physical card','disabled',reason="Physical cards aren't available in your country yet.",lead='card',idn='u2')])),
'''# ChoiceTile

One option in a group where exactly one must be chosen: the card network and the card type. It is a tile rather than a chip because it carries a label and, often, a line of explanation.

**Provide:** the label, whether it is selected, an optional description, an optional icon, and, if the option is unavailable, the reason.

**Anatomy**
- `surface`, a 1px `border`, `radius-card`, `pad-card` (12), at least 56 tall (the whole tile is the hit area, so it is always over 44). Left to right: an optional 32 icon well (`surfaceLight`, `textSecondary` icon), the label in `bodyStrong` with an optional line under it, and a 20 radio mark on the right.
- **Network tiles** go two to a row with an 8 gap (about 176 wide at 393): label and mark only, since the network's logo is the issuer's artwork, not ours (see PaymentCard). **Type tiles** are full-width rows with an icon and a description in `body` (13), so "Online payments only" is read at 13.

**States** (the same recipe as the FilterChip's "on")
- **Unselected:** as above; an empty ring in `borderStrong`.
- **Selected:** a `primarySoft` wash layered over `surface`, a `primaryBorder` edge, a `primaryLight` label and a `tint` icon and check inside the ring. Never a solid gold fill: the one gold fill on a screen is its primary action. `primaryLight` on that wash is 10.2:1 in dark mode and 4.55:1 in light.
- **Disabled, with a reason:** the label, icon and ring drop to 40%, and the reason sits under the label at full strength in `caption` and `textSecondary`, because it is information, not decoration. The reason is neutral and says what is true ("Not available for USD cards"), never "You can't". The tile stays focusable so a screen reader can reach it and hear the reason, which is linked with `aria-describedby`.
- **Pressed:** scale 0.97 and a light haptic. **Focus:** the 2px `tint` ring.
- **Loading:** the row's skeleton keeps the same two-column grid. **Error:** none; a failed choice is shown under the group in `danger` `caption`.

**Behaviour:** choosing a tile selects it and clears the others at once. A disabled tile that gets tapped shows its reason in a toast. When another choice (the currency) makes the selected tile unavailable, the selection moves to the first available tile and a status message says so.

**Accessibility:** the group is a `radiogroup` with a label ("Card network"), each tile a `radio` with `aria-checked`, and a disabled one `aria-disabled` with its reason as the description. Arrow keys move the selection on web.

**Do:** keep labels to one or two words in sentence case.
**Don't:** use it for a list of more than six options (use a picker sheet), for navigation, or to show a state the user cannot change.
''')

# ---- Cards home ---------------------------------------------------------------------
def tiles4(items):
    """items: (icon, label, disabled). Four ActionTiles to a row (the Cards screen has four actions, Home has five)."""
    return '<nav class="tcx-tiles tcx-tiles--4" aria-label="Card actions">'+''.join(
        f'<button class="tcx-tile tcx-press"{" aria-disabled=\"true\" aria-describedby=\"frozen-note\"" if d else ""}><span class="tcx-tile__ring">{ic(i)}</span><span class="bodyStrong">{n}</span></button>' for i,n,d in items)+'</nav>'
def static_notice(icon,title,body,idn=None,end=''):
    """A NoticeCard that does not navigate: no chevron, and it is a div rather than a button."""
    i=f' id="{idn}"' if idn else ''
    return f'<div class="tcx-notice"{i}><span class="tcx-notice__well">{ic(icon)}</span><span class="tcx-notice__text"><span class="headline" style="display:block">{title}</span><span class="caption tcx-secondary">{body}</span></span>{end}</div>'
def card_balance(amount='$1,250.00',frozen=False):
    status=(f'<span class="tcx-chip tcx-chip--neutral captionStrong">{ic("snowflake","12")}Frozen</span>' if frozen else '<span class="tcx-chip tcx-chip--completed captionStrong">Active</span>')
    cells=[('clock','<span class="figure tcx-num tcx-ellipsis">$2,000</span>','Daily limit'),('calendar','<span class="figure tcx-num tcx-ellipsis">$10,000</span>','Monthly limit'),('shieldcheck',status,'Card status')]
    cell=''.join(f'<div class="tcx-statstrip__cell" role="group" aria-label="{l}, {re.sub("<[^>]+>","",v)}">{ic(i)}{v}<span class="caption tcx-secondary">{l}</span></div>' for i,v,l in cells)
    return (f'<section class="tcx-card tcx-cardbal" aria-label="Card balance"><div class="tcx-cardbal__top"><span class="tcx-notice__well">{ic("wallet")}</span>'
            f'<div class="tcx-cardbal__text"><div class="caption tcx-secondary">Card balance (USD)</div><div class="title tcx-num">{amount}</div></div>'
            f'<button class="tcx-iconbtn tcx-press" style="background:transparent;border:0" aria-label="Hide balance">{ic("eye")}</button></div><div class="tcx-statstrip tcx-statstrip--3">{cell}</div></section>')
def manage_list(physical):
    rows=[('card','Card details','Number, CVV and expiry. Needs your PIN.',False),
          ('keyround','Card PIN','Set or change your card PIN.' if physical else 'Physical cards only.',not physical),
          ('sliders','Spending limits','Set daily and monthly limits.',False),
          ('shield','Security','Lock the card, report it or replace it.',False)]
    out=''
    for i,t,s,dis in rows:
        a=' aria-disabled="true"' if dis else ''
        end='' if dis else f'<span class="tcx-chev">{ic("chev")}</span>'
        out+=(f'<button class="tcx-listrow tcx-press" style="width:100%;text-align:left"{a}><span class="tcx-listrow__well">{ic(i)}</span><span class="tcx-listrow__main"><span class="bodyStrong tcx-listrow__title" style="display:block">{t}</span>'
              f'<span class="caption tcx-secondary">{s}</span></span>{end}</button>')
    return section('Manage card',end='<span></span>')+f'<div class="tcx-list">{out}</div>'
def cards_head(active):
    return f'<div class="tcx-cardshead">{seg(["My cards (2)","Requests"],active,"tab","Cards")}<button class="tcx-iconbtn tcx-press" aria-label="Request a card">{ic("plus")}</button></div>'
CARDS_BAR=screenbar('Cards','Virtual cards for online payments. Physical cards for stores.',back=False)
def cards_body(kind='virtual',frozen=False):
    if kind=='virtual':
        car=f'<div class="tcx-carousel" role="region" aria-label="Your cards">{pcard("virtual","Visa")}{pcard("physical","Mastercard")}</div>'; dots='1 of 2'; dot_html='<i class="on"></i><i></i>'
        bal=card_balance(); phys=False
    else:
        car=f'<div class="tcx-carousel tcx-carousel--end" role="region" aria-label="Your cards">{pcard("virtual","Visa")}{pcard("physical","Mastercard",frozen=frozen)}</div>'; dots='2 of 2'; dot_html='<i></i><i class="on"></i>'
        bal=card_balance('$420.00',frozen); phys=True
    tl=tiles4([('coins','Fund',frozen),('upload','Withdraw',frozen),('snowflake','Unfreeze' if frozen else 'Freeze',False),('copy','Copy',frozen)])
    note=static_notice('snowflake','This card is frozen',"Payments are declined until you unfreeze it. Fund, Withdraw and Copy are off.",'frozen-note') if frozen else ''
    return (CARDS_BAR+cards_head('My cards (2)')+car+f'<div class="tcx-dots" role="img" aria-label="Card {dots}">{dot_html}</div>'+tl+note+bal+GAP+manage_list(phys))
def req_row(title,sub,cls,chip,reason=None):
    r=f'<span class="caption tcx-secondary" style="display:block;margin-top:4px">Reason: {reason}</span>' if reason else ''
    return (f'<button class="tcx-listrow tcx-press" style="width:100%;text-align:left;align-items:flex-start;padding-top:12px;padding-bottom:12px"><span class="tcx-listrow__well">{ic("card")}</span>'
            f'<span class="tcx-listrow__main"><span class="bodyStrong" style="display:block">{title}</span><span class="caption tcx-secondary">{sub}</span>{r}</span>'
            f'<span class="tcx-chip tcx-chip--{cls} captionStrong" style="flex:none">{chip}</span></button>')
def requests_body():
    rows=(req_row('Visa physical card',"Requested 14 Dec. We're checking your details.",'pending','Under review')
          +req_row('Mastercard physical card','Sent 11 Dec. Arrives in 2 to 5 business days.','pending','On its way')
          +req_row('Visa physical card','Requested 8 Dec.','failed','Declined',"The issuer couldn't confirm your delivery address. Check it and request again."))
    return CARDS_BAR+cards_head('Requests')+section('Card requests',end='<span></span>')+f'<div class="tcx-list" role="list" aria-label="Card requests">{rows}</div>'
def cards_empty():
    seg_=f'<div class="tcx-cardshead">{seg(["My cards","Requests"],"My cards","tab","Cards")}<button class="tcx-iconbtn tcx-press" aria-label="Request a card">{ic("plus")}</button></div>'
    return CARDS_BAR+seg_+empty_card('card','No cards yet','Request a virtual card for online payments, or a physical card for stores.','Request a card')
cs=screens([(cards_body(),'Card','dark',None,{}),(cards_body(),'Card','light',None,{}),(cards_body('physical',True),'Card','dark','a frozen physical card',{}),
            (requests_body(),'Card','light','Requests',{'min_h':900}),(cards_empty(),'Card','dark','no cards yet',{})])
C['CardsScreen']=(doc('Screens',1250,'Cards screen',cs,wide=True,themed=False),
'''# CardsScreen

The Card tab: the user's cards as a carousel, what they can do with the selected card, its balance and limits, and the settings. Built from the CEO's reference (`references/ceo-2026-12-13/cards-home.jpg`) in our night vault, not its purple.

**Designed only: there is no card issuer and no backend yet.** The balance, limits, fees and statuses shown are the reference's figures. They must come from the server, and nothing here is a rule.

**Primary action:** Fund, the first tile. The screen's one gold border is the PaymentCard.

**Components:** ScreenBar ("Cards" and a one-line subtitle), SegmentedControl (My cards (2), Requests) with an add button, PaymentCard in a carousel with page dots, four ActionTiles (Fund, Withdraw, Freeze, Copy), a card balance block built from a StatusChip and the StatStrip cell (daily limit, monthly limit, card status), a SectionHeader and a ListRow group ("Manage card"), and the TabBar with Card active. A NoticeCard appears only on a frozen card; EmptyState appears with no cards.

**Top to bottom**
- Title "Cards" and a subtitle. The reference also has a back arrow, the logo and a bell; a tab screen has no back, and the bell stays in Home's header.
- Segments "My cards (2)" and "Requests", and a 38 add button ("Request a card", `tint` plus) that opens the request screen.
- The carousel: the active card is 329 wide, the next card peeks, and on the last card the previous one peeks on the left. The dots say where you are ("Card 2 of 2" to a screen reader). The reference shows three dots under "My cards (2)"; here the dots match the count.
- Four actions: Fund, Withdraw, Freeze, Copy.
- Card balance in USD with a hide button, then daily limit, monthly limit and card status.
- Manage card: Card details, Card PIN, Spending limits, Security.

**Corrections to the reference**
1. **A virtual card is online only.** The reference says "online, in-store and subscription payments" for a virtual card. The subtitle now says virtual cards are for online payments and physical cards for stores. The word "in-store" is never used for a virtual card.
2. **The full number, CVV and Copy need the PIN.** "Card details" ("Number, CVV and expiry. Needs your PIN.") and Copy both open the PIN pad first. The details hide again after a short time and when the user leaves the screen, and screenshots are blocked on that view (see PaymentCard). The reference does not say how they are revealed, so this is our rule.
3. **Card PIN is for physical cards only.** We keep the item in the list and, on a virtual card, show it disabled with the reason "Physical cards only." Three items would make the list jump when the user swipes from a virtual to a physical card; a disabled row keeps it still and says why. Tapping it shows the same reason in a toast. On a physical card (third phone) the PIN item is a normal row.
4. **Freeze turns into Unfreeze** on a frozen card (third phone). Fund, Withdraw and Copy go to 40% and the notice under the tiles says why: "Payments are declined until you unfreeze it. Fund, Withdraw and Copy are off." Tapping a disabled tile repeats the reason in a toast. Two more rules are proposed, not decided: Withdraw is disabled, with "Nothing to withdraw yet.", when the balance is $0.00, and Fund is disabled, with "Verify your identity to fund a card.", when the user is not verified. Whether a frozen card may still be funded is a product call (open); the design turns Fund off so the user is never surprised.
5. **Sentence case**: "My cards", "Card balance", "Manage card". The card face prints capitals (see PaymentCard).

**Other departures from the reference**
- "Manage card" is a ListRow group (a row each: icon, name, one line, chevron) and not four tiles in a 2 by 2 grid, because the descriptions wrap to three lines in a half-width tile at 13 pt. The order is kept.
- "Quick Actions" with "View All" is now "Manage card" with no link: all four items are shown.
- The card status is a StatusChip, "Active" in `success` on `successSoft`. "Frozen" uses a neutral chip (`surfaceLight` with a snowflake and a word), because frozen is not a market move or a warning. This neutral chip is a new variant of StatusChip, proposed here: it is not in the StatusChip card yet.
- The balance is `title` (18), not `display`: the card is the hero here.

**Behaviour**
- Swiping the carousel changes the card; the actions, balance, limits and the Manage card list follow it. Dots and the segment count update.
- Freeze and Unfreeze take effect at once on the server; the tile shows its spinner and the card face updates when the server confirms. No optimistic freeze: if the call fails the user must not believe a lost card is frozen.
- The eye hides the balance (`••••`), like every money figure in the app. It is remembered.
- Fund and Withdraw move money, so they open flows that are not drawn here and ask for the PIN.

**States**
- **Phones shown:** dark; light; dark with a frozen physical card (note the Unfreeze tile, the status chip and the enabled Card PIN row); light on the Requests segment; dark with no cards yet.
- **Requests segment:** a ListRow group of the user's card requests, newest first. Each row names the network and the type, says when it was requested, and shows a StatusChip: "Under review" (`warning`), "On its way" (`warning`, the in-process style) and "Declined" (`danger`). A declined row also gives the reason, in `caption`, in plain words: "The issuer couldn't confirm your delivery address. Check it and request again." Tapping a row opens the request's detail, where "Request again" lives. Statuses come from the server as an enum and are mapped with an exhaustive switch.
- **No cards yet:** an EmptyState with the card icon, "No cards yet", a line on what to do, and the one primary action "Request a card".
- **Loading:** skeletons in the layout: a card-shaped block with the dots, four tile skeletons, the balance block and four rows. The segments and the add button stay live.
- **Error:** an ErrorBanner under the segments ("Your cards didn't load. Check your connection, then try again.") with Retry, and the last known cards below it if there are any.
- **Offline:** the slim offline banner under the title. Fund, Withdraw, Freeze, Unfreeze and Copy are disabled with the reason "You're offline."; the cached cards and balance show with their time.
- **Partial:** if the balance fails but the card loads, the balance block shows an en dash and an inline Retry; the rest stays.
- **Hidden balances:** the balance shows as `••••`. The limits are not balances, so they stay.

**Data each screen needs** (none of it exists today)
- The user's cards: id, kind (virtual or physical), network, last four digits, expiry, cardholder name, status (active, frozen and any others the issuer has) and the card's USD balance.
- Per card: daily limit, monthly limit, and what the user may change.
- The user's card requests: kind, network, status, the decline reason and dates.
- Actions: fund, withdraw, freeze and unfreeze, reveal details (PIN-gated, short-lived), set or change the card PIN (physical only).
- Whether the user is verified, for the Fund rule.
''')
# ---- Request a card -------------------------------------------------------------------
def sec_id(title):
    return f'<div class="tcx-section"><h2 class="section" style="margin:0">{title}</h2></div>'
def rq_select(label,idn,icon,value,hint=None):
    h=f' aria-describedby="{idn}-h"' if hint else ''
    ht=f'<span class="caption tcx-secondary" id="{idn}-h">{hint}</span>' if hint else ''
    return (f'<div class="tcx-field"><label class="bodyStrong" for="{idn}">{label}</label><div class="tcx-inputwrap tcx-inputwrap--icon"><span class="tcx-inputwrap__lead">{ic(icon,"18")}</span>'
            f'<button type="button" class="tcx-select tcx-press" id="{idn}" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-label="{label}, {value}"{h}><span class="body tcx-ellipsis">{value}</span>{ic("chevdown","16")}</button></div>{ht}</div>')
def rq_fees():
    cells=[('card','$3.00','Card creation'),('coins','1%','Funding fee, above $100'),('circlex','$1.00','Declined payment')]
    c=''.join(f'<div class="tcx-statstrip__cell" role="group" aria-label="{l}, {v}">{ic(i)}<span class="figure tcx-num">{v}</span><span class="caption tcx-secondary">{l}</span></div>' for i,v,l in cells)
    return (sec_id('Fees')+f'<div class="tcx-statstrip tcx-statstrip--3" style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-card)" role="group" aria-label="Card fees">{c}</div>'
            '<div class="caption tcx-secondary">The declined payment fee applies when a payment is declined because the card has too little money.</div>')
def rq_verify(ok=True):
    if ok: return static_notice('shieldcheck','Identity verified','You can request a card.',end='<span class="tcx-chip tcx-chip--completed captionStrong" style="flex:none">Verified</span>')
    return (f'<button class="tcx-notice tcx-press"><span class="tcx-notice__well">{ic("shield")}</span><span class="tcx-notice__text"><span class="headline" style="display:block">Verify your identity to get a card</span>'
            f'<span class="caption tcx-secondary">We check who you are before we can issue a card. It takes a few minutes.</span></span><span class="tcx-chev">{ic("chev")}</span></button>')
def rq_fund():
    chips=''.join(fchip(None,a,a=='$100') for a in ('$50','$100','$200','$500'))
    return (sec_id('Fund your card')+
      '<div class="tcx-field"><div class="tcx-row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px"><label class="bodyStrong" for="amt">Amount to fund (USD)</label>'
      '<span class="tcx-num" style="white-space:nowrap"><span class="caption tcx-secondary">Available balance </span><span class="bodyStrong">$1,250.00</span></span></div>'
      '<div class="tcx-inputwrap"><span class="tcx-inputwrap__prefix body tcx-num">$</span><input class="tcx-input tcx-num" id="amt" inputmode="decimal" autocomplete="off" value="100.00" aria-describedby="amt-h"></div></div>'
      f'<div class="tcx-chips tcx-chips--fit" role="radiogroup" aria-label="Quick amounts">{chips}</div>'
      f'<div class="tcx-row" style="gap:6px;flex-wrap:nowrap;align-items:flex-start"><span class="tcx-secondary" style="display:grid;margin-top:-1px">{ic("info","14")}</span><span class="caption tcx-secondary" id="amt-h">A 1% funding fee applies to amounts above $100.</span></div>')
def rq_terms(checked=True):
    box=f'<span class="tcx-check__box" style="margin-top:2px" aria-hidden="true">{ic("check","14") if checked else ""}</span>'
    return (f'<div class="tcx-check"><label class="tcx-check__row tcx-press" for="terms" style="align-items:flex-start;padding:8px 0"><input type="checkbox" class="tcx-check__input" id="terms"{" checked" if checked else ""} required aria-required="true">'
            f'{box}<span class="body">I agree to the TENCOINX <a class="tcx-link-u" href="#">card terms and conditions</a>. I have read and understood the fees and the card usage policy.</span></label></div>')
def rq_total(why=None):
    return (f'<section class="tcx-hero tcx-total" aria-label="What you pay"><div class="tcx-total__row"><span class="body">Card creation</span><span class="body tcx-num">$3.00</span></div>'
            '<div class="tcx-total__row"><span class="body">Card funding</span><span class="body tcx-num">$100.00</span></div>'
            '<div class="tcx-total__row"><span class="body">Funding fee</span><span class="body tcx-num">$0.00</span></div><div class="tcx-total__rule"></div>'
            '<div class="tcx-total__row"><span class="bodyStrong">You pay</span><span class="display tcx-num tcx-gold" aria-live="polite">$103.00</span></div></section>')
def request_body(kind='virtual',verified=True):
    phys=kind=='physical'
    net=choices('Card network',[choice('Visa','on',idn='n1'),choice('Mastercard','off',idn='n2'),
          choice('Verve','off',idn='n3'),choice('AfriGO','off',idn='n4')],2)
    typ=choices('Card type',[choice('Virtual card','off' if phys else 'on','Get it instantly. Online payments only.',lead='laptop',idn='t1'),
          choice('Physical card','on' if phys else 'off','Delivered to your address. Use it in stores and online.',lead='card',idn='t2')])
    why='<p class="caption tcx-secondary" id="rq-why" style="margin:0;text-align:center">'+('Next step: your delivery address.' if verified and phys else 'Verify your identity to continue.')+'</p>' if (phys or not verified) else ''
    btn=(f'<button class="tcx-btn tcx-btn--primary tcx-btn--block tcx-press"{"" if verified else " aria-disabled=\"true\""}{" aria-describedby=\"rq-why\"" if why else ""}>Continue{ic("arrowright","18")}</button>')
    intro='<p class="body tcx-secondary" style="margin:0">Create a virtual card for online payments, or a physical card for stores. Pay for it from your TENCOINX balance.</p>'
    return (screenbar('Request a card',None,end=ibtn('help','Help with cards'))+intro+rq_fees()+rq_verify(verified)
            +'<div style="display:flex;flex-direction:column;gap:12px">'+rq_select('Card country','cc','globe','United States (US)')+rq_select('Card currency','cur','coins','US dollar (USD)','The currency decides which networks you can choose.')+'</div>'
            +GAP+sec_id('Card network')+net+GAP+sec_id('Card type')+typ+GAP+rq_fund()+rq_terms()+rq_total()+btn+why)
rq=screens([(request_body(),None,'dark',None,{'bar':False}),(request_body(),None,'light',None,{'bar':False}),
            (request_body('physical'),None,'dark','physical card chosen, the button leads to the address step',{'bar':False}),
            (request_body(verified=False),None,'light','not verified yet',{'bar':False})])
C['CardRequestScreen']=(doc('Screens',1900,'Card request screen',rq,wide=True,themed=False),
'''# CardRequestScreen

Where the user chooses a card and pays for it. Built from the CEO's reference (`references/ceo-2026-12-13/card-request.jpg`) in our night vault, not its purple. Reached from the add button on the Cards screen, so it has no tab bar.

**Designed only: there is no card issuer and no backend yet. The fees shown ($3.00 to create, 1% on funding above $100, $1.00 for a declined payment) are the reference's figures. They are not rules.** The server must send every fee, limit and available option, and the total is always computed on the server.

**Primary action:** "Continue". The screen's one gold border is the "You pay" total, the one figure the screen is about.

**Components:** ScreenBar (back, "Request a card", a help button), a one-sentence intro, SectionHeader, StatStrip (the fees, three cells), NoticeCard (verification), Input (the two selects and the amount, with a `$` prefix), ChoiceTile in two radiogroups (network, type), FilterChip (the $50, $100, $200 and $500 quick amounts, one choice), a checkbox, the HeroCard shell (the total), and Button.

**Top to bottom (the reference's order)**
1. **Fees:** card creation $3.00, funding fee 1% (on amounts above $100), declined payment $1.00, and one line that says when the declined fee applies. The reference's long note under the third figure is this line.
2. **Verification:** "Identity verified. You can request a card." with a "Verified" StatusChip. When the user is not verified it becomes "Verify your identity to get a card" and opens KYC (fourth phone).
3. **Card country** and **Card currency**: two selects that open a picker sheet. A line under the currency says "The currency decides which networks you can choose."
4. **Card network:** Visa, Mastercard, Verve, AfriGO, two to a row.
5. **Card type:** Virtual card ("Get it instantly. Online payments only.") and Physical card ("Delivered to your address. Use it in stores and online.").
6. **Fund your card:** "Amount to fund (USD)" with the available balance, the quick amounts, and "A 1% funding fee applies to amounts above $100."
7. **Terms:** "I agree to the TENCOINX card terms and conditions. I have read and understood the fees and the card usage policy."
8. **You pay** (new, see below), then **Continue**.

**Added to the reference: the total.** The reference asks the user to continue without saying what they will be charged. Directly above Continue the total lists card creation $3.00, card funding $100.00 and funding fee $0.00, and "You pay $103.00" in `display` and `primaryLight`. It updates as the amount, network or type change. It is the screen's hero, so it carries the `primaryBorder` (and `shadow-hero` in light mode). Nobody should pay without seeing the total.

**Corrections to the reference**
- **Virtual is online only**, and the tile says so. "In-store" is not used for a virtual card.
- **Networks depend on the currency and the issuer.** A network the server says is unavailable is shown disabled with its reason, worded neutrally: "Not available for USD cards". ChoiceTile shows the disabled tile. If the choice made earlier becomes unavailable (the user changes currency), the selection moves to the first available network and a status message says so.
- Sentence case: "Card network", "Card type", "Amount to fund", "Virtual card". The reference's "Card Request", "Card Network (Brand)" and "Fund Your Card" are not used.
- Also: the reference says "Your TENCOINX Balance"; here it is "Available balance", which is what the user can spend on the card.

**Other departures from the reference**
- **Network tiles are two to a row, not four.** There are no logos to put in them (we never draw the networks' marks) and a disabled tile needs room for its reason.
- **Card type tiles are full-width rows,** not side by side, so the description is 13 pt.
- The reference's separate "View" link next to the terms is dropped: the underlined "card terms and conditions" opens them, as on Create account.
- The quick amounts are one choice, so they are a FilterChip radiogroup. The amount field is an Input with a `$` prefix, not the large AmountInput: that display is for a money flow where the amount is the hero, and here the total is.
- A help button replaces the reference's "?" ring. The reference's small card illustration under the title is dropped, so the PaymentCard stays the only card artwork in the flow.

**Behaviour**
- Continue is enabled only when the user is verified, the terms are ticked, and the amount is valid. While it is disabled it still responds to a press and says what is missing. The reason is also written under the button ("Verify your identity to continue.").
- For a virtual card, Continue goes to a confirmation that asks for the PIN, then charges. For a physical card it goes to the delivery address (CardDeliveryScreen) first; the third phone shows the line "Next step: your delivery address." under the button.
- The funding amount is checked against the available balance: "You have $1,250.00 available. Enter $1,250.00 or less." The server's minimum and maximum come from the issuer.
- Every field keeps what the user entered when anything fails.

**States**
- **Phones shown:** dark; light; dark with Physical chosen; light with the user not verified (the notice, a dimmed Continue and the reason).
- **Loading:** skeletons for the fees, the verification notice and the two selects; the tiles and the form wait for the options. Continue is disabled.
- **Error:** an ErrorBanner above the fees ("The card options didn't load. Check your connection, then try again.") with Retry; nothing is enabled until the options load.
- **Offline:** the slim offline banner; Continue is disabled with "You're offline."
- **Success:** the confirmation and PIN step that follows, then the new card on the Cards screen. Not drawn here.

**Accessibility:** the two groups are radiogroups with labels; the selects are comboboxes with the visible label in their name; the checkbox's label is the whole sentence; the total is a live region so a screen reader hears the new figure; the disabled Continue is linked to its reason.

**Data each screen needs** (none of it exists today)
- Fees: card creation, funding fee (rate and the amount it starts above) and declined payment fee, per card kind and network.
- The countries and currencies the issuer supports, and for each choice the networks and card kinds that are available, with a reason for any that are not.
- The user's verification state and their available balance.
- Funding minimum and maximum, the card terms (a link and a version), and a quote endpoint that returns the total.
- A create-card request that takes an idempotency key, because it moves money.
''')

# ---- Delivery address ---------------------------------------------------------------------
def dl_label(text,idn,req=True,opt=False):
    return su_label(text,idn,req,opt)
def dl_input(idn,icon,attrs,value=None,err=None,hint=None,clear=False,readonly=False,req=True):
    desc=f' aria-describedby="{idn}-e"' if err else (f' aria-describedby="{idn}-h"' if hint else '')
    v=f' value="{value}"' if value is not None else ''
    inv=' aria-invalid="true"' if err else ''
    rq=' required aria-required="true"' if req and not readonly else ''
    ro=' readonly aria-readonly="true"' if readonly else ''
    end=''
    if clear: end=f'<button type="button" class="tcx-inputwrap__eye tcx-press" aria-label="Clear street address">{ic("circlex","18")}</button>'
    if readonly: end=f'<span class="tcx-inputwrap__lead" style="padding:0 var(--space-md) 0 0">{ic("lock","16")}</span>'
    return (f'<div class="tcx-inputwrap tcx-inputwrap--icon"{" data-invalid=\"true\"" if err else ""}{" data-readonly=\"true\"" if readonly else ""}><span class="tcx-inputwrap__lead">{ic(icon,"18")}</span>'
            f'<input class="tcx-input" id="{idn}" {attrs}{v}{inv}{rq}{ro}{desc}>{end}</div>')
def dl_select(idn,icon,label,value,placeholder,err=None):
    empty=value is None; txt=placeholder if empty else value
    d=f' aria-describedby="{idn}-e"' if err else ''
    inv=' aria-invalid="true"' if err else ''
    return (f'<div class="tcx-inputwrap tcx-inputwrap--icon"{" data-invalid=\"true\"" if err else ""}><span class="tcx-inputwrap__lead">{ic(icon,"18")}</span>'
            f'<button type="button" class="tcx-select tcx-press" id="{idn}" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-required="true" aria-label="{label}, {"nothing chosen" if empty else value}"{inv}{d}{" data-empty=\"true\"" if empty else ""}>'
            f'<span class="body tcx-ellipsis">{txt}</span>{ic("chevdown","16")}</button></div>')
def delivery_form(errors=False):
    e=errors
    name=su_field('Full name','dn',dl_input('dn','userround','autocomplete="name"','Emma Paul',readonly=True,hint="This is the name on your verified ID, so it can't be changed here."),req=False,hint="This is the name on your verified ID, so it can't be changed here.")
    ph=su_field('Phone number','dp',su_phone('dp','812 345 67' if e else '812 345 6789','Enter all 10 digits after +234.' if e else None),err='Enter all 10 digits after +234.' if e else None)
    country=su_field('Country','dc',dl_select('dc','globe','Country','Nigeria',None))
    state=su_field('State','ds',dl_select('ds','mappin','State','Lagos',None))
    city=su_field('City or LGA','dl',dl_select('dl','building','City or LGA',None if e else 'Ikeja','Choose a city or LGA','Choose a city or LGA in Lagos.' if e else None),err='Choose a city or LGA in Lagos.' if e else None)
    street=su_field('Street address','da',dl_input('da','home','autocomplete="street-address" autocapitalize="words"','Plot 12' if e else 'Plot 12, Allen Avenue, Ikeja, Lagos',err=bool(e),clear=True),err='Add the street and area so the courier can find you.' if e else None)
    note=su_field('Delivery note','dt',dl_input('dt','pencil','autocomplete="off" maxlength="120"','Near GTBank, house with a black gate.',hint=True,req=False),req=False,opt=True,hint='Landmarks help the courier find you.')
    switch=('<div class="tcx-notice"><span class="tcx-notice__well">'+ic('help')+'</span><span class="tcx-notice__text"><span class="headline" id="help-l" style="display:block">Activation help (Optional)</span>'
            '<span class="caption tcx-secondary" id="help-d">Get help activating and setting up your card when it arrives.</span></span>'
            '<button type="button" class="tcx-switch tcx-press" role="switch" aria-checked="true" aria-labelledby="help-l" aria-describedby="help-d"><span class="tcx-switch__track"></span></button></div>')
    return f'<form class="tcx-form" aria-label="Delivery address" novalidate onsubmit="return false">{name}{ph}{country}{state}{city}{street}{note}{switch}</form>'
def delivery_body(errors=False):
    return (screenbar('Delivery address',None,end=ibtn('help','Get help'))
            +'<p class="body tcx-secondary" style="margin:0">Tell us where to deliver your physical card.</p>'
            +static_notice('truck','Physical card delivery','We deliver your card to the address below.')
            +delivery_form(errors)
            +static_notice('clock','Delivery time','2 to 5 business days within Nigeria.')
            +f'<button class="tcx-btn tcx-btn--primary tcx-btn--block tcx-press">{ic("check","18")}Confirm address</button>')
dv=screens([(delivery_body(),None,'dark',None,{'bar':False}),(delivery_body(),None,'light',None,{'bar':False}),(delivery_body(True),None,'dark','with errors after Confirm address, every field keeps its text',{'bar':False})])
C['CardDeliveryScreen']=(doc('Screens',1500,'Card delivery screen',dv,wide=True,themed=False),
'''# CardDeliveryScreen

Where to send a physical card. It is the step after the user chooses "Physical card" on the request screen, so it has no tab bar. Built from the CEO's reference (`references/ceo-2026-12-13/delivery-address.jpg`) in our night vault, not its purple.

**Designed only: there is no card issuer and no backend yet. The delivery time shown ("2 to 5 business days within Nigeria") is the reference's figure and must come from the server, per country.**

**Primary action:** "Confirm address", with a check.

**Components:** ScreenBar (back, "Delivery address", a help button), a one-sentence intro, NoticeCard (twice, neither navigates, so no chevron), Input (read-only name, phone with country code, street address with a clear button, a note), the select field (country, state, city or LGA), a switch row, and Button. The reference's two icons beside the title (a card, a box and a pin) are left out so the screen has no second piece of artwork.

**Top to bottom (the reference's order)**
1. Notice: "Physical card delivery. We deliver your card to the address below."
2. **Full name** (read-only), **Phone number** with a country code, **Country**, **State**, **City or LGA**, **Street address** with a clear button, and **Delivery note** (Optional).
3. **Activation help** (Optional) with a switch.
4. Notice: "Delivery time. 2 to 5 business days within Nigeria."
5. **Confirm address.**

**Corrections to the reference**
- **"Installation service" is "Activation help."** A card is activated, not installed. The line under it reads "Get help activating and setting up your card when it arrives." The switch starts off; it is shown on so that its state can be seen. Whether the help costs anything is a product question (open).
- **The name is the verified full name, read-only, with a reason.** The field shows "Emma Paul" with a lock and the line "This is the name on your verified ID, so it can't be changed here." The courier and the issuer must see the same name as the identity check. It is one full name, as everywhere in the app.
- **Sentence case:** "Full name", "Phone number", "City or LGA", "Street address", "Delivery note", not "Full Name" and "State / Province". "Additional note" is "Delivery note".
- "Estimated delivery time: 2 to 5 business days" is a plain NoticeCard, not a gold-outlined box. This screen's one emphasis is the Confirm address button, so a second gold edge would compete with it.

**Behaviour**
- Phone: the country button opens the country sheet (Nigeria first); the number is checked against that country's length. Country, State and City or LGA are pickers that open a searchable sheet. Choosing a State clears the City or LGA, which then asks to be chosen again; changing the Country clears both.
- The street address has a clear button (44 hit area) that empties only that field and puts focus back in it.
- Confirm address is never dimmed; it validates and shows the errors. Valid, it saves the address and goes to the confirmation and PIN step (not drawn). The address is saved to the user's profile, to be reused.
- Every field keeps what was typed after an error. Focus moves to the first field with an error, and a status message says how many need attention.

**States**
- **Phones shown:** dark; light; dark with errors after pressing Confirm address: an incomplete phone number ("Enter all 10 digits after +234."), no City or LGA chosen ("Choose a city or LGA in Lagos.") and a street address that is too short ("Add the street and area so the courier can find you."). Each message sits under its field, is linked with `aria-describedby`, and the field has a `danger` border and keeps its text.
- **Loading:** skeleton fields in the same layout while the saved address and the country list load. The button is disabled.
- **Error:** a failed save shows an ErrorBanner above the button ("We couldn't save your address. Check your connection, then try again.") with Retry; the form keeps its values.
- **Offline:** the slim offline banner; Confirm address is disabled with "You're offline."
- **Not supported:** if the issuer does not deliver to the chosen country or state, the Country or State field shows the reason under it and the button stays available only for supported places.

**Accessibility:** every field has a visible label linked to it; required fields end in a `danger` asterisk and carry `required`; the read-only name is `aria-readonly` and its reason is its description; the switch is a `switch` with a label and a description, and a 44 hit area; the pickers are comboboxes with the value in their name.

**Data each screen needs** (none of it exists today)
- The verified full name and phone number from the profile.
- The countries, states and cities or LGAs the issuer delivers to, and the delivery time per place.
- A delivery-address payload: phone with country code, country, state, city or LGA, street address, optional note, and the activation-help choice. Where the issuer needs separate name parts, the backend derives them from the verified full name; the app never splits it.
- Address validation and its error messages from the server.
''')

_pn_saved=_pn[0]  # this block is generated after the cards; give the counter back so the Cover keeps its ids
# ====================================================================================
# Referral programme, second pass: the CEO's references of 2026-12-12 (referral-home, referral-rules) and the
# official programme policy (docs-referral-programme.md, D-027). DESIGNED ONLY: no referral backend yet.
# The rate, the limit, every amount and the minimum withdrawal come from the server, never from the app.
# ====================================================================================
def support(): return ibtn('headset','Contact support')
def ref_bar(title,end=None): return screenbar(title,None,end=support() if end is None else end)

# ---- CommissionProgress: the bar and the row ----------------------------------------
STATUS={'active':('completed','Active',None),'completed':('neutral','Completed','check'),'unverified':('pending','Not verified yet','clock')}
def cprog(n,done=False):
    """Five pips, one per commission. A pip is on once that commission has been earned."""
    pips=''.join(f'<i class="tcx-cprog__pip"{" data-on=\"true\"" if i<n else ""}></i>' for i in range(5))
    return (f'<div class="tcx-cprog{" tcx-cprog--done" if done else ""}"><div class="tcx-cprog__bar" role="progressbar" aria-label="Commission progress" aria-valuemin="0" aria-valuemax="5" aria-valuenow="{n}" aria-valuetext="{n} of 5 commissions">{pips}</div>'
            f'<span class="captionStrong tcx-num tcx-cprog__n" aria-hidden="true">{n} of 5</span></div>')
def rrow(handle,joined,n,status):
    cls,word,icon=STATUS[status]
    return (f'<li class="tcx-rrow"><span class="tcx-listrow__well" aria-hidden="true">{ic("userround")}</span>'
            f'<div class="tcx-rrow__id"><span class="bodyStrong tcx-ellipsis" style="display:block">{handle}</span><span class="caption tcx-secondary">Joined {joined}</span></div>'
            f'<span class="tcx-chip tcx-chip--{cls} captionStrong tcx-rrow__chip">{ic(icon,"12") if icon else ""}{word}</span>'
            f'<div class="tcx-rrow__prog">{cprog(n,status=="completed")}</div></li>')
def rrow_skel():
    return ('<li class="tcx-rrow" aria-hidden="true"><div class="tcx-skel" style="width:32px;height:32px;border-radius:999px"></div><div class="tcx-rrow__id"><div class="tcx-skel" style="width:84px;height:13px"></div><div class="tcx-skel" style="width:104px;height:11px;margin-top:5px"></div></div>'
            '<div class="tcx-skel" style="width:56px;height:18px;border-radius:999px"></div><div class="tcx-rrow__prog"><div class="tcx-skel" style="height:11px"></div></div></li>')
def rlist(rows,aria='Commission progress by friend',foot=''):
    return f'<ul class="tcx-list tcx-rlist" aria-label="{aria}">{"".join(rows)}{foot}</ul>'
REFS=[('@ch***ma','12 Dec',3,'active'),('@ib***im','8 Dec',5,'completed'),('@fa***ed','13 Dec',0,'unverified')]
REFS_ALL=[('@ch***ma','12 Dec',3,'active'),('@ib***im','8 Dec',5,'completed'),('@fa***ed','13 Dec',0,'unverified'),('@ta***yo','5 Dec',1,'active'),
          ('@ng***zi','2 Dec',2,'active'),('@oy***mi','28 Nov',5,'completed'),('@ke***ne','24 Nov',4,'active')]
C['CommissionProgress']=(doc('Referral',560,'Commission progress',
  '<div class="caption tcx-secondary">The bar: one pip per commission, 0 to 5</div><div class="tcx-card" style="display:flex;flex-direction:column;gap:12px">'+cprog(0)+cprog(1)+cprog(3)+cprog(5,True)+'</div>'
  +'<div class="caption tcx-secondary">The row: a friend, their joined date, the status and the bar</div>'+rlist([rrow(*r) for r in REFS])
  +'<div class="caption tcx-secondary">Loading</div>'+rlist([rrow_skel(),rrow_skel()],'Loading referrals')),
'''# CommissionProgress

How far each friend has taken the user's commission, on a scale of five. It is the heart of the referral dashboard (policy 6.5): "3 of 5" for one friend, "5 of 5" for another, "0 of 5" for someone who has not started. **Designed only: Refer & Earn has no backend yet.** Two parts: the **bar** and the **row** that carries it.

**Provide:** per friend, a masked handle, the joined date, the commission count (0 to 5, from the server's commission counter), and a status: `active`, `completed` or `unverified`. The server sends the status; the app never infers it from the count.

**The bar**
- Five equal pips, 6 tall and 3 apart, one for each commission the friend can earn. A pip is **on** once that commission is earned. Five pips rather than a continuous bar, because the limit is five events and each one counts: 3 of 5 reads at a glance, and the same five steps are on the Referral rules screen.
- On: `tint` (gold; `primary` is 2.0:1 on white in light mode, `tint` passes 3:1). Off: `borderStrong` at 45% opacity, which stays visibly empty on both surfaces. Beside it "3 of 5" in `captionStrong`, tabular. The number carries the meaning, so the bar never has to be read by colour.
- **Completed** (5 of 5): the pips turn `textMuted` (4.8:1 on `surface` in dark, 5.0:1 in light; a mark needs 3:1), not green or gold. A completed friend has nothing more to earn, so the colour goes quiet: gold stays for friends who are still earning.
- A `progressbar` with `aria-valuenow`, `aria-valuemax` 5 and `aria-valuetext` "3 of 5 commissions". The visible "3 of 5" is hidden from a screen reader so it is not read twice.

**The row**
- A 32 `surfaceLight` well with a person icon, then the **masked handle** (`bodyStrong`, "@ch***ma") over "Joined 12 Dec" (`caption`, `textSecondary`), then the status chip at the right; the bar takes its own line under the handle, full width of the text column. The reference put everything in one line; the second line gives the bar 150 pt instead of 80 and keeps every label at its size.
- **A friend is never shown by full name.** The handle is masked by the server (first two and last two letters, "@ch***ma"), so the app never receives the full username of a friend. The referrer sees no phone, email or real name.
- Rows live in one `surface` list (`radius-card`) with hairline separators inset 56, like ListRow. They are informational and do not navigate: no chevron, no pressed state. (A per-friend ledger detail is possible later.)
- The joined date reads "12 Dec" in the current year and "12 Dec 2025" for an earlier one; its accessible label gives the whole date.

**Status chip** (same shape as StatusChip, `captionStrong`)
- **Active**: `success` on `successSoft`. The friend is earning you commission.
- **Completed**: neutral (`surfaceLight`, `text`) with a check: the five commissions are earned and the entitlement has expired (policy 3.2). A word and an icon, not colour alone.
- **Not verified yet**: `warning` on `primarySoft`, with a clock. A friend who joined but has not finished identity verification (policy 1) cannot earn you commission yet, so the bar is at 0 of 5 and the chip says why. Nothing the referrer can do speeds it up, so the row is not a button.
- **What makes a friend "active"** (for example a first eligible trade) is an open point for the CTO. The design shows the three statuses the CEO's reference and the policy imply; if the programme needs another ("Verified, no trades yet"), it is one more chip.

**States**
- **Loading:** skeleton rows in the same layout, a well, two lines, a chip, a bar.
- **Empty:** not drawn here: the section shows an EmptyState (see ReferEarnScreen).
- **Error:** an ErrorBanner above the cached rows with Retry; if there are none, the banner replaces the list.

**Do:** keep the order newest first. **Don't:** colour a friend's row by status, show a full name, or draw a bar as a percentage: it is five commissions, not 60%.
''')

# ---- CommissionTrack: the five-commission example ----------------------------------------
def track():
    ords=['1st','2nd','3rd','4th','5th']
    li=''.join(f'<li class="tcx-track__step"><span class="tcx-track__node" aria-hidden="true">{ic("check","16")}</span><span class="bodyStrong">{o}</span><span class="caption tcx-secondary tcx-num">20%</span></li>' for o in ords)
    end=f'<li class="tcx-track__step tcx-track__step--end"><span class="tcx-track__node tcx-track__node--off" aria-hidden="true">{ic("lock","14")}</span><span class="bodyStrong">6th and after</span><span class="caption tcx-secondary">No commission</span></li>'
    return f'<ol class="tcx-track" aria-label="Commission per friend: 1st to 5th commission, 20% each; the 6th and after, no commission">{li}{end}</ol>'
def example_card():
    return (f'<section class="tcx-card" aria-label="Commission example" style="display:flex;flex-direction:column;gap:12px"><div><h2 class="headline" style="margin:0">Commission example</h2><span class="caption tcx-secondary">For each friend you refer</span></div>{track()}'
            '<p class="body tcx-secondary" style="margin:0">For example, a $10.00 trading fee earns you $2.00. This is an illustration, not a guaranteed amount.</p></section>')
C['CommissionTrack']=(doc('Referral',330,'Commission track',example_card()),
'''# CommissionTrack

The five-commission limit, drawn once so nobody has to read it: five gold steps, then a locked "6th and after: no commission". It is the "Commission example" on the Referral rules screen. **Designed only: Refer & Earn has no backend yet.**

**Provide:** the commission rate and the limit, from the server. The track draws the limit as the count of earned steps, so a limit other than five would change the track, not the screen's code. The example amounts ("$10.00 earns $2.00") are the programme policy's own illustration (3.1) and must be labelled as one.

**Anatomy**
- A `surface` card with a `headline` title "Commission example" and, under it, "For each friend you refer" in `caption`. The limit is per friend (policy 3.3), and the title says so.
- A row of six steps. The first five are a 28 circle filled with `tint` with a check in `onPrimary` (the same mark as the verified check: 9.5:1 in dark and 4.0:1 in light, a mark needs 3:1), joined by a 2 `primaryBorder` line. Under each circle the ordinal ("1st") in `bodyStrong` and "20%" in `caption`, `textSecondary`.
- The sixth step is set apart by a hairline: a 28 circle with a 1.5 `borderStrong` outline and a lock, "6th and after" in `bodyStrong` and "No commission" in `caption`. It has no line to it. A lock and words, not a colour, say the entitlement has ended.
- Under the track, one sentence on a worked example and that it is only an illustration.

**Behaviour:** static. It does not animate and it is not a control. It shows the rule, not the user's progress (that is the CommissionProgress bar on their dashboard).

**Accessibility:** an ordered list (`ol`) with a label that says the whole rule: "Commission per friend: 1st to 5th commission, 20% each; the 6th and after, no commission". The circles are decorative.

**Do:** say "up to 5 times per friend" in the copy around it. **Don't:** use it to show real earnings, or fill it in as a progress control: the dashboard bar does that.
''')

# ---- ReferEarnScreen (updated to referral-home.jpg) ----------------------------------------
def ref_headline():
    return ('<div class="tcx-refhead"><h1 class="display" style="margin:0">Invite friends, earn <span class="tcx-gold">20%</span></h1>'
            '<p class="body tcx-secondary" style="margin:0">Earn 20% of your friends\' trading fees on the first 5 eligible commissions from each friend.</p></div>')
def ref_tabs(): return seg(['My referrals','Rules'],'My referrals','radio','Refer and earn')
def ref_pinned(wallet): return f'<div class="tcx-pinned">{wallet}</div>'
def progress_section(kind='data'):
    if kind=='empty':
        return section('Commission progress',end='<span></span>')+empty_card('users','No friends yet','Share your code or link. Friends who sign up with it show up here, with their progress towards 5 commissions.')
    if kind=='loading':
        return section('Commission progress',end='<span></span>')+rlist([rrow_skel() for _ in range(3)],'Loading referrals')
    return section('Commission progress')+rlist([rrow(*r) for r in REFS])
def refer_home(kind='data'):
    vals=('0','0','₦0.00','₦0.00') if kind=='empty' else ('12','8','₦56,400','₦12,300')
    load=kind=='loading'
    stats=('<section class="tcx-statstrip" aria-busy="true" aria-label="Your referrals, loading">'+''.join(f'<div class="tcx-statstrip__cell">{ic(i)}<div class="tcx-skel" style="width:48px;height:15px;margin:3px 0 2px"></div><span class="caption tcx-secondary">{l}</span></div>' for i,l in [('users','Friends invited'),('shieldcheck','Active referrals'),('coins','Total earned'),('hourglass','Pending')])+'</section>') if load else stat_strip(vals)
    wal=ref_wallet(loading=True) if load else (ref_wallet('₦0.00','Nothing to withdraw yet',True) if kind=='empty' else ref_wallet())
    body=(ref_bar('Refer & earn')+ref_headline()+facts_strip(load)+ref_tabs()+stats+ref_code_card(loading=load)+progress_section(kind))
    return body,ref_pinned(wal)
def phones_ref(items):
    out=[]
    for fn,theme,cap,kw in items:
        body,foot=fn()
        out.append((body,None,theme,cap,dict(foot=foot,**kw)))
    return screens(out)
re_=phones_ref([(lambda:refer_home(),'dark',None,{'min_h':1200}),(lambda:refer_home(),'light',None,{'min_h':1200}),
                (lambda:refer_home('empty'),'dark','no referrals yet',{'min_h':1200}),(lambda:refer_home('loading'),'dark','loading, skeletons in the exact layout',{'min_h':1200})])
C['ReferEarnScreen']=(doc('Screens',1250,'Refer and earn screen',re_,wide=True,themed=False),
'''# ReferEarnScreen

Invite friends and earn 20% of their trading fees, on the first 5 eligible commissions from each friend. Built from the CEO's reference (`references/ceo-2026-12-12/referral-home.jpg`) in our night vault, not its purple, and to the official programme policy (`docs-referral-programme.md`). **Designed only: Refer & Earn has no backend yet.** The rate, the limit, every amount and every status on it come from the server: nothing drawn here is a rule, and the figures are the reference's own examples.

**Primary action:** "Share invitation", the one gold-filled button on the screen. The screen's one gold border is the referral wallet card, pinned at the bottom.

**Components:** ScreenBar (back, "Refer & earn", a support button), the headline, StatStrip in its facts variant, SegmentedControl (My referrals, Rules), StatStrip (four figures), ReferralCodeCard, SectionHeader with "View all", CommissionProgress rows, and ReferralWalletCard in a pinned footer. A pushed screen, so no tab bar.

**Top to bottom (the reference's order)**
1. **Title and support.** "Refer & earn" with the headset button at the right ("Contact support", hit 44). The reference has the TENCOINX logo between the back arrow and the headset; a pushed screen has none here, as on every other pushed screen.
2. **Headline.** "Invite friends, earn 20%" in `display`, with "20%" in `primaryLight` (it is the programme's one figure), then "Earn 20% of your friends' trading fees on the first 5 eligible commissions from each friend." in `body`. This is the screen's one `display`, as on Create account; the money hero is the wallet card, in `title`. The 3D gift art, the coin and the purple glow of the reference are left out: gold-on-black illustration is for the promo card and empty states only.
3. **Facts strip.** Commission rate 20%, Commissions per friend 5, Friends you can invite: No limit.
4. **Segments.** "My referrals" and "Rules". Choosing Rules opens the Referral rules screen (pushed); going back returns here with My referrals selected.
5. **Four figures.** Friends invited, Active referrals, Total earned, Pending (the reference's four, as one StatStrip rather than four tiles: a quiet card, and the figures line up).
6. **Code and link.** The ReferralCodeCard: code with copy, link with copy, Share invitation, the QR button, then WhatsApp, Telegram, SMS and More.
7. **Commission progress.** A SectionHeader with "View all" (opens the list), then up to three CommissionProgress rows: a friend's masked handle, joined date, "3 of 5" with its bar, and a status: Active, Completed, or "Not verified yet" for a friend at 0 of 5 who has not finished identity verification.
8. **The referral wallet card**, pinned at the bottom, with the amount available to withdraw. Tapping it opens the ReferralWalletScreen.

**Departures from the reference**
- Sentence case throughout ("Refer & earn", "Share invitation", "Friends invited"), no logo in the bar, no purple, no glow, no gift art, a segmented control that follows our Segmented control recipe (gold wash, never a solid fill).
- "Multiple Referrals: Unlimited" becomes "Friends you can invite: No limit", and the StatStrip order is value, then label. "Max per Referral: 5 Commissions" is "Commissions per friend: 5".
- The reference shows full usernames ("User_004235"). Ours are **masked handles** ("@ch***ma") and never a full name.
- The reference's link field shows "https://tencoinx.com/ref/TX8246". We show "tencoinx.com/ref/TX8246" and copy and share the full link.
- The progress bar is five pips, not a continuous bar, and "Completed" is neutral rather than green (see CommissionProgress).

**Behaviour**
- Copy a code or link: the icon becomes a check and "Copied" is announced. Share opens the system share sheet with a message that names TenCoinX and carries the link. The QR button opens a sheet with the code as a QR image. Share targets open that app with the same message.
- "View all" opens ReferralListScreen. The wallet card opens ReferralWalletScreen. The Rules segment opens ReferralRulesScreen.
- A pull to refresh reloads everything. The figures update when a friend's trade earns a commission.

**States**
- **Phones shown:** dark; light; dark with no referrals yet; dark loading.
- **No referrals yet:** real zeros ("0", "₦0.00"), the code and link still there so the first invite is one tap, an EmptyState in place of the list ("No friends yet", one line on what happens; no second button, because Share invitation is the action), and the wallet card at "₦0.00, Nothing to withdraw yet".
- **Loading:** the headline and labels stay; the facts, the four figures, the code and link, the rows and the wallet amount are skeletons in the same layout. Share is disabled until the code exists.
- **Error:** an ErrorBanner under the segments ("Your referrals didn't load. Check your connection, then try again.") with Retry; the last known figures stay below it. If the code itself fails, the banner replaces the code card; Share stays disabled. A partial failure (for example only the progress list) puts the note in that section only.
- **Offline:** the slim offline banner under the title. The code and link still copy from cache and Share works; the figures show their last values with their time. The wallet card still opens, and Withdraw there is disabled with "You're offline."
- **Programme paused, or the user not eligible:** a NoticeCard above the code says why, and Share is disabled with that reason.
- **Reduced motion:** nothing animates here apart from the copy tick and the skeleton shimmer, which stops.

**Open points (the CTO decides; the design does not)**
1. Which currency the referral wallet is held in (naira, dollars or the coin). The screen shows naira because the reference does.
2. What makes a referral "active" (a first eligible trade? any trade in a period?).
3. When pending becomes available (policy 6.4 and 7.2 say "settlement and validation").
4. The minimum withdrawal.
5. The facts strip and the Rules say "No limit" on friends, as the CEO's reference does. **The policy is silent on a cap on the number of friends** (3.3 only limits commissions per friend), so this is the CEO's statement, not the policy's. It must come from the server.

**Data the screen needs** (none exists today)
- A referral code, a link and the commission rate and limit for the user.
- Counts: friends invited (attributed sign-ups), active referrals, total earned, pending.
- Per friend: a masked handle, the joined date, the commission counter (0 to 5) and a status (`active`, `completed`, `unverified`), paged.
- The referral wallet's available balance and its currency.
- Attribution of the code at sign-up and the fraud and self-referral rules (policy 4 and 10). Programme terms.
''')

# ---- ReferralRulesScreen (new, referral-rules.jpg) ------------------------------------------------
RULES=[('percent','Commission rate',"You earn 20% of the trading fee on each eligible trade, not of the trade amount.",'20%'),
       ('layers','Commission limit','You can earn a commission up to 5 times from each friend.','5 times'),
       ('infinity','Friends you can invite','Invite as many friends as you like.','No limit'),
       ('shieldcheck','Eligibility','A friend must sign up with your code, verify their identity and make eligible trades.',None),
       ('wallet','Earnings','Commissions are recorded in your referral wallet and become available to withdraw once they clear.',None),
       ('upload','Withdrawal','Withdraw available earnings with the methods TENCOINX supports. Limits, a minimum and fees may apply.',None)]
def rule(i,t,d,v):
    chip=f'<span class="tcx-valuechip bodyStrong tcx-num">{v}</span>' if v else ''
    return f'<li class="tcx-rule"><span class="tcx-listrow__well" aria-hidden="true">{ic(i)}</span><div class="tcx-rule__text"><div class="bodyStrong">{t}</div><div class="body tcx-secondary">{d}</div></div>{chip}</li>'
def rules_card():
    return f'<section class="tcx-card" aria-label="Key referral rules" style="display:flex;flex-direction:column;gap:4px"><h2 class="headline" style="margin:0 0 4px">Key referral rules</h2><ul class="tcx-rules">{"".join(rule(*r) for r in RULES)}</ul></section>'
def important_note():
    return (f'<div class="tcx-notice" role="note" style="align-items:flex-start"><span class="tcx-notice__well">{ic("info")}</span><span class="tcx-notice__text"><span class="headline" style="display:block;margin-bottom:2px">Important</span>'
            '<span class="body tcx-secondary">You earn 20% on the first 5 eligible commissions from each friend. After the 5th, that friend no longer earns you commission. Your friend can keep using TENCOINX as normal.</span></span></div>')
def rules_body():
    return (ref_bar('Referral rules')+'<p class="body tcx-secondary" style="margin:0">Understand how Refer &amp; earn works, what you earn and the conditions that apply.</p>'
            +facts_strip()+step_flow(terms=False)+rules_card()+example_card()+important_note()
            +"<p class=\"body tcx-secondary\" style=\"margin:0\">Taking part doesn't guarantee referral income. You earn commission only when a friend's eligible trades generate trading fees and the programme conditions are met. Cancelled, reversed or duplicate trades don't count.</p>")
def phones_plain(items):
    return screens([(b,None,t,c,dict(bar=False,**kw)) for b,t,c,kw in items])
rl=phones_plain([(rules_body(),'dark',None,{}),(rules_body(),'light',None,{})])
C['ReferralRulesScreen']=(doc('Screens',1800,'Referral rules screen',rl,wide=True,themed=False),
'''# ReferralRulesScreen

What the programme is, in plain words: how it works, six key rules, the five-commission example and the one note that matters. Built from the CEO's reference (`references/ceo-2026-12-12/referral-rules.jpg`) in our night vault, not its purple, with every fact taken from the official programme policy. **Designed only: Refer & Earn has no backend yet; the rate, the limit and the rules come from the server.**

**Primary action:** none. This is a reading screen; the way back is the back button. The user's action, "Share invitation", is on the screen they came from.

**Components:** ScreenBar (back, "Referral rules", a support button), a one-line intro, StatStrip (facts variant), StepFlow, a card of rule rows, CommissionTrack, a note, and a fine-print paragraph. A pushed screen, so no tab bar and no gold border: it carries no money figure of its own.

**Top to bottom (the reference's order)**
1. **Title, support and the one-line intro:** "Understand how Refer & earn works, what you earn and the conditions that apply."
2. **Facts strip:** Commission rate 20%, Commissions per friend 5, Friends you can invite: No limit.
3. **How it works.** StepFlow, four steps: Share your link; A friend joins ("They sign up with your code and verify their identity."); They trade ("Their eligible trades count."); You earn 20% ("You earn 20% of the trading fee, up to 5 times per friend."). Vertical, not four across (see StepFlow).
4. **Key referral rules.** Six rows: an icon well, a title in `bodyStrong`, and one sentence in `body` (13, so the rule is read at the floor). Commission rate ("20%"), Commission limit ("5 times"), Friends you can invite ("No limit") each carry a gold value chip (`primarySoft` wash over `surface`, `primaryBorder`, `primaryLight`, `bodyStrong`; the same recipe as a selected filter chip, 4.55:1 in light). Eligibility, Earnings and Withdrawal have no chip.
5. **Commission example, for each friend you refer.** CommissionTrack: five gold steps at 20%, then a locked "6th and after: No commission", and the policy's worked example as an illustration.
6. **Important.** A note with an info icon: "You earn 20% on the first 5 eligible commissions from each friend. After the 5th, that friend no longer earns you commission. Your friend can keep using TENCOINX as normal."
7. **Fine print.** "Taking part doesn't guarantee referral income. You earn commission only when a friend's eligible trades generate trading fees and the programme conditions are met. Cancelled, reversed or duplicate trades don't count." (Policy 13 and 8.2.)

**Corrections to the reference, taken from the policy**
- It says "up to 5 times per friend", never "up to 5 times" alone: the limit is per referred friend (3.2, 3.3). The reference's "(Up to 5 Times)" under "You Earn 20%" is the same statement made ambiguous.
- Commission is **20% of the trading fee**, not of the trade (3.1). The Commission rate row says so.
- "Commissions are automatically credited to your Referral Wallet" becomes "recorded in your referral wallet and become available to withdraw once they clear": the policy credits commissions "according to the applicable settlement and validation requirements" (7.2). **When pending becomes available is an open point.**
- "Withdraw to your Fiat or Crypto wallet" becomes "with the methods TENCOINX supports; limits, a minimum and fees may apply". The policy (7.3) does not say fiat or crypto. **Which currency the wallet is held in, and the minimum, are open.**
- The reference's green check circles on the last three rules say nothing the text does not, so they are dropped. The policy line that taking part does not guarantee income, which the reference lacks, is added.

**Departures from the reference:** sentence case; no logo, 3D art, coin or shield artwork; no purple or glow; the steps are a vertical list; the five-step track is drawn at 393 with the sixth step set apart by a hairline and a lock.

**Behaviour:** static and scrollable. It opens from the Rules segment, and from "Referral terms" if the terms link is shown elsewhere. Nothing on it is a control except the back and support buttons.

**States:** the content is static, so loading is the page's text with the three facts as skeleton blocks until the server returns the rate and limit; if it cannot, the screen falls back to rule text without figures ("A share of the trading fee", "A limited number of commissions per friend") and an ErrorBanner with Retry, rather than showing a number it does not know. **Offline:** the last loaded rules stay. **Empty:** not applicable.

**Accessibility:** one `h2` per card in order; the steps and the track are ordered lists; the value chips are text, not controls; the gold values pass 4.5:1 in both themes; all rule text is 13 pt.

**Data the screen needs** (none exists today): the commission rate and the per-friend limit from the server; the programme wording, versioned, with the terms link (policy 11 says any amendment is announced through official channels).
''')

# ---- ReferralWalletScreen (new: policy section 7, no CEO reference) ---------------------------------
MIN_REASON='The minimum withdrawal is ₦5,000.00. You need ₦3,800.00 more.'
def wallet_hero(avail='₦44,100.00',total='₦56,400.00',pend='₦12,300.00',loading=False):
    if loading:
        return ('<section class="tcx-hero" aria-busy="true" aria-label="Referral wallet, loading"><div class="tcx-hero__body"><div class="tcx-skel" style="width:140px;height:16px"></div><div class="tcx-skel" style="width:190px;height:36px;margin-top:12px"></div></div>'
                '<div class="tcx-hero__split"><div class="tcx-hero__half"><span class="bodyStrong">Total earned</span><div class="tcx-skel" style="width:70px;height:15px"></div></div><div class="tcx-hero__rule"></div><div class="tcx-hero__half"><span class="bodyStrong">Pending</span><div class="tcx-skel" style="width:70px;height:15px"></div></div></div></section>')
    return (f'<section class="tcx-hero" aria-label="Referral wallet balance"><div class="tcx-hero__glow"></div><div class="tcx-hero__body"><div class="tcx-hero__top"><div class="tcx-hero__title"><span class="headline">Available to withdraw</span>'
            f'<button class="tcx-iconbtn tcx-press" style="width:28px;height:28px;background:transparent;border:0" aria-label="Hide balances">{ic("eye","16")}</button></div></div>'
            f'<div class="display tcx-num" style="margin-top:8px">{avail}</div></div>'
            f'<div class="tcx-hero__split"><div class="tcx-hero__half"><span class="bodyStrong">Total earned</span><span class="figure tcx-num tcx-gold">{total}</span><span class="caption tcx-secondary">All your commissions</span></div><div class="tcx-hero__rule"></div>'
            f'<div class="tcx-hero__half"><span class="bodyStrong">Pending</span><span class="figure tcx-num tcx-gold">{pend}</span><span class="caption tcx-secondary">Not available yet</span></div></div></section>')
def wd_block(state):
    """state: ok | min | kyc | zero | offline. The reason is body text at full strength: it is what the user needs in order to act."""
    reasons={'min':MIN_REASON,'kyc':'Verify your identity to withdraw.','zero':'Nothing to withdraw yet. Commissions show here once your friends trade.'}
    notice=(f'<button class="tcx-notice tcx-press"><span class="tcx-notice__well">{ic("shield")}</span><span class="tcx-notice__text"><span class="headline" style="display:block">Verify your identity to withdraw</span>'
            f'<span class="caption tcx-secondary">Finish identity verification to take your earnings out. It takes a few minutes.</span></span><span class="tcx-chev">{ic("chev")}</span></button>') if state=='kyc' else ''
    dis=state!='ok'
    btn=f'<button class="tcx-btn tcx-btn--primary tcx-btn--block tcx-press"{" aria-disabled=\"true\" aria-describedby=\"wd-why\"" if dis else ""}>{ic("upload","18")}Withdraw</button>'
    why=(f'<p class="body tcx-secondary" id="wd-why" style="margin:0;text-align:center">{reasons[state]}</p>' if dis else '<p class="caption tcx-secondary" style="margin:0;text-align:center">Minimum withdrawal ₦5,000.00. Limits and fees may apply.</p>')
    return notice+btn+why
def hrow(icon,title,sub,amt,amt_cls,chip_cls,chip,reason=None):
    r=f'<span class="body tcx-secondary" style="display:block;margin-top:4px">{reason}</span>' if reason else ''
    return (f'<button class="tcx-listrow tcx-press" style="width:100%;text-align:left;align-items:flex-start;padding-top:12px;padding-bottom:12px"><span class="tcx-listrow__well">{ic(icon)}</span>'
            f'<span class="tcx-listrow__main"><span class="bodyStrong" style="display:block">{title}</span><span class="caption tcx-secondary">{sub}</span>{r}</span>'
            f'<span class="tcx-listrow__end"><span class="figure tcx-num {amt_cls}">{amt}</span><span class="tcx-chip tcx-chip--{chip_cls} captionStrong">{chip}</span></span></button>')
COMM=[('coins','Commission from @ch***ma','Commission 3 of 5, 12 Dec','₦1,200.00','','pending','Pending'),
      ('coins','Commission from @ib***im','Commission 5 of 5, 11 Dec','+₦2,400.00','tcx-up','completed','Available'),
      ('coins','Commission from @ta***yo','Commission 1 of 5, 9 Dec','+₦800.00','tcx-up','completed','Available'),
      ('coins','Commission from @ng***zi','Commission 2 of 5, 8 Dec','₦950.00','','failed','Reversed')]
WDS=[('upload','Withdrawal','13 Dec, 09:15','₦20,000.00','','completed','Successful',None),
     ('upload','Withdrawal','14 Dec, 08:40','₦10,000.00','','pending','Pending',"We're processing it. We'll tell you when it's done."),
     ('upload','Withdrawal','10 Dec, 16:22','₦5,000.00','','failed','Failed',"The payout didn't go through. The money is back in your available balance."),
     ('upload','Withdrawal','6 Dec, 11:05','₦8,000.00','','failed','Reversed','The payout was returned. The money is back in your available balance.')]
show_more=f'<button class="tcx-table__foot bodyStrong tcx-press" style="width:100%"><span>Show more</span>{ic("chev")}</button>'
def history(active,empty=False,loading=False):
    head=section('History',end='<span></span>')+seg(['Commissions','Withdrawals'],active,'tab','History')
    if loading:
        sk='<div class="tcx-listrow" aria-hidden="true"><div class="tcx-skel" style="width:32px;height:32px;border-radius:999px"></div><div style="flex:1"><div class="tcx-skel" style="width:60%;height:13px"></div><div class="tcx-skel" style="width:40%;height:11px;margin-top:6px"></div></div><div class="tcx-skel" style="width:64px;height:15px"></div></div>'
        return head+f'<div class="tcx-list" aria-busy="true" aria-label="Loading history">{sk*3}</div>'
    if empty:
        if active=='Commissions': return head+empty_card('history','No commissions yet',"A commission shows here when a friend's eligible trade earns you one.")
        return head+empty_card('upload','No withdrawals yet','Your withdrawals show here, with their status.')
    if active=='Commissions': rows=''.join(hrow(i,t,s,a,c,k,ch) for i,t,s,a,c,k,ch in COMM)
    else: rows=''.join(hrow(i,t,s,a,c,k,ch,r) for i,t,s,a,c,k,ch,r in WDS)
    return head+f'<div class="tcx-list" role="list" aria-label="{active}">{rows}{show_more}</div>'
def wallet_body(kind='ok',active='Commissions'):
    if kind=='loading':
        return ref_bar('Referral wallet')+wallet_hero(loading=True)+'<button class="tcx-btn tcx-btn--primary tcx-btn--block" aria-disabled="true" aria-busy="true" aria-label="Loading"><span class="tcx-spinner"></span></button>'+history('Commissions',loading=True)
    if kind=='zero': return ref_bar('Referral wallet')+wallet_hero('₦0.00','₦0.00','₦0.00')+wd_block('zero')+history(active,empty=True)
    if kind=='min': return ref_bar('Referral wallet')+wallet_hero('₦1,200.00')+wd_block('min')+history(active)
    if kind=='kyc': return ref_bar('Referral wallet')+wallet_hero()+wd_block('kyc')+history(active)
    return ref_bar('Referral wallet')+wallet_hero()+wd_block('ok')+history(active)
wl_=phones_plain([(wallet_body('ok'),'dark',None,{}),(wallet_body('ok','Withdrawals'),'light','Withdrawals: successful, pending, failed and reversed',{}),
                  (wallet_body('min'),'dark','Withdraw unavailable: below the minimum',{}),(wallet_body('kyc'),'light','Withdraw unavailable: identity not verified',{}),
                  (wallet_body('zero'),'dark','nothing earned yet',{'min_h':700}),(wallet_body('loading'),'dark','loading, skeletons in the exact layout',{'min_h':700})])
C['ReferralWalletScreen']=(doc('Screens',1500,'Referral wallet screen',wl_,wide=True,themed=False),
'''# ReferralWalletScreen

The referral wallet: what the user has earned from referrals, what they can take out, and the history of both. **There is no CEO reference for it: it is designed in this guide's language from section 7 of the official programme policy. Designed only: Refer & Earn has no backend yet, and this screen moves money, so it needs a product spec and a ledger design before it is built.** Every amount, the currency, the minimum and the fees come from the server.

**Primary action:** "Withdraw", the one gold-filled button. The screen's one gold border is the balance card at the top.

**Components:** ScreenBar (back, "Referral wallet", a support button), the HeroCard shell (the available amount and two figures), a NoticeCard (only when identity is not verified), Button, a SectionHeader, SegmentedControl (Commissions, Withdrawals), and a ListRow group with a "Show more" row. Reached from the wallet card on Refer & earn, so no tab bar.

**Top to bottom (policy 7.1)**
1. **Balance card.** "Available to withdraw" (`headline`, with the hide-balances eye) over the amount in `display`. Under a hairline, two halves: **Total earned** and **Pending** (`figure` in `primaryLight`, with a caption: "All your commissions" and "Not available yet"). The available amount is the hero because it is the one number the user can act on. The wallet is separate from the user's crypto and fiat balances, so it is not shown in them (7).
2. **Withdraw** and, under it, one line: the minimum and "Limits and fees may apply" when it is available; the reason when it is not.
3. **History.** Segments **Commissions** and **Withdrawals**, then a list and "Show more" (paged, 20 at a time, newest first).
   - **Commissions:** "Commission from @ch***ma", "Commission 3 of 5, 12 Dec" (the commission event number, policy 9), the amount, and a chip: **Pending** (`warning`, the amount in `text`) or **Available** (`success`, the amount in `success` with "+"), or **Reversed** (`danger`, the amount in `text`).
   - **Withdrawals:** the amount in `text` (a debit) with a chip: **Successful** (`success`), **Pending** (`warning`), **Failed** or **Reversed** (`danger`). Pending says what happens next ("We're processing it. We'll tell you when it's done."); Failed and Reversed give the reason in `body`, in plain words, and say where the money is. The reason and the status come from the server as an enum and a message, mapped with an exhaustive switch.
   - The handle is masked, as everywhere a friend appears. A row opens its detail (a receipt for a withdrawal, the ledger entry for a commission). Not drawn.

**When Withdraw is unavailable**
- **Below the minimum** (third phone): Withdraw is dimmed to 40% and the reason sits under it at full strength: "The minimum withdrawal is ₦5,000.00. You need ₦3,800.00 more." The amount and the minimum are examples: both come from the server.
- **Identity not verified** (fourth phone): a NoticeCard above the button, "Verify your identity to withdraw", opens KYC; Withdraw is dimmed with "Verify your identity to withdraw." under it.
- **Nothing available** (fifth phone, a new user): "Nothing to withdraw yet. Commissions show here once your friends trade." and an EmptyState in the history.
- A press on a dimmed Withdraw still speaks: it repeats the reason in a toast. The reason is also the button's `aria-describedby`. It is never just a dimmed button.
- Other server-side reasons (a limit reached, a withdrawal already pending, the programme paused) use the same pattern: one plain sentence with the cause and the fix.

**Withdrawing** is not drawn: tapping Withdraw opens the amount entry (the app's AmountInput, with the minimum and the available balance), then the confirmation sheet with the fee and the total, then the PIN. It moves money, so it asks for the PIN and uses an idempotency key. The policy's requirements (7.3): account verification, limits, a minimum, fees, security authorisation, regulatory requirements.

**States**
- **Phones shown:** dark (Commissions); light (Withdrawals, with all four statuses); dark below the minimum; light not verified; dark with nothing earned; dark loading.
- **Loading:** skeletons for the balance card and the list; Withdraw is disabled with its spinner; the segments stay live.
- **Error:** an ErrorBanner under the title with Retry; the last known balance stays below it, dimmed. A balance that is unknown shows an en dash, never 0, and Withdraw is disabled with "We couldn't load your balance."
- **Offline:** the slim offline banner; the history shows from cache; Withdraw is disabled with "You're offline."
- **Hidden balances:** the eye hides every figure on the screen (`••••••`) and is remembered, like everywhere.
- **Empty history:** an EmptyState per segment, with no action (there is nothing for the user to do here but wait for friends to trade).

**Open points (the CTO decides)**
1. Which currency the wallet is held in; the figures are naira only as in the reference.
2. The minimum withdrawal, and the fees.
3. When pending becomes available (policy 6.4, 7.2).
4. Which withdrawal methods exist (7.3: "the methods supported by TENCOINX"). The screen does not name one; the withdrawal flow will.
5. Whether a reversed commission also shows a reason from the server (policy 10: rewards can be withheld, reversed or suspended).

**Data the screen needs** (none exists today)
- The wallet: available, total earned, pending, currency.
- The commission ledger, newest first and paged: the friend's masked handle, the commission event number (1 to 5), the amount, the settlement status (`pending`, `available`, `reversed`) and the date (policy 9).
- The withdrawals: amount, status (`pending`, `successful`, `failed`, `reversed`), date and a reason.
- The minimum, the fee and the limits, the user's verification state, and the withdrawal flow itself with an idempotency key.
''')

# ---- ReferralListScreen (new) ---------------------------------------------------------------------------
LIST_CHIPS=['All','Active','Completed']
def list_chips(active):
    return f'<div class="tcx-chips tcx-chips--fit" role="radiogroup" aria-label="Filter referrals">'+''.join(fchip(None,l,l==active) for l in LIST_CHIPS)+'</div>'
def list_body(kind='all',active='All'):
    sub=None if kind=='empty' else '12 friends invited'
    bar=screenbar('My referrals',sub,end=support())
    if kind=='loading':
        return bar+list_chips('All')+'<div class="caption tcx-secondary" aria-hidden="true"><div class="tcx-skel" style="width:96px;height:11px"></div></div>'+rlist([rrow_skel() for _ in range(6)],'Loading referrals')
    if kind=='empty':
        return bar+list_chips('All')+empty_card('users','No friends yet','Share your code or link. Friends who sign up with it show up here, with their progress towards 5 commissions.')
    if kind=='nocompleted':
        return bar+list_chips('Completed')+empty_card('circlecheck','No completed referrals yet','A friend is completed when you have earned 5 commissions from them.')
    rows=[r for r in REFS_ALL if active=='All' or r[3]==active.lower()]
    shown,total=(len(rows),12) if active=='All' else (len(rows),8)
    foot=f'<li class="tcx-listfoot"><button class="tcx-table__foot bodyStrong tcx-press" style="width:100%"><span>Show more</span>{ic("chev")}</button></li>'
    return bar+list_chips(active)+f'<div class="caption tcx-secondary" aria-live="polite">Showing {shown} of {total}</div>'+rlist([rrow(*r) for r in rows],foot=foot)
ll=phones_plain([(list_body(),'dark',None,{}),(list_body('all','Active'),'light','Active filter',{}),(list_body('empty'),'dark','no referrals yet',{'min_h':700}),
                 (list_body('nocompleted'),'dark','a filter with no matches',{'min_h':700}),(list_body('loading'),'dark','loading, skeletons in the exact layout',{})])
C['ReferralListScreen']=(doc('Screens',1250,'Referral list screen',ll,wide=True,themed=False),
'''# ReferralListScreen

Every friend the user has referred, with their commission progress, filtered and paged. It opens from "View all" in the Commission progress section of Refer & earn. **Designed only: Refer & Earn has no backend yet.** There is no CEO reference for it; it is the full list behind the home screen's three rows.

**Primary action:** none. The screen is for reading and filtering, and there is no money figure on it.

**Components:** ScreenBar (back, "My referrals", a one-line subtitle, a support button), FilterChip radiogroup (All, Active, Completed), a "Showing 7 of 12" caption, CommissionProgress rows in one list, and a "Show more" row. A pushed screen, so no tab bar.

**Behaviour**
- **Filters:** All, Active and Completed. A friend who is **Not verified yet** appears under **All** only: they are neither active nor completed. Choosing a chip re-queries the list from the top and announces the result ("Active, 8 friends"); the chips stay live while the list loads. One chip is always on.
- **Paging:** 20 at a time, newest first (by joined date), with a "Showing 7 of 12" caption that updates, and a "Show more" row at the end that appends the next page (cursor-based). The row shows its spinner while it loads. If a page fails, an inline Retry sits in the row; the rows already there stay.
- The rows are informational (see CommissionProgress): masked handle, joined date, "3 of 5" with its bar, and the status.
- A friend's name, phone and email are never shown. The referrer sees only the masked handle.

**States**
- **Phones shown:** dark (All); light (Active); dark with no referrals yet; dark with a filter that has no matches ("No completed referrals yet", with what completes a friend); dark loading.
- **No referrals yet:** an EmptyState, "No friends yet", with one line on what happens. No second button: sharing is on the Refer & earn screen, one back-tap away. The chips stay, so the screen does not change shape when the first friend arrives.
- **A filter with no matches:** an EmptyState inside the card naming the cause.
- **Loading:** six skeleton rows in the same layout; the chips stay live.
- **Error:** an ErrorBanner under the chips with Retry; the cached rows stay below it.
- **Offline:** the slim offline banner; the cached list shows with its time; Show more is disabled with "You're offline."

**Accessibility:** the filters are a `radiogroup` (each a `radio`); the list is a list with a label; the count caption is a polite live region.

**Open points:** what makes a friend "active" (see ReferEarnScreen). The completed count and the active count (8 here, matching the home screen) come from the server so the caption is exact.

**Data the screen needs** (none exists today): a paged referral list (cursor) with a status filter: a masked handle, the joined date, the commission counter (0 to 5), the status, and the total for the current filter.
''')


_pn[0]=_pn_saved
# ---- Cover: the same artwork in both themes -----------------------------------------
_cv=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'cover.src.html')).read()
_style=re.search(r'<style>(.*?)</style>',_cv,re.S).group(1).replace('html, body { margin:0; height:100%; }','html, body { margin:0; }').replace('overflow:hidden; }','}').replace('.cover {','.cover { background:var(--background);').replace('body { background','body.x { background')
_cover=re.search(r'<div class="cover">.*</div>\n</body>',_cv,re.S).group(0).replace('\n</body>','')
_cover=''.join(f'<section data-theme="{t}" style="background:var(--background);color:var(--text)">{uniq(_cover)}</section>' for t in ('dark','light'))
COVER=f'''<!-- @dsCard height=576 -->
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>TENCOINX</title>
<style>{_style}</style>
</head>
<body>
{_cover}
</body>
</html>
'''
os.makedirs(f'{P}/components/Cover',exist_ok=True)
open(f'{P}/components/Cover/preview.html','w').write(COVER)

# ---- Write everything -----------------------------------------------------------
for name,(pv,rd) in C.items():
    os.makedirs(f'{P}/components/{name}',exist_ok=True)
    open(f'{P}/components/{name}/preview.html','w').write(pv)
    open(f'{P}/components/{name}/README.md','w').write(rd)
print(len(C),'components')

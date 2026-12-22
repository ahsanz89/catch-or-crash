"""Renders the icons, splash and store graphic from the game's own drawings (src/ui/art.json). Needs playwright and Chrome.
Run: python3 scripts/make_art.py"""
import base64, json, os, re
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
FONT = base64.b64encode(open(f'{ROOT}/node_modules/@expo-google-fonts/shrikhand/400Regular/Shrikhand_400Regular.ttf', 'rb').read()).decode()
A = json.load(open(f'{ROOT}/src/ui/art.json')); INK = A['ink']
MENU = open(f'{ROOT}/src/engine/menu.ts').read()
THICK = {k: int(v) for k, v in re.findall(r'(\w+): (\d+)', MENU[MENU.index('THICK:'):MENU.index('interface Dish')])}
CHERRY, TEAL, MINT, PAPER, BUTTER = '#C81E3A', '#0E7472', '#A5DDD4', '#FFF6E3', '#F6C445'

def draw(shapes):
    out = ''
    for t, *a in shapes:
        rim = lambda w: f' stroke="{INK}" stroke-width="{w}" stroke-linejoin="round"' if w else ''
        if t == 'p': out += f'<path d="{a[0]}" fill="{a[1]}"{rim(a[2])}/>'
        elif t == 'e': out += f'<ellipse cx="{a[0]}" cy="{a[1]}" rx="{a[2]}" ry="{a[3]}" fill="{a[4]}"{rim(a[5])}/>'
        elif t == 'r': out += f'<rect x="{a[0]}" y="{a[1]}" width="{a[2]}" height="{a[3]}" rx="{a[4]}" fill="{a[5]}"{rim(a[6])}/>'
        else: out += f'<path d="{a[0]}" fill="none" stroke="{a[1]}" stroke-width="{a[2]}" stroke-linecap="round" stroke-linejoin="round"/>'
    return out
def at(x, y, s, body, rot=0): return f'<g transform="translate({x} {y}) scale({s}) rotate({rot})">{body}</g>'
def food(kind, x, y, s, rot=0): return at(x, y, s, f'<g transform="translate(-50 -58)">{draw(A["food"][kind])}</g>', rot)
def gus(mood='eyes', pile=()):
    g = A['gus']; y = 0; layers = ''
    for k in pile: layers += f'<g transform="translate(28 {11 - y - 51.2}) scale(.64)">{draw(A["food"][k])}</g>'; y += THICK[k]
    return draw(g['body']) + draw(g['cap']) + draw(g['face']) + draw(g[mood]) + draw(A['plates']['plate']) + layers + draw(g['arms'])
def rays(cx, cy, r, n, c): return ''.join(f'<path d="M{cx} {cy} L{cx} {cy - r} L{cx + r * .2} {cy - r} Z" fill="{c}" transform="rotate({i * 360 / n} {cx} {cy})"/>' for i in range(n))
def checks(x, y, w, h, s, a=PAPER, b=CHERRY):
    sq = ''.join(f'<rect x="{x + i * s}" y="{y + j * s}" width="{s}" height="{s}" fill="{b}"/>' for j in range(int(h / s + .99)) for i in range(int(w / s + .99)) if (i + j) % 2 == 0)
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{a}"/>{sq}'
def awning(w, h, n):
    k = w / n
    return ''.join(f'<path d="M{i * k} -9 V{h - k / 2} A{k / 2} {k / 2} 0 0 0 {(i + 1) * k} {h - k / 2} V-9 Z" fill="{PAPER if i % 2 else CHERRY}" stroke="{INK}" stroke-width="{k * .06}"/>' for i in range(n))
def svg(w, h, body, box=None): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{box or f"0 0 {w} {h}"}">{body}</svg>'
def sky(w, h, cx, cy): return f'<rect width="{w}" height="{h}" fill="{MINT}"/>' + rays(cx, cy, max(w, h) * 1.6, 16, '#BCE8E0')
def counter(w, y, h, s): return checks(0, y, w, h, s) + f'<rect x="-10" y="{y - s * .3}" width="{w + 20}" height="{s * .52}" fill="#D3DEE1" stroke="{INK}" stroke-width="{s * .09}"/><rect x="0" y="{y - s * .16}" width="{w}" height="{s * .1}" fill="#fff"/>'

BURGER = ('bun', 'patty', 'cheese')
icon = svg(1024, 1024, sky(1024, 1024, 512, 420) + at(188, 356, 5.4, gus('happy', BURGER)) + food('buntop', 510, 160, 3.85, -7) + counter(1024, 912, 112, 128))
fore = svg(1024, 1024, at(262, 452, 4.15, gus('happy', BURGER)) + food('buntop', 511, 296, 2.95, -7))
splash = svg(1024, 1024, at(332, 418, 3, gus('happy', BURGER)) + food('buntop', 511, 306, 2.13, -7)
    + f'<rect x="290" y="790" width="444" height="40" rx="20" fill="#D3DEE1" stroke="{INK}" stroke-width="11"/><rect x="310" y="801" width="404" height="7" rx="3" fill="#fff"/><rect x="290" y="832" width="444" height="190" fill="{MINT}"/>')
# One flat shape for themed icons: burger, plate and paws.
mono = svg(1024, 1024, '''<g fill="#fff"><path d="M322 408 Q322 262 512 262 Q702 262 702 408 Q702 424 686 424 H338 Q322 424 322 408Z"/>
<path d="M306 446 H718 L676 492 L640 450 H306Z"/><rect x="322" y="468" width="306" height="52" rx="26"/><path d="M330 540 H694 V560 Q694 600 640 600 H384 Q330 600 330 560Z"/>
<path d="M232 622 H792 Q764 726 640 726 H384 Q260 726 232 622Z"/><rect x="430" y="742" width="164" height="28" rx="14"/></g>''')
back = svg(1024, 1024, sky(1024, 1024, 512, 470))
title = ''.join(f'<g transform="rotate(-4 250 200)"><text x="84" y="{202 + d}" font-size="88" fill="{c}">Blue Plate</text><text x="196" y="{304 + d}" font-size="96" fill="{c2}">Drop</text></g>' for d, c, c2 in ((6, INK, INK), (0, CHERRY, TEAL)))
feature = svg(1024, 500, f'<style>@font-face{{font-family:S;src:url(data:font/ttf;base64,{FONT})}}text{{font-family:S}}</style>' + sky(1024, 500, 790, 260)
    + at(690, 262, 1.62, gus('eyes', ('waffle', 'cream', 'strawberry'))) + food('blueberry', 786, 118, 1.15) + food('duck', 936, 150, 1.05, 14) + food('sock', 668, 112, .8, -16) + food('buntop', 926, 306, .9)
    + counter(1024, 446, 54, 54) + awning(1024, 52, 16)
    + f'<rect x="28" y="92" width="566" height="262" rx="120" fill="{PAPER}" stroke="{INK}" stroke-width="7" transform="rotate(-4 300 220)"/><rect x="42" y="106" width="538" height="234" rx="107" fill="none" stroke="{CHERRY}" stroke-width="5" transform="rotate(-4 300 220)"/>'
    + title + f'<text x="78" y="412" font-size="31" fill="{INK}">Catch it in order. Or serve it silly.</text>')
JOBS = [
    ('assets/icon.png', icon, 1024, 1024, False), ('design/store/play-store-icon-512.png', icon, 512, 512, False),
    ('assets/adaptive-icon-background.png', back, 1024, 1024, False), ('assets/adaptive-icon-foreground.png', fore, 1024, 1024, True),
    ('assets/adaptive-icon-monochrome.png', mono, 1024, 1024, True), ('assets/splash-icon.png', splash, 1024, 1024, True),
    ('design/store/feature-graphic-1024x500.png', feature, 1024, 500, False),
]
os.makedirs(f'{ROOT}/design/store', exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for path, art, w, h, alpha in JOBS:
        pg = b.new_page(viewport={'width': w, 'height': h})
        pg.set_content(f'<body style="margin:0;background:transparent">{art}<style>svg{{display:block;width:{w}px;height:{h}px}}</style>')
        pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(150)
        pg.screenshot(path=f'{ROOT}/{path}', omit_background=alpha); pg.close()
    b.close()

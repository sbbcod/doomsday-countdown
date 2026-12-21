"""不开浏览器看效果：把一个据点的底图 + 所有部件 + 人（按配置里每件事的位置和姿势）叠成一张图，可选画出路网。
用法：python3 tools/blender/preview.py villa night 输出.jpg [--nav] [--no-people] [--only-static]
先跑过 pack.py。配置读 js/iso-<据点>.js（没有配置也能出图，只是没有人）。
"""
import json, os, sys, subprocess
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); ISO = os.path.join(ROOT, 'assets', 'iso')
room, mode, out = sys.argv[1:4]; flags = sys.argv[4:]
M = json.load(open(os.path.join(ISO, room + '.json'))); CH = json.load(open(os.path.join(ISO, 'chars.json')))
Wd, Hd = M['res']; Bz = M['basis']; SP = M['sprites'][mode]; D = os.path.join(ISO, room, mode)
bgp = os.path.join(D, 'bg.jpg'); bgp = bgp if os.path.exists(bgp) else os.path.join(D, 'bg.png')
im = Image.new('RGBA', (Wd, Hd), (14, 15, 22, 255)); bg = Image.open(bgp).convert('RGBA'); im.paste(bg, (0, 0), bg)
px = lambda c, r, z=0: ((Bz['o'][0] + c * Bz['c'][0] + r * Bz['r'][0]) * Wd, (Bz['o'][1] + c * Bz['c'][1] + r * Bz['r'][1] + z * Bz['z'][1]) * Hd)
zi = lambda c, r: round((r - c + 26) * 10) + 10
cfg = None
try: cfg = json.loads(subprocess.run(['node', os.path.join(HERE, 'check_room.js'), room, '--json'], capture_output=True, text=True).stdout)
except Exception as e: print('没读到配置：', e)
items = []
for gid, m in SP.items():
    if '--only-static' in flags and cfg and gid not in cfg['STATIC'] and not gid.startswith(('door', 'win', 'tv')): continue
    if gid == 'tvon' and mode == 'night': continue
    items.append((max(11, zi(*m['at'])) + (-9999 if gid == 'grime' else 0), 'o', gid, m))
SKINS = ['player', 'mom', 'dad', 'ajie', 'linxiao', 'manBlue', 'womanGreen', 'manOld']
psc = M['ppu'] / CH['ppu']
if cfg and '--no-people' not in flags:
    for i, (k, A) in enumerate(cfg['ACTS'].items()):
        z = (cfg['NAV'][A[4]] + [0, 0, 0])[2]
        items.append((zi(A[0], A[1]) + 1 + (A[7] if len(A) > 7 else 0), 'p', k, (A, z, SKINS[i % len(SKINS)])))
    for i, p in enumerate(cfg['outPts'][:6]): items.append((zi(p[0], p[1]) + 1, 'p', 'z', (([p[0], p[1], 'idle', 'f']), cfg['outZ'], 'zombie')))
for z_, kind, gid, m in sorted(items, key=lambda x: x[0]):
    if kind == 'o':
        p = os.path.join(D, gid + '.png')
        if not os.path.exists(p): continue
        s = Image.open(p).convert('RGBA'); x, y, w, h = m['rect']
        if m.get('move'): x0, y0 = px(*m['at']); x, y = x0 / Wd - (m['anchor'][0] - m['rect'][0]), y0 / Hd - (m['anchor'][1] - m['rect'][1])
        s = s.resize((max(1, round(w * Wd)), max(1, round(h * Hd)))); im.paste(s, (round(x * Wd), round(y * Hd)), s)
    else:
        A, z, skin = m; back = A[3] in 'bB'; pose = A[2] if skin != 'zombie' else 'idle'
        p = os.path.join(ISO, 'chars', f"{skin}_{pose}_{'b' if back and skin != 'zombie' else 'f'}.png")
        if not os.path.exists(p): continue
        fr = Image.open(p).convert('RGBA').crop((0, 0, CH['fw'], CH['fh']))
        if A[3] in 'FB': fr = fr.transpose(Image.FLIP_LEFT_RIGHT)
        fr = fr.resize((round(CH['fw'] * psc), round(CH['fh'] * psc))); x, y = px(A[0], A[1], z)
        im.paste(fr, (round(x - CH['foot'][0] * fr.width), round(y - CH['foot'][1] * fr.height)), fr)
if cfg and '--nav' in flags:
    d = ImageDraw.Draw(im); N = cfg['NAV']; P = lambda n: px(N[n][0], N[n][1], (N[n] + [0])[2] if len(N[n]) > 2 else 0)
    for e in cfg['EDGES'].split(' '):
        a, b = e.split('-'); d.line([P(a), P(b)], fill=(80, 255, 120, 255), width=4)
    for n in N: x, y = P(n); d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=(80, 255, 120, 255)); d.text((x + 9, y - 16), n, fill=(255, 255, 255, 255))
    for k, A in cfg['ACTS'].items():
        z = (N[A[4]] + [0, 0, 0])[2]; x, y = px(A[0], A[1], z); d.line([(x, y), P(A[4])], fill=(255, 210, 60, 255), width=2); d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=(255, 90, 60, 255)); d.text((x + 7, y + 3), k, fill=(255, 230, 120, 255))
    for (c0, r0, w, h, *zz) in cfg['STORE']:
        z = zz[0] if zz else 0; d.polygon([px(c0, r0, z), px(c0 + w, r0, z), px(c0 + w, r0 + h, z), px(c0, r0 + h, z)], outline=(90, 200, 255, 255))
    for p in cfg['outPts']: x, y = px(p[0], p[1], cfg['outZ']); d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(200, 80, 255, 255))
im.convert('RGB').resize((1600, 960)).save(out, quality=88); print('saved', out)

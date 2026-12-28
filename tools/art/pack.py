#!/usr/bin/env python3
"""把 design/codex-art/raw/ 里的原图裁切、压缩成 assets/art/ 里的 webp，并生成 js/gfx-data.js（哪张图里有哪些图标）。
用法：python3 tools/art/pack.py"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
RAW = os.path.join(ROOT, 'design', 'codex-art', 'raw'); OUT = os.path.join(ROOT, 'assets', 'art')
sys.path.insert(0, HERE)
from jobs import SHEETS, QUADS, SPRITES, JOBS
os.makedirs(OUT, exist_ok=True)
data = {'icons': {}, 'pics': {}, 'sprites': {}, 'fields': []}
raw = lambda n: os.path.join(RAW, n + '.png')
save = lambda im, n, q=80: im.save(os.path.join(OUT, n + '.webp'), quality=q, method=6)

# 图标表：4×4，一张图就是一张图集，用 background-position 显示
for name, keys in SHEETS.items():
    if not os.path.exists(raw('sheet-' + name)): continue
    cat = name.rstrip('0123456789'); size = 1024 if cat == 'card' else 576
    save(Image.open(raw('sheet-' + name)).convert('RGB').resize((size, size), Image.LANCZOS), 'i-' + name, 82)
    for i, k in enumerate(keys): data['icons'].setdefault(cat, {})[k] = [name, i]

# 四格图：裁成横幅
for name, keys in QUADS.items():
    if not os.path.exists(raw('quad-' + name)): continue
    im = Image.open(raw('quad-' + name)).convert('RGB'); w, h = im.size[0] // 2, im.size[1] // 2
    cat = name.rstrip('0123456789')
    for i, k in enumerate(keys):
        x, y = (i % 2) * w, (i // 2) * h; m = 5
        c = im.crop((x + m, y + m, x + w - m, y + h - m)); W, H = c.size; hh = int(W * 0.62); top = int((H - hh) * 0.5)
        save(c.crop((0, top, W, top + hh)), 'q-%s-%s' % (cat, k), 78); data['pics']['%s:%s' % (cat, k)] = 'q-%s-%s' % (cat, k)

# 场景
for j in JOBS:
    if j[1] == 'scene' and os.path.exists(raw(j[0])):
        k = j[0][6:]; big = k == 'title'
        im = Image.open(raw(j[0])).convert('RGB'); w = 1536 if big else 1200
        save(im.resize((w, round(w * im.size[1] / im.size[0])), Image.LANCZOS), 's-' + k, 80 if big else 74); data['pics'][k] = 's-' + k
    if j[1] == 'field' and os.path.exists(raw(j[0])):
        save(Image.open(raw(j[0])).convert('RGB').resize((1300, 676), Image.LANCZOS), 'f-' + j[0][6:], 72); data['fields'].append(j[0][6:])

# 战斗小人：抠掉洋红底，每个裁成统一大小，脚底对齐
CELL = 240
for name, keys in SPRITES.items():
    if not os.path.exists(raw('sprite-' + name)): continue
    a = np.asarray(Image.open(raw('sprite-' + name)).convert('RGB')).astype(float); H, W = a.shape[:2]
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mag = np.minimum(r, b) - g                          # 洋红的程度
    alpha = np.clip(1 - (mag - 40) / 110, 0, 1)
    spill = np.clip(np.minimum(r, b) - g, 0, None) * (alpha < 0.98)
    rgb = np.stack([r - spill * 0.9, g, b - spill * 0.9], -1).clip(0, 255)
    im = Image.fromarray(np.dstack([rgb, alpha * 255]).astype('uint8'), 'RGBA')
    sheet = Image.new('RGBA', (CELL * 3, CELL * 2)); cw, ch = W // 3, H // 2
    cells = []
    for i in range(6):
        c = im.crop(((i % 3) * cw, (i // 3) * ch, (i % 3 + 1) * cw, (i // 3 + 1) * ch))
        A = np.asarray(c)[..., 3] > 90; lab, n = nd.label(A)
        if n:
            sz = nd.sum(A, lab, range(1, n + 1)); keep = np.isin(lab, [k + 1 for k in range(n) if sz[k] > sz.max() * 0.03])
            arr = np.asarray(c).copy(); arr[..., 3] = np.where(nd.binary_dilation(keep, iterations=2), arr[..., 3], 0); c = Image.fromarray(arr, 'RGBA')
            ys, xs = np.where(keep); c = c.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        cells.append(c)
    for i, c in enumerate(cells):
        s = min((CELL - 6) / c.size[0], (CELL - 6) / c.size[1]); c = c.resize((max(1, int(c.size[0] * s)), max(1, int(c.size[1] * s))), Image.LANCZOS)
        sheet.paste(c, ((i % 3) * CELL + (CELL - c.size[0]) // 2, (i // 3 + 1) * CELL - c.size[1] - 2)); data['sprites'][keys[i]] = ['sp-' + name, i]
    sheet.save(os.path.join(OUT, 'sp-' + name + '.webp'), quality=86, method=6)

with open(os.path.join(ROOT, 'js', 'gfx-data.js'), 'w', encoding='utf-8') as f:
    f.write('// 由 tools/art/pack.py 生成，别手改：哪张图集里有哪些图标、有哪些场景图\nwindow.GameGfxData = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print({k: len(v) for k, v in data.items()}, 'assets/art %.1f MB' % (tot / 1e6))

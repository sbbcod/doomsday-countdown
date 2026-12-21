"""渲染完之后跑一次（普通 python3，需要 Pillow）：压图 + 把位置数据写成 js/iso-data.js。"""
import json, os, glob, sys
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ISO = os.path.join(ROOT, 'assets', 'iso')
data = {'chars': json.load(open(os.path.join(ISO, 'chars.json'))), 'rooms': {}}
ONLY = sys.argv[1:]            # 只压这几个据点的图（数据文件总是把所有据点都写进去）
for room in sorted(f[:-5] for f in os.listdir(ISO) if f.endswith('.json') and f != 'chars.json'):
    for mode in (('day', 'night') if not ONLY or room in ONLY else ()):
        d = os.path.join(ISO, room, mode)
        bg = os.path.join(d, 'bg.png')
        if os.path.exists(bg):
            im = Image.open(bg).convert('RGBA'); flat = Image.new('RGB', im.size, (22, 24, 30) if mode == 'day' else (10, 11, 18)); flat.paste(im, (0, 0), im)
            flat.save(os.path.join(d, 'bg.jpg'), quality=86, optimize=True); os.remove(bg)
        for p in glob.glob(os.path.join(d, '*.png')): Image.open(p).save(p, optimize=True)
    for p in glob.glob(os.path.join(ISO, 'chars', '*.png')):          # 人物图多，压成 255 色
        im = Image.open(p)
        if im.mode != 'P': im.convert('RGBA').quantize(colors=255, method=2, dither=Image.Dither.NONE).save(p, optimize=True)
    data['rooms'][room] = json.load(open(os.path.join(ISO, room + '.json')))
open(os.path.join(ROOT, 'js', 'iso-data.js'), 'w').write('/* 由 tools/blender/pack.py 生成，别手改 */\nwindow.GameIsoData = ' + json.dumps(data, separators=(',', ':')) + ';\n')
print('ok', sum(os.path.getsize(p) for p in glob.glob(os.path.join(ISO, '**', '*.*'), recursive=True)) // 1024, 'KB')

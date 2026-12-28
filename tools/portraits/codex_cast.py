#!/usr/bin/env python3
"""让 Codex 按选定的画风给角色画头像，再压成游戏里用的 webp。
用法：
  python3 tools/portraits/codex_cast.py draw key1 key2 ... | all   # 每 4 个一批交给 Codex，原图存 design/codex-art/cast/<key>.png
  python3 tools/portraits/codex_cast.py pack                 # 把 cast/ 里的原图压成 assets/portraits/<key>.webp（512px）
画完后跑 node tools/portraits/gen.js 更新 js/portraits.js 里的清单。每张图都会用掉 ChatGPT 的额度。"""
import os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CAST = os.path.join(ROOT, 'design', 'codex-art', 'cast')
REF = os.path.join(CAST, 'tangtang.png')
CODEX = '/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex'

EXTRA = {
    'player_m': '玩家主角（男），26 岁上下的普通上班族。黑色短发略乱，眼神清醒坚定。深色机能外套，拉链拉到一半，里面是灰色 T 恤，肩上是登山包的背带。神态：冷静，知道一切即将发生。',
    'player_f': '玩家主角（女），26 岁上下的普通上班族。黑色及肩发扎成低马尾，几缕碎发，眼神清醒坚定。深色机能外套，拉链拉到一半，里面是灰色 T 恤，肩上是登山包的背带。神态：冷静，知道一切即将发生。',
    'player_x': '玩家主角（中性气质），26 岁上下。黑色中短发，长相中性，戴着连帽外套的帽子，眼神清醒坚定，肩上是登山包的背带。神态：冷静，知道一切即将发生。',
    'xiaoliu_guard': '「小刘」，21 岁，小区保安。圆脸，板寸，表情有点紧张害怕。穿不太合身的黑色保安制服，帽子夹在胳膊下。神态：胆小但想帮忙。',
    'system': '「系统」，没有身体：黑暗中悬浮的一只由青蓝色光点和几何线条组成的眼睛，周围是一圈圈半透明的全息圆环和细小的光粒。整张图只有它，没有人物。',
}

def descs():
    out, lines = {}, open(os.path.join(ROOT, 'design', 'npc-portraits.md'), encoding='utf-8').read().split('\n')
    for i, l in enumerate(lines):
        m = re.match(r'\*\*([a-z_0-9]+) · (.+?)\*\*(（.+?）)? — (.+)', l)
        if m: out[m.group(1)] = '「%s」%s，%s。%s' % (m.group(2).replace('★', '').strip(), m.group(3) or '', m.group(4), lines[i + 1])
    if 'xiaozhou2' in out: out['xiaozhou'] = out.pop('xiaozhou2')
    ex = out.pop('exlover', '')
    if ex: out['exlover_f'] = '画成女性。' + ex; out['exlover_m'] = '画成男性。' + ex
    out.update(EXTRA)
    return out

def draw(keys):
    d = descs()
    if keys == ['all']:
        first = ['player_m', 'player_f', 'player_x', 'system', 'heguodong', 'shenwanjun', 'qinlie', 'baijinghang', 'zombieking']
        keys = first + [k for k in d if k not in first]
    os.makedirs(CAST, exist_ok=True)
    keys = [k for k in keys if not os.path.exists(os.path.join(CAST, k + '.png'))]
    parts = [keys[n:n + 4] for n in range(0, len(keys), 4)]
    with ThreadPoolExecutor(2) as ex: list(ex.map(lambda a: draw_part(a[1], a[0], d), enumerate(parts)))

def draw_part(part, idx, d):
    if True:
        items = '\n'.join('%d. 保存为 design/codex-art/cast/%s.png：%s' % (i + 1, k, d[k]) for i, k in enumerate(part))
        prompt = ('附带的图片 design/codex-art/cast/tangtang.png 是已经定稿的角色「唐糖」，它决定了整套头像的画风和质感：利落的日系二次元立绘，细而利落的墨线，平涂加硬边阴影，'
                  '像印在粗糙旧纸上的漫画彩页，颜色略微发旧，有细颗粒，很暗的紫灰色背景，人物外缘有一圈很细的青色错版边。\n\n'
                  '请用你的图片生成工具，严格保持同样的画风、线条、上色方式、质感和构图，给下面这些别的原创角色各画一张头像（每人一张，不是唐糖本人，长相各不相同）：\n\n' + items + '\n\n'
                  '共同要求：半身像，头部占画面大部分，脸略微侧向一边，取景大小和参考图一致；背景和参考图一样是很暗的紫灰色；正方形 1024×1024；'
                  '年龄要画得像描述里的年龄，中老年人要有相应的皱纹和体态；脸上不要加痣或黑点（描述里写了雀斑、伤疤的除外）；描述里的动物、手里的东西放不下可以省略；'
                  '不要任何文字和水印；都是原创角色，不要模仿任何已有作品里的角色。\n\n'
                  '不要修改仓库里的其他任何文件，不要提交 git。最后用一句话告诉我这几张图是否都保存成功。')
        log = open(os.path.join(CAST, '_log-%d.txt' % idx), 'w')
        print('drawing', part, flush=True)
        subprocess.run([CODEX, 'exec', '-C', ROOT, '-s', 'workspace-write', '-c', 'model_reasoning_effort="low"', '-i', REF, '--', prompt], stdin=subprocess.DEVNULL, stdout=log, stderr=log, timeout=1500)
        print('done', [k for k in part if os.path.exists(os.path.join(CAST, k + '.png'))], flush=True)

def pack():
    from PIL import Image
    out = os.path.join(ROOT, 'assets', 'portraits')
    for f in sorted(os.listdir(CAST)):
        if not f.endswith('.png'): continue
        Image.open(os.path.join(CAST, f)).convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(out, f[:-4] + '.webp'), quality=82, method=6)
        print(f[:-4], os.path.getsize(os.path.join(out, f[:-4] + '.webp')) // 1024, 'KB')

if __name__ == '__main__':
    draw(sys.argv[2:]) if sys.argv[1] == 'draw' else pack()

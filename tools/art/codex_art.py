#!/usr/bin/env python3
"""让 Codex 按统一画风给游戏画图（场景、图标、战场、战斗小人）。人物头像用 tools/portraits/codex_cast.py。
用法：
  python3 tools/art/codex_art.py draw [前缀 ...]   # 画 jobs.py 里还没画的图（可按前缀筛选），3 个 Codex 同时画
  python3 tools/art/codex_art.py list              # 看还差哪些
原图存在 design/codex-art/raw/（不进仓库），再用 tools/art/pack.py 裁切压缩成 assets/art/ 里的 webp。
每张图都会用掉 ChatGPT 的额度；额度用完会自己停下，之后重跑只补没画的。"""
import os, re, subprocess, sys, threading, queue, time
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
RAW = os.path.join(ROOT, 'design', 'codex-art', 'raw')
CAST = os.path.join(ROOT, 'design', 'codex-art', 'cast', 'tangtang.png')
COVER = os.path.join(RAW, 'scene-title.png')
CODEX = '/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex'
sys.path.insert(0, HERE)
from jobs import JOBS, KINDS

stop = threading.Event()

def todo(prefixes):
    return [j for j in JOBS if (not prefixes or any(j[0].startswith(p) for p in prefixes)) and not os.path.exists(os.path.join(RAW, j[0] + '.png'))]

def run(part, n):
    kind = part[0][1]
    K = KINDS[kind]
    refs = [r for r in ([CAST] if K['ref'] == 'cast' or not os.path.exists(COVER) else [COVER]) if os.path.exists(r)]
    names = '、'.join(os.path.relpath(r, ROOT) for r in refs)
    items = '\n\n'.join('%d. 保存为 design/codex-art/raw/%s.png：%s' % (i + 1, j[0], j[2]) for i, j in enumerate(part))
    prompt = ('附带的图片（%s）是已经定稿的画风参考：利落的日系二次元画法，细而利落的墨线，平涂加硬边阴影，像印在粗糙旧纸上的漫画彩页，颜色略微发旧、低饱和，有细颗粒，'
              '暗部是很深的紫灰色，点缀少量珊瑚红、旧粉、橄榄绿、暖黄，物体边缘偶尔有一圈很细的青色错版边。整个游戏的美术都要像同一位画师画的。参考图只用来看画法和颜色，不要把参考图里的那个人画进新图；新图里的人物要按描述画，长相、发型、衣服各不相同，除非描述里写了，否则不许戴红色棒球帽。\n\n'
              '请用你的图片生成工具，严格按这种画风画下面这些图，一个编号就是一张图：\n\n%s\n\n%s\n\n'
              '通用要求：不要任何文字、字母、数字、水印、签名和边框；都是原创内容，不要模仿任何已有作品；不需要反复打草稿，每张生成一次，明显不合要求才重画。'
              '如果图片工具报额度用完，就直接停下并在回答里写 QUOTA。不要修改仓库里的其他任何文件，不要提交 git。最后用一句话告诉我是否都保存成功。') % (names, items, K['rule'])
    args = [CODEX, 'exec', '-C', ROOT, '-s', 'workspace-write', '-c', 'model_reasoning_effort="low"']
    for r in refs: args += ['-i', r]
    logf = os.path.join(RAW, '_log-%s.txt' % part[0][0])
    with open(logf, 'w') as log:
        try: subprocess.run(args + ['--', prompt], stdin=subprocess.DEVNULL, stdout=log, stderr=log, timeout=1500)
        except subprocess.TimeoutExpired: print('TIMEOUT', [j[0] for j in part], flush=True)
    tail = open(logf, errors='ignore').read()[-3000:]
    ok = [j[0] for j in part if os.path.exists(os.path.join(RAW, j[0] + '.png'))]
    print(time.strftime('%H:%M'), 'done %d/%d' % (len(ok), len(part)), ok, flush=True)
    if len(ok) < len(part) and re.search(r"usage limit|QUOTA|rate limit|quota", tail, re.I):
        print('QUOTA?', tail[-400:], flush=True); stop.set()

def draw(prefixes, workers=int(os.environ.get('WORKERS', '3'))):
    os.makedirs(RAW, exist_ok=True)
    jobs = todo(prefixes); q = queue.Queue(); by = {}
    for j in jobs: by.setdefault(j[1], []).append(j)
    n = 0
    for k, L in by.items():
        per = KINDS[k].get('per', 3)
        for i in range(0, len(L), per): q.put((L[i:i + per], n)); n += 1
    print('todo', len(jobs), 'batches', n, flush=True)
    def work():
        while not stop.is_set():
            try: part, i = q.get_nowait()
            except queue.Empty: return
            run(part, i)
    T = [threading.Thread(target=work) for _ in range(workers)]
    [t.start() for t in T]; [t.join() for t in T]
    print('left', [j[0] for j in todo(prefixes)], flush=True)

if __name__ == '__main__':
    if sys.argv[1] == 'list': print(len(todo(sys.argv[2:])), [j[0] for j in todo(sys.argv[2:])])
    else: draw(sys.argv[2:])

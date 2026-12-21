"""人物：全部自己用基本形体搭出来（不用任何现成模型），按末世题材给每个人配行头，渲染成斜视角待机动画条。
用法：Blender --background --python tools/blender/chars.py -- [只做某几个人的 id…]
"""
import bpy, sys, os, math, json
import numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import common as C
from common import mat

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'iso')
try: PPU = json.load(open(os.path.join(OUT, 'apartment.json')))['ppu']     # 和房间同一个比例
except Exception: PPU = 81.558
FW, FH, FRAMES = 120, 230, 8
TALL = 2.1                        # 人画得比真实比例大一点，看得清

SKIN, PALE, TAN = (226, 172, 136), (236, 196, 164), (200, 146, 110)
CHARS = {
    # 主角：连帽衫 + 登山包，随时准备出门搜刮
    'player':  dict(hair=(38, 32, 30), top=(74, 96, 84), pants=(58, 62, 74), shoes=(60, 50, 44), hood=True, pack=(120, 92, 60), skin=SKIN),
    # 妈妈：开衫 + 围裙，盘发，拖鞋
    'mom':     dict(hair=(64, 56, 58), top=(168, 96, 100), pants=(84, 78, 92), shoes=(150, 60, 70), bun=True, apron=(226, 214, 190), fat=1.08, tall=0.93, skin=PALE, female=True),
    # 爸爸：旧夹克 + 眼镜，头发花白，有点肚子
    'dad':     dict(hair=(128, 126, 126), top=(88, 100, 116), inner=(200, 196, 184), pants=(66, 64, 66), shoes=(40, 36, 34), glasses=True, fat=1.16, tall=0.98, skin=SKIN, bald=True),
    # 阿杰：修车工，背带工装 + 工具腰带 + 帽子 + 手套
    'ajie':    dict(hair=(30, 26, 26), top=(196, 120, 52), pants=(56, 76, 104), bib=True, shoes=(70, 52, 38), cap=(150, 52, 44), belt=True, gloves=(60, 56, 52), short=True, fat=1.06, tall=1.03, skin=TAN),
    # 林晓：护士，白大褂 + 急救包 + 马尾
    'linxiao': dict(hair=(66, 40, 32), top=(232, 232, 228), coat=True, inner=(120, 170, 180), pants=(96, 120, 140), shoes=(230, 230, 230), pony=True, medbag=True, fat=0.92, tall=0.96, skin=PALE, female=True),
    'manBlue':    dict(hair=(60, 42, 32), top=(70, 96, 140), pants=(60, 60, 68), shoes=(50, 44, 40), skin=SKIN),
    'manBrown':   dict(hair=(50, 36, 28), top=(120, 92, 66), inner=(180, 170, 150), pants=(72, 78, 60), shoes=(50, 40, 34), fat=1.05, skin=TAN, pack=(80, 84, 70)),
    'womanGreen': dict(hair=(40, 28, 26), top=(92, 132, 104), pants=(70, 70, 86), shoes=(90, 70, 60), pony=True, fat=0.94, tall=0.95, skin=PALE, female=True),
    'manOld':     dict(hair=(214, 212, 208), top=(140, 130, 112), inner=(96, 100, 110), pants=(86, 82, 78), shoes=(44, 40, 38), bald=True, tall=0.93, stoop=7, skin=SKIN, fat=1.04),
    'soldier1':   dict(hair=(36, 32, 28), top=(84, 98, 70), pants=(70, 82, 60), shoes=(40, 38, 34), cap=(70, 84, 58), vest=(52, 60, 48), rifle=True, fat=1.08, tall=1.03, skin=TAN),
    'hitman1':    dict(hair=(26, 24, 24), top=(44, 44, 50), inner=(210, 210, 206), pants=(40, 40, 46), shoes=(24, 24, 24), tie=(120, 30, 34), fat=1.02, tall=1.02, skin=PALE),
    'survivor1':  dict(hair=(96, 64, 40), top=(140, 78, 66), pants=(80, 74, 64), shoes=(60, 48, 40), short=True, scarf=(190, 170, 120), skin=SKIN),
    'robot1':     dict(hair=(150, 92, 54), top=(112, 104, 146), pants=(62, 62, 80), shoes=(80, 70, 70), bun=True, fat=0.94, tall=0.96, skin=PALE, female=True, scarf=(200, 120, 110)),
    'zombie':     dict(hair=(44, 48, 40), top=(96, 100, 88), pants=(62, 64, 60), shoes=(40, 38, 36), skin=(132, 156, 118), zombie=True, short=True, bald=True),
}

def prim(kind, loc, m, **kw):
    if kind == 'box':
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.active_object; o.scale = kw['size']
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        bv = o.modifiers.new('bv', 'BEVEL'); bv.width = kw.get('bevel', 0.03); bv.segments = 3
    elif kind == 'sph':
        bpy.ops.mesh.primitive_uv_sphere_add(radius=kw['r'], location=loc, segments=24, ring_count=14); o = bpy.context.active_object; o.scale = kw.get('scale', (1, 1, 1))
    elif kind == 'cone':
        bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=kw['r1'], radius2=kw['r2'], depth=kw['h'], location=loc); o = bpy.context.active_object
    elif kind == 'torus':
        bpy.ops.mesh.primitive_torus_add(major_radius=kw['r'], minor_radius=kw['t'], location=loc, rotation=kw.get('rot', (0, 0, 0))); o = bpy.context.active_object
    if 'rot' in kw and kind != 'torus': o.rotation_euler = kw['rot']
    o.data.materials.append(m); bpy.ops.object.shade_smooth()
    return o

def empty(loc):
    o = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(o); o.location = loc; return o

def par(ch, p):
    bpy.context.view_layer.update(); ch.parent = p; ch.matrix_parent_inverse = p.matrix_world.inverted()

def build(name, cfg):
    sc = C.reset()
    sc.render.resolution_x, sc.render.resolution_y = FW, FH
    cam = C.camera(sc, scale=FH / PPU, sun=False)
    ctr = Vector((0, 0, TALL * 0.5)); d = 40
    cam.location = ctr + Vector((-d, -d, d * math.sqrt(2) * math.tan(math.radians(30))))
    # 柔和的棚灯：主光从镜头左上，补一点冷色轮廓光
    for nm, en, col, rot in (('key', 2.6, (1, 0.96, 0.9), (50, 0, -75)), ('rim', 1.2, (0.7, 0.8, 1), (60, 0, 120))):
        L = bpy.data.lights.new(nm, 'SUN'); L.energy = en; L.color = col; L.angle = math.radians(20)
        o = bpy.data.objects.new(nm, L); sc.collection.objects.link(o); o.rotation_euler = tuple(math.radians(a) for a in rot)
    M = lambda key, rgb, rough=0.9: mat(f'{name}_{key}', rgb, rough)
    skin = M('skin', cfg['skin']); top = M('top', cfg['top']); pants = M('pants', cfg['pants']); hair = M('hair', cfg['hair'], 0.8); shoes = M('shoes', cfg['shoes'], 0.6)
    dark = M('dark', (28, 28, 32), 0.5)
    fat = cfg.get('fat', 1); zb = cfg.get('zombie')
    root = empty((0, 0, 0)); U = empty((0, 0, 0.9)); par(U, root)
    low, up = [], []
    # 腿、鞋
    legs = []                                              # 每条腿挂在胯上的一个支点上，走路时前后摆
    for sx in (-1, 1):
        E = empty((sx * 0.095 * fat, 0, 0.9)); par(E, root); legs.append((sx, E))
        for o in (prim('cone', (sx * 0.095 * fat, 0, 0.5), pants, r1=0.068, r2=0.092 * fat, h=0.84), prim('box', (sx * 0.095 * fat, -0.035, 0.05), shoes, size=(0.12, 0.27, 0.1), bevel=0.04)):
            par(o, E); low.append(o)
    # 坐着时用的腿：大腿平伸、小腿垂下
    sit = []
    for sx in (-1, 1):
        sit.append(prim('cone', (sx * 0.095 * fat, -0.2, 0.5), pants, r1=0.07, r2=0.09 * fat, h=0.44, rot=(math.radians(90), 0, 0)))
        sit.append(prim('cone', (sx * 0.095 * fat, -0.4, 0.27), pants, r1=0.064, r2=0.074, h=0.46))
        sit.append(prim('box', (sx * 0.095 * fat, -0.44, 0.05), shoes, size=(0.12, 0.27, 0.1), bevel=0.04))
    # 上身
    tw, td = 0.40 * fat, 0.235 * fat
    up.append(prim('box', (0, 0, 1.17), top, size=(tw, td, 0.62), bevel=0.09))
    up.append(prim('box', (0, 0, 0.9), pants, size=(tw * 0.97, td * 0.98, 0.16), bevel=0.06))
    if cfg.get('inner'):                                   # 敞开的外套里露出来的那一条
        up.append(prim('box', (0, -td / 2 - 0.004, 1.2), M('inner', cfg['inner']), size=(0.11, 0.02, 0.5), bevel=0.008))
    if cfg.get('coat'):                                    # 长下摆
        up.append(prim('box', (0, 0.01, 0.78), top, size=(tw * 1.04, td * 1.06, 0.36), bevel=0.06))
    if cfg.get('apron'):
        a = M('apron', cfg['apron']); up.append(prim('box', (0, -td / 2 - 0.006, 0.98), a, size=(tw * 0.7, 0.02, 0.62), bevel=0.008))
        up.append(prim('box', (0, -td / 2 - 0.006, 1.36), a, size=(tw * 0.34, 0.02, 0.16), bevel=0.008))
    if cfg.get('bib'):
        up.append(prim('box', (0, -td / 2 - 0.006, 1.14), pants, size=(tw * 0.62, 0.02, 0.36), bevel=0.008))
        for sx in (-1, 1): up.append(prim('box', (sx * tw * 0.24, -td / 2 - 0.006, 1.4), pants, size=(0.05, 0.02, 0.2), bevel=0.005))
    if cfg.get('vest'):
        up.append(prim('box', (0, 0, 1.2), M('vest', cfg['vest']), size=(tw * 1.06, td * 1.12, 0.46), bevel=0.06))
        for sx in (-1, 1): up.append(prim('box', (sx * 0.09, -td / 2 - 0.04, 1.1), M('pouch', (70, 78, 60)), size=(0.1, 0.05, 0.13), bevel=0.01))
    if cfg.get('tie'): up.append(prim('box', (0, -td / 2 - 0.016, 1.22), M('tie', cfg['tie']), size=(0.04, 0.01, 0.34), bevel=0.004))
    if cfg.get('belt'):
        up.append(prim('box', (0, 0, 0.94), M('belt', (60, 44, 30)), size=(tw * 1.05, td * 1.1, 0.07), bevel=0.02))
        up.append(prim('box', (-tw * 0.46, -0.02, 0.86), M('tool', (90, 70, 46)), size=(0.07, 0.12, 0.17), bevel=0.01))
        up.append(prim('box', (-tw * 0.5, -0.03, 0.97), M('wrench', (170, 174, 178), 0.3), size=(0.02, 0.03, 0.2), bevel=0.004))
    if cfg.get('medbag'):
        b = M('bag', (190, 60, 56)); up.append(prim('box', (-tw * 0.56, -0.02, 0.84), b, size=(0.1, 0.24, 0.2), bevel=0.02))
        w_ = M('w', (240, 240, 236)); up.append(prim('box', (-tw * 0.56 - 0.052, -0.02, 0.84), w_, size=(0.008, 0.1, 0.03), bevel=0)); up.append(prim('box', (-tw * 0.56 - 0.052, -0.02, 0.84), w_, size=(0.008, 0.03, 0.1), bevel=0))
        up.append(prim('box', (0.02, 0, 1.22), b, size=(tw * 1.05, 0.03, 0.03), bevel=0.004, rot=(0, math.radians(-40), 0)))
    if cfg.get('pack'):
        p = M('pack', cfg['pack']); up.append(prim('box', (0, td / 2 + 0.08, 1.2), p, size=(0.3, 0.17, 0.44), bevel=0.05))
        up.append(prim('box', (0, td / 2 + 0.1, 1.45), M('roll', (96, 110, 96)), size=(0.34, 0.12, 0.11), bevel=0.05))
        for sx in (-1, 1): up.append(prim('box', (sx * 0.12, -td / 2 - 0.004, 1.26), p, size=(0.04, 0.015, 0.4), bevel=0.004))
    if cfg.get('rifle'):
        up.append(prim('box', (0.03, td / 2 + 0.05, 1.18), dark, size=(0.035, 0.045, 0.8), bevel=0.008, rot=(0, math.radians(28), 0)))
    if cfg.get('hood'): up.append(prim('sph', (0, td / 2 - 0.01, 1.47), top, r=0.13, scale=(1.15, 0.8, 0.75)))
    if cfg.get('scarf'): up.append(prim('torus', (0, 0, 1.47), M('scarf', cfg['scarf']), r=0.085, t=0.04))
    if zb:
        for (x, z, w_) in ((0.08, 1.25, 0.12), (-0.1, 1.05, 0.1), (0.02, 0.98, 0.08)): up.append(prim('box', (x, -td / 2 - 0.004, z), M('blood', (92, 30, 28)), size=(w_, 0.012, w_ * 0.8), bevel=0.01))
    # 脖子、头
    up.append(prim('cone', (0, 0, 1.5), skin, r1=0.055, r2=0.05, h=0.1))
    Hd = empty((0, 0, 1.52)); par(Hd, U); hd = []
    hz = 1.665
    hd.append(prim('sph', (0, 0, hz), skin, r=0.148, scale=(0.94, 1.0, 1.06)))
    if cfg.get('bald'):
        hd.append(prim('sph', (0, 0.035, hz + 0.02), hair, r=0.146, scale=(0.98, 0.95, 0.98)))
    else:
        hd.append(prim('sph', (0, 0.022, hz + 0.03), hair, r=0.153, scale=(0.99, 1.0, 1.02)))
        hd.append(prim('box', (0, -0.085, hz + 0.1), hair, size=(0.22, 0.09, 0.07), bevel=0.03, rot=(math.radians(-18), 0, 0)))   # 刘海
    if cfg.get('female') and not cfg.get('bun'): hd.append(prim('box', (0, 0.1, hz - 0.08), hair, size=(0.25, 0.1, 0.22), bevel=0.045))
    for sx in (-1, 1):
        hd.append(prim('sph', (sx * 0.052, -0.135, hz + 0.005), M('eye', (240, 236, 150) if zb else (26, 24, 26), 0.3), r=0.017))
        hd.append(prim('sph', (sx * 0.142, 0.0, hz - 0.01), skin, r=0.03, scale=(0.5, 1, 1.2)))
    hd.append(prim('box', (0, -0.142, hz - 0.065), M('mouth', (120, 60, 56) if not zb else (60, 30, 30)), size=(0.05, 0.01, 0.012 if not zb else 0.03), bevel=0.003))
    if cfg.get('bun'): hd.append(prim('sph', (0, 0.11, hz + 0.13), hair, r=0.07))
    if cfg.get('pony'):
        hd.append(prim('sph', (0, 0.15, hz + 0.06), hair, r=0.055)); hd.append(prim('sph', (0, 0.19, hz - 0.08), hair, r=0.05, scale=(0.8, 0.8, 2.2)))
    if cfg.get('cap'):
        cm = M('cap', cfg['cap'], 0.8); hd.append(prim('sph', (0, 0.01, hz + 0.065), cm, r=0.158, scale=(1, 1.02, 0.62)))
        hd.append(prim('box', (0, -0.17, hz + 0.045), cm, size=(0.2, 0.14, 0.02), bevel=0.008))
    if cfg.get('glasses'):
        for sx in (-1, 1): hd.append(prim('torus', (sx * 0.055, -0.143, hz + 0.005), dark, r=0.036, t=0.007, rot=(math.radians(90), 0, 0)))
        hd.append(prim('box', (0, -0.143, hz + 0.008), dark, size=(0.04, 0.008, 0.008), bevel=0))
    for o in hd: par(o, Hd)
    # 胳膊
    arms = []
    glove = M('glove', cfg['gloves']) if cfg.get('gloves') else skin
    for sx in (-1, 1):
        A = empty((sx * (tw / 2 + 0.035), 0, 1.4)); par(A, U); arms.append((sx, A))
        parts = [prim('sph', (sx * (tw / 2 + 0.03), 0, 1.4), top, r=0.078)]
        if cfg.get('short'):
            parts.append(prim('cone', (sx * (tw / 2 + 0.04), 0, 1.27), top, r1=0.06, r2=0.068, h=0.26)); parts.append(prim('cone', (sx * (tw / 2 + 0.04), 0, 1.0), skin, r1=0.045, r2=0.054, h=0.3))
        else:
            parts.append(prim('cone', (sx * (tw / 2 + 0.04), 0, 1.13), top, r1=0.05, r2=0.068, h=0.56))
        parts.append(prim('sph', (sx * (tw / 2 + 0.04), -0.005, 0.82), glove, r=0.056, scale=(0.8, 1, 1.15)))
        for o in parts: par(o, A)
    for o in up: par(o, U)
    for o in sit: par(o, root)
    s = TALL / 1.83 * cfg.get('tall', 1)
    root.scale = (s, s, s)
    tmp = os.path.join(OUT, '_tmp'); os.makedirs(tmp, exist_ok=True)
    R = math.radians
    # 姿势 × 朝向：idle 站着 / work 手上在忙 / sit 坐着；f 正面（朝镜头右下）/ b 背面
    want = os.environ.get('POSES', 'idle,work,sit,walk').split(',')
    variants = [('idle', 'f')] if zb else [(p, d) for p in ('idle', 'work', 'sit', 'walk') if p in want for d in ('f', 'b')]
    for pose, face in variants:
        root.rotation_euler = (0, 0, 0 if face == 'f' else math.pi)
        for o in low: o.hide_render = pose == 'sit'
        for o in sit: o.hide_render = pose != 'sit'
        frames = []
        for i in range(FRAMES):
            ph = math.sin(2 * math.pi * i / FRAMES); ph2 = math.sin(2 * math.pi * i / FRAMES + 1.3)
            U.location = (0, 0, (0.52 if pose == 'sit' else 0.9) + (0.014 * abs(math.cos(2 * math.pi * i / FRAMES)) if pose == 'walk' else 0.006 * ph))
            for sx, E in legs: E.rotation_euler = (R(26 * ph * sx) if pose == 'walk' else 0, 0, 0)
            U.scale = (1, 1 + 0.025 * ph, 1)
            if zb:
                U.rotation_euler = (R(-14 + 2 * ph), R(4 * ph2), R(5 * ph2)); Hd.rotation_euler = (R(8), R(16 + 4 * ph), R(-10 * ph2))
                for sx, A in arms: A.rotation_euler = (R(-72 - (10 if sx > 0 else -14) + 6 * ph * sx), R(sx * -6), 0)
            elif pose == 'work':
                U.rotation_euler = (R(-7 + 1.0 * ph), 0, R(2 * ph2)); Hd.rotation_euler = (R(-12 + 2 * ph), 0, R(4 * ph2))
                for sx, A in arms: A.rotation_euler = (R(-44 + 10 * ph * sx), R(sx * -4), 0)
            elif pose == 'walk':
                U.rotation_euler = (R(-4), 0, R(3 * ph)); Hd.rotation_euler = (R(2), 0, R(-2 * ph))
                for sx, A in arms: A.rotation_euler = (R(-24 * ph * sx), R(sx * -6), 0)
            elif pose == 'sit':
                U.rotation_euler = (R(3 + 0.8 * ph), 0, R(1.0 * ph2)); Hd.rotation_euler = (R(-3 + 1.5 * ph), 0, R(6 * ph2))
                for sx, A in arms: A.rotation_euler = (R(-30 + 2 * ph), R(sx * -5), 0)
            else:
                U.rotation_euler = (R(-cfg.get('stoop', 0) + 0.8 * ph), 0, R(1.2 * ph2)); Hd.rotation_euler = (R(1.5 * ph), 0, R(5 * ph2))
                for sx, A in arms: A.rotation_euler = (R(3 * ph2 * sx), R(sx * -(7 + 1.5 * ph)), 0)
            p = os.path.join(tmp, f'{name}_{i}.png'); C.render(sc, p)
            im = bpy.data.images.load(p); frames.append(np.array(im.pixels[:], dtype=np.float32).reshape(FH, FW, 4)); bpy.data.images.remove(im); os.remove(p)
        sheet = np.concatenate(frames, axis=1)
        out = bpy.data.images.new('sheet', FW * FRAMES, FH, alpha=True)
        out.pixels = sheet.ravel().tolist(); out.filepath_raw = os.path.join(OUT, 'chars', f'{name}_{pose}_{face}.png'); out.file_format = 'PNG'; out.save(); bpy.data.images.remove(out)
    from bpy_extras.object_utils import world_to_camera_view
    p = world_to_camera_view(sc, sc.camera, Vector((0, 0, 0)))
    return [round(p.x, 4), round(1 - p.y, 4)]

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    os.makedirs(os.path.join(OUT, 'chars'), exist_ok=True)
    foot = None
    for n, cfg in CHARS.items():
        if argv and n not in argv: continue
        foot = build(n, cfg); print('DONE', n, foot)
    if not argv:
        json.dump({'fw': FW, 'fh': FH, 'frames': FRAMES, 'foot': foot, 'ppu': PPU, 'list': list(CHARS)}, open(os.path.join(OUT, 'chars.json'), 'w'))

"""公寓（6 楼两居室）的斜视角样板间：建模 → 渲染底图 + 一件件能点的家具。
用法：Blender --background --python tools/blender/apartment.py
输出：assets/iso/apartment/*.png + apartment.json（每件东西在画面里的位置、遮挡顺序、点击范围）
"""
import bpy, sys, os, math, json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import common as C
from common import mat, box, cyl, W

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'iso', 'apartment'); os.makedirs(OUT, exist_ok=True)
ONLY = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []

sc = C.reset()
sc.render.resolution_x, sc.render.resolution_y = 2400, 1440
cam = C.camera(sc, 29, sun=False)

# ---------- 材质 ----------
def tex_mat(name, c1, c2, mortar, bw, bh, scale=1.0, rough=0.8):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes.get('Principled BSDF'); b.inputs['Roughness'].default_value = rough
    tc = nt.nodes.new('ShaderNodeTexCoord'); br = nt.nodes.new('ShaderNodeTexBrick')
    f = lambda rgb: tuple((x / 255) ** 2.2 for x in rgb) + (1,)
    br.inputs['Color1'].default_value = f(c1); br.inputs['Color2'].default_value = f(c2); br.inputs['Mortar'].default_value = f(mortar)
    br.inputs['Scale'].default_value = scale; br.inputs['Mortar Size'].default_value = 0.012
    br.inputs['Brick Width'].default_value = bw; br.inputs['Row Height'].default_value = bh
    nt.links.new(tc.outputs['Object'], br.inputs['Vector']); nt.links.new(br.outputs['Color'], b.inputs['Base Color'])
    return m
# 老小区的配色：发黄的墙、绿墙裙、水磨石、旧木头
WOODF = tex_mat('woodf', (150, 112, 80), (138, 100, 70), (92, 66, 46), 1.6, 0.32)
LWOODF = tex_mat('lwoodf', (172, 140, 100), (160, 128, 90), (112, 88, 62), 1.6, 0.32)
TILEF = tex_mat('tilef', (206, 210, 200), (196, 200, 190), (120, 126, 120), 0.6, 0.6, rough=0.45)
TERRAF = tex_mat('terraf', (150, 142, 130), (140, 132, 120), (100, 94, 86), 0.8, 0.8)
CARPET = tex_mat('redwood', (136, 84, 66), (126, 76, 60), (90, 56, 44), 1.6, 0.32)
TERZ = tex_mat('terz', (164, 168, 154), (154, 158, 144), (108, 112, 102), 1.0, 1.0, rough=0.5)
CONF = tex_mat('conf', (122, 122, 120), (112, 112, 110), (84, 84, 84), 2.0, 2.0)
WALL = mat('wall', (226, 216, 188)); WALLCAP = mat('wallcap', (60, 54, 48)); WALLK = mat('wallk', (200, 212, 206), 0.4); DADO = mat('dado', (118, 148, 126))
WOODM = mat('woodm', (128, 88, 58)); WOODD = mat('woodd', (88, 60, 42)); WOODL = mat('woodl', (176, 142, 100))
WHITE = mat('white', (226, 224, 214), 0.5); STEEL = mat('steel', (140, 148, 156), 0.35); DARK = mat('dark', (44, 44, 50), 0.5)
BLACK = mat('black', (22, 22, 26), 0.3); GLASS = mat('glass', (150, 205, 235), 0.1, emit=0.6)
REDM = mat('red', (178, 60, 52)); BLUEM = mat('blue', (70, 100, 150)); GREENM = mat('green', (80, 132, 80)); LEAF = mat('leaf', (64, 122, 70))
YEL = mat('yel', (206, 166, 62)); FAB = mat('fab', (124, 88, 64), 0.7); FAB2 = mat('fab2', (100, 68, 50), 0.7)
SHEET = mat('sheet', (222, 214, 198), 1.0); BLANK = mat('blank', (88, 110, 140), 1.0); BLANK2 = mat('blank2', (160, 96, 92), 1.0)
CARD = mat('card', (186, 148, 100), 0.9); CARDT = mat('cardt', (158, 122, 80), 0.9); POT = mat('pot', (160, 96, 68))
OLIVE = mat('olive', (92, 104, 70)); RUST = mat('rust', (140, 86, 60)); SAND = mat('sand', (180, 160, 118), 1.0)
SCREEN = mat('screen', (30, 34, 44), 0.15); SCREENON = mat('screenon', (120, 170, 220), 0.2, emit=1.2)

# ---------- 分组：bg = 烤进底图；其余每组渲染成一张能点的图 ----------
GROUPS = {}          # id → {'objs': [...], 'dyn': bool, 'at': (c, r), 'move': bool}
cur = ['bg']
def G(gid, at=None, dyn=False, move=False):
    cur[0] = gid; GROUPS.setdefault(gid, {'objs': [], 'dyn': dyn, 'at': at, 'move': move})
def reg(o):
    GROUPS.setdefault(cur[0], {'objs': [], 'dyn': False, 'at': None, 'move': False})['objs'].append(o); return o
def B(c, r, w, h, z0, z1, m, bevel=0.03): return reg(box(cur[0], c, r, w, h, z0, z1, m, bevel=bevel))
def Cy(c, r, rad, z0, z1, m, v=20): return reg(cyl(cur[0], c, r, rad, z0, z1, m, verts=v))
def Sph(c, r, z, rad, m, sc_=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=rad, location=W(c, r, z), segments=16, ring_count=10)
    o = bpy.context.active_object; o.scale = sc_; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return reg(o)

# ======================= 底图：地板、墙 =======================
G('bg')
B(-0.15, -0.15, 24.3, 16.3, -0.5, -0.02, mat('slab', (90, 86, 84)), 0)
for (c, r, w, h, m) in [(0, 0, 4, 16, CONF), (4, 0, 6, 6, TILEF), (10, 0, 4, 6, TILEF), (14, 0, 10, 6, CARPET), (4, 6, 4, 3, TERZ), (4, 9, 4, 4, WOODF),
                        (8, 6, 10, 7, TERZ), (18, 6, 6, 7, LWOODF), (4, 13, 20, 3, TERRAF)]:
    B(c, r, w, h, -0.05, 0, m, 0)
# 后墙（北、东）画全高；其余的墙剖开只留一截
B(-0.15, -0.15, 24.3, 0.15, 0, 2.5, WALL, 0); B(24, 0, 0.15, 13, 0, 2.5, WALL, 0)
B(-0.15, 0.0, 24.15, 0.02, 0, 1.15, DADO, 0); B(23.98, 0, 0.02, 13, 0, 1.15, DADO, 0); B(4, 0.02, 10, 0.02, 0, 1.5, WALLK, 0)
for c_ in (3.42, 3.66): B(c_, 0.0, 0.2, 0.03, 1.55, 1.85, WHITE, 0)      # 楼道里贴的通知                       # 厨卫的瓷砖墙裙
LOW = 0.5; T_ = 0.16
def lw(c, r, w, h):
    B(c, r, w, h, 0, LOW, DADO, 0); B(c - 0.01, r - 0.01, w + 0.02, h + 0.02, LOW, LOW + 0.04, WALLCAP, 0)
def hwall(r, c0, c1, gaps=()):          # 沿东西方向的矮墙，gaps = 门洞
    x = c0
    for g0, g1 in sorted(gaps) + [(c1, c1)]:
        if g0 > x: lw(x, r - T_ / 2, g0 - x, T_)
        x = max(x, g1)
def vwall(c, r0, r1, gaps=()):
    y = r0
    for g0, g1 in sorted(gaps) + [(r1, r1)]:
        if g0 > y: lw(c - T_ / 2, y, T_, g0 - y)
        y = max(y, g1)
hwall(6, 4, 24, [(6, 7.3), (11.2, 12.4), (15, 16.3)])
vwall(10, 0, 6); vwall(14, 0, 6)
vwall(8, 6, 13, [(6.9, 8.3)]); hwall(9, 4, 8, [(5.4, 6.7)])
vwall(18, 6, 13, [(9, 10.3)])
hwall(13, 4, 24, [(11.5, 14.5)])
vwall(4, 0, 16, [(6.6, 8.4)])
# 阳台栏杆
for c in range(4, 25, 1): Cy(min(c, 23.95), 15.95, 0.04, 0, 0.95, STEEL, 8)
B(4, 15.9, 20, 0.1, 0.9, 0.98, STEEL, 0); B(4, 15.9, 20, 0.1, 0.0, 0.12, WALL, 0)
for r in (13.6, 14.4, 15.2): Cy(23.95, r, 0.04, 0, 0.95, STEEL, 8)
B(23.9, 13, 0.1, 3, 0.9, 0.98, STEEL, 0)
# 楼道：电梯、楼梯
B(0.4, 0.0, 2.4, 0.08, 0, 2.15, STEEL, 0); B(1.57, 0.0, 0.06, 0.1, 0, 2.15, DARK, 0); B(0.3, 0.0, 2.6, 0.1, 2.15, 2.3, DARK, 0)
B(3.15, 0.0, 0.22, 0.06, 1.0, 1.35, DARK, 0); B(3.22, 0.0, 0.08, 0.07, 1.2, 1.28, mat('lift', (230, 80, 60), emit=1.5), 0)
for i in range(6): B(0.25, 12.2 + i * 0.6, 3.3, 0.6, 0, 0.16 * (i + 1), CONF, 0)        # 往天台去的楼梯
# 地毯、门垫
B(9.6, 8.0, 3.8, 2.8, 0, 0.03, mat('rug', (140, 70, 60), 1.0), 0); B(10, 8.4, 3.0, 2.0, 0.03, 0.04, mat('rug2', (186, 158, 128), 1.0), 0)
B(4.4, 6.9, 1.0, 1.2, 0, 0.03, mat('matd', (96, 110, 88), 1.0), 0)
B(15.2, 2.9, 3.6, 1.6, 0, 0.03, mat('rug3', (150, 138, 116), 1.0), 0)
SACK = mat('sack', (224, 218, 200), 1.0)
for k, (c_, r_, z_) in enumerate(((4.35, 1.35, 0), (4.4, 1.9, 0), (4.38, 1.6, 0.28))): B(c_, r_, 0.75, 0.5, z_, z_ + 0.28, SACK, 0.1)
Cy(9.45, 1.6, 0.22, 0, 0.62, mat('gas', (96, 120, 140), 0.5), 16); Cy(9.45, 1.6, 0.08, 0.62, 0.76, DARK, 10)
B(17.3, 6.2, 0.45, 0.42, 0, 1.0, WHITE, 0.03); Cy(17.52, 6.41, 0.17, 1.0, 1.42, mat('jug', (90, 150, 200), 0.2), 16); B(17.36, 6.62, 0.1, 0.02, 0.7, 0.78, REDM, 0); B(17.56, 6.62, 0.1, 0.02, 0.7, 0.78, BLUEM, 0)
B(19.4, 0.02, 1.1, 0.26, 1.95, 2.3, WHITE, 0.03); B(19.45, 0.28, 1.0, 0.01, 2.0, 2.06, DARK, 0)
B(18.2, 13.25, 0.72, 0.66, 0, 0.92, WHITE, 0.03); o = Cy(18.56, 13.93, 0.2, 0.3, 0.32, DARK, 16); o.rotation_euler = (math.radians(90), 0, 0); o.location = W(18.56, 13.92, 0.48)
# 晾衣架（阳台）
G('rack')
for c in (10.5, 13.5):
    Cy(c, 14.6, 0.04, 0, 1.6, STEEL, 8)
B(10.5, 14.57, 3.0, 0.06, 1.56, 1.62, STEEL, 0)
B(10.9, 14.55, 0.6, 0.06, 0.9, 1.56, BLUEM, 0.01); B(11.7, 14.55, 0.5, 0.06, 1.0, 1.56, WHITE, 0.01); B(12.5, 14.55, 0.7, 0.06, 0.8, 1.56, REDM, 0.01)

# ======================= 家具（能点的） =======================
G('fridge'); B(4.3, 0.2, 1.0, 0.9, 0, 1.95, WHITE); B(4.32, 1.08, 0.96, 0.03, 1.2, 1.22, DARK, 0); B(5.12, 1.09, 0.05, 0.04, 0.5, 1.1, STEEL, 0); B(5.12, 1.09, 0.05, 0.04, 1.35, 1.75, STEEL, 0)
G('counter'); B(5.5, 0.2, 4.3, 0.85, 0, 0.85, WOODL); B(5.45, 0.18, 4.4, 0.92, 0.85, 0.92, mat('ctop', (70, 72, 78), 0.3))
B(6.0, 0.35, 0.9, 0.55, 0.92, 0.94, STEEL, 0.01); Cy(6.45, 0.3, 0.03, 0.92, 1.2, STEEL, 8)
for c in (5.6, 6.7, 7.8, 8.9): B(c + 0.05, 1.04, 0.95, 0.02, 0.08, 0.78, WOODM, 0.01)
B(5.5, 0.03, 4.3, 0.35, 1.5, 2.1, WOODL); Cy(9.2, 0.6, 0.16, 0.92, 1.12, STEEL, 16); Cy(9.2, 0.6, 0.17, 1.12, 1.14, DARK, 16)
G('bathtub'); B(10.3, 0.2, 2.6, 1.1, 0, 0.6, WHITE, 0.08); B(10.45, 0.33, 2.3, 0.84, 0.5, 0.61, mat('water', (150, 200, 220), 0.1), 0.02); Cy(10.5, 0.75, 0.03, 0.6, 0.9, STEEL, 8)
G('toilet'); B(12.9, 4.3, 0.7, 0.3, 0, 0.9, WHITE, 0.05); B(12.92, 4.6, 0.66, 0.7, 0, 0.45, WHITE, 0.1); B(12.95, 4.62, 0.6, 0.66, 0.45, 0.5, mat('seat', (220, 220, 214), 0.4), 0.05)
G('basin'); B(10.25, 3.0, 0.6, 0.9, 0, 0.8, WHITE, 0.04); B(10.2, 2.95, 0.7, 1.0, 0.8, 0.88, mat('bas', (228, 232, 236), 0.2), 0.03); Cy(10.35, 3.45, 0.025, 0.88, 1.08, STEEL, 8)
def bed(c, r, w, blanket):
    B(c, r, w, 2.3, 0, 0.3, WOODD); B(c, r - 0.05, w, 0.14, 0, 1.0, WOODD); B(c + 0.05, r + 0.1, w - 0.1, 2.15, 0.3, 0.55, SHEET, 0.08)
    B(c + 0.03, r + 0.95, w - 0.06, 1.32, 0.5, 0.62, blanket, 0.08)
    n = 2 if w > 1.6 else 1
    for i in range(n): B(c + 0.15 + i * (w - 0.3) / n, r + 0.2, (w - 0.3) / n - 0.1, 0.5, 0.55, 0.7, WHITE, 0.1)
G('bed1'); bed(15.0, 0.25, 2.0, BLANK)
G('bed2'); bed(18.2, 0.25, 1.3, BLANK2)
G('nightstand'); B(17.2, 0.25, 0.8, 0.6, 0, 0.6, WOODM); Cy(17.6, 0.55, 0.06, 0.6, 0.85, DARK, 8); Cy(17.6, 0.55, 0.2, 0.85, 1.1, mat('shade', (250, 230, 170), emit=0.8), 12)
G('wardrobe'); B(21.3, 0.15, 2.5, 0.8, 0, 2.2, WOODM); B(22.53, 0.94, 0.04, 0.03, 0.1, 2.1, WOODD, 0)
for c in (22.3, 22.7): B(c, 0.95, 0.05, 0.04, 0.9, 1.3, STEEL, 0)
G('plant1'); Cy(23.2, 5.1, 0.28, 0, 0.45, POT, 14); Sph(23.2, 5.1, 0.95, 0.5, LEAF, (1, 1, 1.2)); Sph(23.0, 5.25, 0.7, 0.3, GREENM)
G('tv'); B(10.2, 6.2, 2.8, 0.6, 0, 0.5, WOODD); B(10.5, 6.42, 2.2, 0.08, 0.6, 1.8, BLACK, 0.02); B(10.56, 6.5, 2.08, 0.02, 0.66, 1.74, SCREEN, 0); B(11.4, 6.35, 0.4, 0.3, 0.5, 0.6, DARK, 0)
G('tvon', dyn=True); B(10.56, 6.515, 2.08, 0.02, 0.66, 1.74, SCREENON, 0)
G('coffee'); B(10.5, 8.8, 2.2, 1.0, 0.32, 0.4, WOODL)
for c, r in ((10.55, 8.85), (12.55, 8.85), (10.55, 9.65), (12.55, 9.65)): B(c, r, 0.1, 0.1, 0, 0.32, WOODD, 0)
Cy(11.1, 9.2, 0.1, 0.4, 0.55, WHITE, 12); B(11.7, 9.1, 0.5, 0.36, 0.4, 0.44, REDM, 0.01)
G('sofa'); B(10.1, 10.7, 3.0, 1.0, 0, 0.42, FAB, 0.08); B(10.1, 11.45, 3.0, 0.3, 0, 0.95, FAB2, 0.1); B(9.9, 10.7, 0.3, 1.05, 0, 0.65, FAB2, 0.1); B(13.0, 10.7, 0.3, 1.05, 0, 0.65, FAB2, 0.1)
for i in range(3): B(10.22 + i * 0.93, 10.75, 0.88, 0.72, 0.42, 0.55, FAB, 0.1)
B(10.3, 11.2, 0.5, 0.25, 0.55, 0.9, YEL, 0.1)
G('armchair'); B(14.0, 8.9, 1.0, 1.1, 0, 0.42, mat('arm', (176, 120, 80), 1.0), 0.08); B(14.75, 8.9, 0.3, 1.1, 0, 0.95, mat('arm2', (156, 102, 66), 1.0), 0.1)
B(14.0, 8.75, 1.05, 0.22, 0, 0.62, mat('arm2', (156, 102, 66), 1.0), 0.08); B(14.0, 9.93, 1.05, 0.22, 0, 0.62, mat('arm2', (156, 102, 66), 1.0), 0.08)
G('dining'); B(14.9, 6.5, 2.2, 1.2, 0.7, 0.78, WOODL)
for c, r in ((14.95, 6.55), (16.95, 6.55), (14.95, 7.55), (16.95, 7.55)): B(c, r, 0.1, 0.1, 0, 0.7, WOODD, 0)
STOOL = mat('stool', (186, 50, 46), 0.4)
for c, r in ((15.55, 8.05), (16.55, 8.05), (14.55, 7.1)): Cy(c, r, 0.2, 0, 0.42, STOOL, 12); Cy(c, r, 0.23, 0.42, 0.46, STOOL, 12)
Cy(15.2, 6.75, 0.075, 0.78, 1.1, REDM, 12); Cy(15.2, 6.75, 0.05, 1.1, 1.17, STEEL, 10)
Cy(15.5, 7.0, 0.16, 0.78, 0.82, WHITE, 14); Cy(16.5, 7.0, 0.16, 0.78, 0.82, WHITE, 14); Cy(16.0, 6.8, 0.1, 0.78, 1.0, mat('vase', (90, 140, 170), 0.3), 12); Sph(16.0, 6.8, 1.12, 0.16, REDM)
G('desk'); B(18.5, 6.2, 3.4, 0.85, 0.7, 0.76, WOODM); B(18.5, 6.25, 0.08, 0.75, 0, 0.7, WOODD, 0); B(21.82, 6.25, 0.08, 0.75, 0, 0.7, WOODD, 0); B(20.9, 6.25, 0.9, 0.75, 0.25, 0.7, WOODD, 0.01)
B(19.3, 6.3, 0.9, 0.06, 0.92, 1.5, BLACK, 0.02); B(19.34, 6.36, 0.82, 0.01, 0.96, 1.46, mat('mon', (90, 150, 130), 0.2, emit=0.9), 0); B(19.65, 6.32, 0.2, 0.12, 0.76, 0.94, DARK, 0)
B(19.35, 6.62, 0.8, 0.26, 0.76, 0.79, DARK, 0.01); B(20.5, 6.3, 0.3, 0.4, 0.76, 1.04, mat('books', (170, 80, 70)), 0.01)
G('chair'); Cy(19.75, 7.65, 0.06, 0.1, 0.45, DARK, 8); Cy(19.75, 7.65, 0.3, 0.02, 0.1, DARK, 5); B(19.45, 7.35, 0.6, 0.6, 0.45, 0.55, DARK, 0.08); B(19.45, 7.88, 0.6, 0.1, 0.55, 1.15, DARK, 0.06)
G('bookshelf'); B(23.15, 8.6, 0.8, 2.0, 0, 2.1, WOODM)
for i, z in enumerate((0.15, 0.65, 1.15, 1.65)):
    B(23.12, 8.68, 0.06, 1.84, z, z + 0.4, WOODD, 0)
    for j in range(7): B(23.1, 8.72 + j * 0.25, 0.05, 0.2, z, z + 0.26 + ((i * 3 + j * 5) % 4) * 0.03, (REDM, BLUEM, GREENM, YEL, WHITE)[(i + j * 2) % 5], 0.005)
G('plant2'); Cy(17.4, 14.5, 0.3, 0, 0.5, POT, 14); Sph(17.4, 14.5, 1.0, 0.5, LEAF, (1, 1, 1.3)); Sph(17.6, 14.3, 0.75, 0.3, GREENM)
G('plant3'); Cy(8.7, 12.4, 0.22, 0, 0.4, POT, 14); Sph(8.7, 12.4, 0.8, 0.4, GREENM, (1, 1, 1.4))
G('shoes'); B(6.4, 6.15, 1.5, 0.5, 0, 0.9, WOODL); B(6.42, 6.64, 0.7, 0.02, 0.1, 0.8, WOODM, 0.01); B(7.16, 6.64, 0.7, 0.02, 0.1, 0.8, WOODM, 0.01); Cy(6.7, 6.4, 0.1, 0.9, 1.1, POT, 10); Sph(6.7, 6.4, 1.25, 0.2, LEAF)
G('shelf')                                            # 次卧的货架（储物区）
B(4.2, 9.2, 0.6, 3.6, 0, 0.06, STEEL, 0)
for z in (0.6, 1.2, 1.8): B(4.2, 9.2, 0.6, 3.6, z, z + 0.05, STEEL, 0)
for r in (9.2, 11.0, 12.74): B(4.2, r, 0.06, 0.06, 0, 1.85, DARK, 0); B(4.74, r, 0.06, 0.06, 0, 1.85, DARK, 0)
G('bg'); B(0.3, 6.9, 0.9, 1.0, 0, 0.03, REDM, 0)

# ---------- 大门（三种） ----------
def doorframe(fu=True):
    B(3.92, 6.5, 0.2, 0.15, 0, 2.25, WALL, 0); B(3.92, 8.35, 0.2, 0.15, 0, 2.25, WALL, 0); B(3.92, 6.5, 0.2, 2.0, 2.1, 2.25, WALL, 0)
    CL = mat('chunlian', (196, 44, 40), 0.8)
    B(3.9, 6.52, 0.02, 0.11, 0.5, 2.0, CL, 0); B(3.9, 8.37, 0.02, 0.11, 0.5, 2.0, CL, 0); B(3.9, 7.0, 0.02, 1.0, 2.12, 2.23, CL, 0)
    if fu:
        o = B(3.92, 7.25, 0.02, 0.5, 1.4, 1.9, CL, 0); o.rotation_euler = (math.radians(45), 0, 0)
        o = B(3.905, 7.42, 0.02, 0.16, 1.57, 1.73, mat('gold', (230, 190, 80), 0.5), 0); o.rotation_euler = (math.radians(45), 0, 0)
G('door_wood', at=(4, 7.5)); doorframe(); B(3.96, 6.65, 0.1, 1.7, 0, 2.1, WOODM, 0.01); B(3.94, 6.8, 0.02, 1.4, 1.1, 1.9, WOODD, 0.01); B(3.94, 6.8, 0.02, 1.4, 0.2, 0.9, WOODD, 0.01); Cy(3.92, 8.1, 0.05, 1.0, 1.1, YEL, 8)
G('door_steel', at=(4, 7.5), dyn=True); doorframe(); B(3.94, 6.65, 0.14, 1.7, 0, 2.1, mat('dsteel', (96, 110, 124), 0.4), 0.01)
for z in (0.25, 1.15): B(3.92, 6.8, 0.02, 1.4, z, z + 0.7, mat('dsteel2', (78, 90, 104), 0.4), 0.02)
Cy(3.9, 8.1, 0.06, 1.0, 1.12, STEEL, 8); Cy(3.91, 7.5, 0.03, 1.55, 1.61, BLACK, 8)
G('door_blast', at=(4, 7.5), dyn=True); doorframe(False); B(3.86, 6.6, 0.28, 1.8, 0, 2.15, mat('dblast', (84, 96, 80), 0.5), 0.03)
o = Cy(3.82, 7.5, 0.38, 1.1, 1.18, STEEL, 16); o.rotation_euler = (0, math.radians(90), 0); o.location = W(3.82, 7.5, 1.2)
for z in (0.3, 1.9): B(3.83, 6.6, 0.04, 1.8, z, z + 0.12, YEL, 0)
G('barricade', at=(5.0, 7.5), dyn=True)
B(4.2, 6.7, 0.7, 0.7, 0, 0.7, CARD, 0.02); B(4.25, 7.45, 0.8, 0.8, 0, 0.8, WOODL, 0.02); B(4.3, 6.85, 0.6, 0.6, 0.7, 1.25, CARD, 0.02); B(4.35, 7.55, 0.6, 0.6, 0.8, 1.35, CARDT, 0.02); B(4.2, 6.6, 0.1, 1.8, 1.4, 1.52, WOODM, 0.01)

# ---------- 窗户：玻璃烤在窗框里；铁栅栏 / 木板 / 钢板各一张叠上去 ----------
WINS = [('n', 6.3, 2.0), ('n', 15.2, 1.6), ('n', 19.6, 1.6), ('e', 1.6, 2.6), ('e', 8.0, 0)]
WINS = [('n', 6.6, 1.8), ('n', 11.2, 1.4), ('n', 19.9, 1.3), ('e', 2.2, 2.4), ('e', 6.4, 1.6)]
BAR = mat('bar', (60, 62, 68), 0.4); PLANK = mat('plank', (160, 118, 76)); PLATE = mat('plate', (112, 120, 128), 0.4)
for i, (side, p, w) in enumerate(WINS):
    z0, z1 = 1.05, 2.05
    def Q(a, depth, wd, zz0, zz1, m, bv=0.0):       # 贴在墙上的一块：a = 沿墙的位置，depth = 离墙多远
        return B(p + a, depth, wd, 0.04, zz0, zz1, m, bv) if side == 'n' else B(24 - depth - 0.04, p + a, 0.04, wd, zz0, zz1, m, bv)
    G(f'win{i}', at=((p + w / 2, 0.2) if side == 'n' else (23.8, p + w / 2)))
    Q(-0.08, 0.0, w + 0.16, z0 - 0.08, z1 + 0.08, WHITE); Q(0, 0.03, w, z0, z1, GLASS); Q(w / 2 - 0.03, 0.05, 0.06, z0, z1, WHITE); Q(-0.12, 0.0, w + 0.24, z0 - 0.14, z0 - 0.08, WHITE)
    G(f'win{i}_bars', at=GROUPS[f'win{i}']['at'], dyn=True)
    n = int(w / 0.22)
    for k in range(n + 1): Q(k * w / n - 0.02, 0.09, 0.04, z0 - 0.05, z1 + 0.05, BAR)
    Q(-0.05, 0.1, w + 0.1, z0 + 0.3, z0 + 0.35, BAR); Q(-0.05, 0.1, w + 0.1, z1 - 0.3, z1 - 0.25, BAR)
    G(f'win{i}_planks', at=GROUPS[f'win{i}']['at'], dyn=True)
    for k, zz in enumerate((z0 - 0.02, z0 + 0.36, z0 + 0.72)):
        o = Q(-0.15, 0.12, w + 0.3, zz, zz + 0.26, PLANK, 0.01); o.rotation_euler = ((0, math.radians((-3, 4, -2)[k]), 0) if side == 'n' else (math.radians((-3, 4, -2)[k]), 0, 0))
    G(f'win{i}_steel', at=GROUPS[f'win{i}']['at'], dyn=True)
    Q(-0.12, 0.12, w + 0.24, z0 - 0.12, z1 + 0.12, PLATE, 0.01)
    for a in (-0.05, w - 0.02):
        for zz in (z0 - 0.05, z1 - 0.02): Q(a, 0.16, 0.07, zz, zz + 0.07, DARK)

# ======================= 会变的东西（有了才出现） =======================
G('generator', at=(21.7, 14.0), dyn=True)
B(21.0, 13.5, 1.4, 1.0, 0.12, 0.8, YEL, 0.06); B(20.95, 13.45, 1.5, 1.1, 0.0, 0.12, DARK, 0.02); B(21.15, 14.5, 0.5, 0.03, 0.3, 0.62, DARK, 0.01); Cy(22.1, 14.0, 0.12, 0.8, 0.95, DARK, 10)
B(20.95, 13.45, 0.06, 0.06, 0, 0.95, DARK, 0); B(22.39, 13.45, 0.06, 0.06, 0, 0.95, DARK, 0); B(20.95, 14.49, 0.06, 0.06, 0, 0.95, DARK, 0); B(22.39, 14.49, 0.06, 0.06, 0, 0.95, DARK, 0); B(20.95, 13.45, 1.5, 1.1, 0.92, 0.97, DARK, 0)
G('diesel', at=(19.9, 14.0), dyn=True)
for c, r in ((19.6, 13.6), (20.05, 13.8), (19.7, 14.25)): B(c, r, 0.36, 0.26, 0, 0.5, REDM, 0.05); B(c + 0.05, r + 0.05, 0.12, 0.1, 0.5, 0.58, DARK, 0.01)
G('battery', at=(22.9, 14.0), dyn=True)
for r in (13.5, 14.0): B(22.75, r, 0.5, 0.36, 0, 0.38, DARK, 0.03); Cy(22.85, r + 0.1, 0.04, 0.38, 0.45, REDM, 8); Cy(23.1, r + 0.1, 0.04, 0.38, 0.45, BLUEM, 8)
G('tank', at=(4.9, 13.9), dyn=True); Cy(4.9, 13.9, 0.42, 0, 1.15, BLUEM, 20); Cy(4.9, 13.9, 0.44, 1.15, 1.2, DARK, 20); Cy(4.9, 13.9, 0.15, 1.2, 1.28, WHITE, 12)
G('purifier', at=(5.8, 13.8), dyn=True); Cy(5.8, 13.8, 0.2, 0, 0.75, WHITE, 14); Cy(5.8, 13.8, 0.21, 0.25, 0.5, mat('pur', (80, 170, 190), 0.3), 14); Cy(5.8, 13.8, 0.08, 0.75, 0.9, DARK, 8)
G('raincollector', at=(7.2, 14.0), dyn=True); Cy(7.2, 14.0, 0.4, 0, 0.8, mat('barrel', (70, 110, 96)), 18); Cy(7.2, 14.0, 0.36, 0.78, 0.81, mat('water', (150, 200, 220), 0.1), 18)
G('solar', at=(9.2, 15.0), dyn=True)
B(8.4, 14.3, 1.6, 1.2, 0.5, 0.56, mat('solarp', (40, 60, 120), 0.15), 0.01)
for k in range(1, 4): B(8.4 + k * 0.4 - 0.01, 14.3, 0.02, 1.2, 0.56, 0.565, STEEL, 0)
B(8.4, 14.89, 1.6, 0.02, 0.56, 0.565, STEEL, 0)
for c_, r_ in ((8.45, 14.35), (9.9, 14.35), (8.45, 15.4), (9.9, 15.4)): B(c_, r_, 0.06, 0.06, 0, 0.5, STEEL, 0)
G('radio', at=(22.3, 6.6), dyn=True); B(21.95, 6.3, 0.7, 0.4, 0.76, 1.12, OLIVE, 0.02); B(22.0, 6.7, 0.25, 0.01, 0.82, 1.05, DARK, 0); Cy(22.45, 6.72, 0.07, 0.9, 0.9 + 0.001, BLACK, 10); Cy(22.55, 6.4, 0.012, 1.12, 1.9, STEEL, 6)
B(21.9, 6.2, 0.9, 0.6, 0, 0.76, WOODD, 0.01)
G('drone', at=(22.9, 6.9), dyn=True); B(22.8, 7.3, 0.5, 0.5, 0, 0.3, CARD, 0.02); B(22.9, 7.4, 0.3, 0.3, 0.34, 0.42, WHITE, 0.03)
for dc, dr in ((-0.12, -0.12), (0.3, -0.12), (-0.12, 0.3), (0.3, 0.3)): Cy(22.96 + dc, 7.46 + dr, 0.13, 0.43, 0.44, DARK, 10)
G('walkie', at=(18.9, 6.7), dyn=True); B(18.7, 6.55, 0.14, 0.1, 0.76, 1.02, DARK, 0.01); Cy(18.74, 6.6, 0.012, 1.02, 1.22, BLACK, 6); B(18.9, 6.55, 0.14, 0.1, 0.76, 1.02, DARK, 0.01); Cy(18.94, 6.6, 0.012, 1.02, 1.22, BLACK, 6)
G('stove', at=(8.2, 0.6), dyn=True); B(7.7, 0.35, 0.9, 0.55, 0.92, 1.02, mat('cstove', (200, 80, 50), 0.4), 0.02); Cy(8.05, 0.62, 0.18, 1.02, 1.05, DARK, 12); Cy(8.05, 0.62, 0.22, 1.05, 1.2, STEEL, 14)
G('lantern', at=(13.6, 9.3), dyn=True); Cy(12.3, 9.3, 0.1, 0.4, 0.45, OLIVE, 10); Cy(12.3, 9.3, 0.08, 0.45, 0.68, mat('lamp', (255, 220, 140), emit=3), 10); Cy(12.3, 9.3, 0.1, 0.68, 0.73, OLIVE, 10)
G('weapons', at=(23.4, 11.6), dyn=True)
B(23.5, 10.9, 0.4, 1.8, 0, 0.12, WOODD, 0.01); B(23.82, 10.9, 0.08, 1.8, 0, 1.7, WOODD, 0.01); B(23.6, 10.9, 0.25, 1.8, 0.9, 0.96, WOODD, 0.01)
for k, m_ in enumerate((WOODM, STEEL, WOODL, DARK, WOODM)):
    o = Cy(23.66, 11.1 + k * 0.35, 0.035, 0.12, 1.45 + (k % 2) * 0.2, m_, 8); o.rotation_euler = (0, math.radians(-7), 0)
    if k in (1, 3): B(23.56, 11.04 + k * 0.35, 0.16, 0.12, 1.4, 1.7, STEEL, 0.01)
G('armor', at=(23.3, 7.9), dyn=True); Cy(23.3, 7.9, 0.04, 0, 1.2, DARK, 8); Cy(23.3, 7.9, 0.2, 0, 0.04, DARK, 10); B(23.05, 7.75, 0.5, 0.3, 0.75, 1.3, mat('vest', (56, 66, 60)), 0.08); Sph(23.3, 7.9, 1.45, 0.14, WOODL)
G('sleepbag', at=(15, 4.5), dyn=True, move=True); B(14.6, 4.1, 0.75, 1.7, 0, 0.16, mat('sb', (220, 120, 50), 1.0), 0.08); B(14.65, 4.15, 0.65, 0.4, 0.14, 0.24, mat('sb2', (240, 200, 150), 1.0), 0.08)
G('crate', at=(12, 8), dyn=True, move=True); B(11.78, 7.78, 0.44, 0.44, 0, 0.4, CARD, 0.015); B(11.78, 7.97, 0.44, 0.06, 0.398, 0.404, CARDT, 0)
G('crate2', at=(12, 8), dyn=True, move=True); B(11.56, 7.56, 0.88, 0.88, 0, 0.8, WOODL, 0.02)
for k in range(3): B(11.55, 7.56 + 0.02 + k * 0.3, 0.9, 0.2, 0.08 + 0, 0.8, WOODM, 0.0).scale = (1, 1, 1)
G('nailtrap', at=(2, 7.5), dyn=True, move=True); B(1.6, 7.1, 0.8, 0.8, 0, 0.05, WOODM, 0.0)
for a in range(4):
    for b_ in range(4):
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.035, depth=0.22, location=W(1.72 + a * 0.19, 7.22 + b_ * 0.19, 0.16)); o = bpy.context.active_object; o.data.materials.append(STEEL); reg(o)
G('sandbag', at=(2.9, 7.5), dyn=True)
for k, (r, z) in enumerate(((6.5, 0), (7.15, 0), (7.8, 0), (6.8, 0.28), (7.5, 0.28))): B(2.7, r, 0.5, 0.68, z, z + 0.3, SAND, 0.1)
G('wire', at=(1.5, 10), dyn=True)
for r in (9.3, 10.2):
    for k in range(9):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.3, minor_radius=0.02, location=W(0.5 + k * 0.38, r, 0.32), rotation=(0, math.radians(90), 0)); o = bpy.context.active_object; o.data.materials.append(STEEL); reg(o)
G('cat', at=(13.5, 10.2), dyn=True); Sph(13.5, 10.2, 0.16, 0.2, mat('cat', (226, 150, 70), 1.0), (1.5, 0.9, 0.8)); Sph(13.82, 10.2, 0.3, 0.14, mat('cat', (226, 150, 70), 1.0))
for dr in (-0.07, 0.07):
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.05, depth=0.1, location=W(13.84, 10.2 + dr, 0.46)); o = bpy.context.active_object; o.data.materials.append(mat('cat', (226, 150, 70), 1.0)); reg(o)
o = Cy(13.2, 10.2, 0.035, 0.1, 0.5, mat('cat', (226, 150, 70), 1.0), 8); o.rotation_euler = (0, math.radians(-25), 0)
G('dog', at=(5.6, 8.0), dyn=True); DG = mat('dog', (214, 170, 100), 1.0)
Sph(5.6, 8.0, 0.36, 0.26, DG, (1.7, 0.9, 0.9)); Sph(5.1, 8.0, 0.56, 0.2, DG); Sph(4.93, 8.0, 0.5, 0.1, DG, (1.4, 0.9, 0.8)); Sph(4.85, 8.0, 0.53, 0.04, BLACK)
for dc, dr in ((-0.3, -0.12), (-0.3, 0.12), (0.3, -0.12), (0.3, 0.12)): Cy(5.6 + dc, 8.0 + dr, 0.05, 0, 0.3, DG, 8)
for dr in (-0.14, 0.14): Sph(5.15, 8.0 + dr, 0.62, 0.08, mat('dog2', (180, 130, 70), 1.0), (0.8, 0.6, 1.4))
o = Cy(6.05, 8.0, 0.04, 0.3, 0.7, DG, 8); o.rotation_euler = (0, math.radians(35), 0)

# 以前只是图标牌子的小东西
G('camera', at=(3.9, 6.2), dyn=True); B(3.55, 6.2, 0.36, 0.14, 2.28, 2.42, WHITE, 0.02); B(3.5, 6.23, 0.06, 0.08, 2.31, 2.39, BLACK, 0); B(3.8, 6.24, 0.06, 0.06, 2.2, 2.28, DARK, 0)
G('fireext', at=(4.5, 8.8), dyn=True); Cy(4.5, 8.8, 0.1, 0, 0.5, REDM, 12); Cy(4.5, 8.8, 0.04, 0.5, 0.62, DARK, 8); B(4.42, 8.78, 0.16, 0.03, 0.58, 0.62, DARK, 0)
G('gasmask', at=(22.7, 8.2), dyn=True); B(22.45, 7.95, 0.5, 0.5, 0, 0.45, WOODD, 0.02); Sph(22.7, 8.2, 0.6, 0.16, mat('gm', (50, 56, 50), 0.6), (1, 1, 1.1)); o = Cy(22.56, 8.3, 0.07, 0.5, 0.6, DARK, 10); o.rotation_euler = (math.radians(70), 0, math.radians(40)); o.location = W(22.56, 8.32, 0.55)
for dr in (-0.06, 0.06): Sph(22.56, 8.2 + dr, 0.65, 0.045, mat('lens', (150, 190, 200), 0.1))
G('spikes', at=(2.2, 5.6), dyn=True)
o = B(1.2, 5.55, 2.0, 0.1, 0.45, 0.55, WOODD, 0.01)
for k in range(4):
    for ang in (40, -40):
        o = B(1.3 + k * 0.6, 5.1, 0.08, 1.0, 0.44, 0.52, WOODM, 0.01); o.rotation_euler = (math.radians(ang), 0, 0)
G('firetrap', at=(1.0, 7.4), dyn=True); Cy(1.0, 7.4, 0.3, 0, 0.5, RUST, 14); Cy(1.0, 7.4, 0.26, 0.48, 0.51, BLACK, 14)
bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.16, depth=0.4, location=W(1.0, 7.4, 0.7)); o = bpy.context.active_object; o.data.materials.append(mat('flame', (255, 200, 110), emit=6)); reg(o)
G('searchlight', at=(5.1, 6.5), dyn=True)
for ang in (0, 120, 240):
    o = Cy(5.1, 6.5, 0.025, 0, 1.3, DARK, 6); o.rotation_euler = (math.radians(12) * math.cos(math.radians(ang)), math.radians(12) * math.sin(math.radians(ang)), 0)
B(4.95, 6.35, 0.3, 0.3, 1.3, 1.6, DARK, 0.03); B(4.93, 6.4, 0.02, 0.2, 1.35, 1.55, mat('beam', (255, 244, 200), emit=5), 0)
G('turret', at=(5.3, 8.6), dyn=True); B(5.1, 8.4, 0.4, 0.4, 0, 0.9, WOODD, 0.02); B(4.7, 8.56, 0.9, 0.08, 0.9, 0.98, WOODM, 0.01); B(4.8, 8.2, 0.06, 0.8, 0.94, 0.99, STEEL, 0.01); B(5.25, 8.5, 0.2, 0.2, 0.98, 1.15, DARK, 0.02)
G('coop', at=(21.2, 15.3), dyn=True); B(20.6, 15.0, 1.3, 0.75, 0, 0.08, WOODM, 0.01); B(20.6, 15.0, 1.3, 0.75, 0.62, 0.68, WOODM, 0.01)
for c_ in (20.6, 21.0, 21.43, 21.84):
    for r_ in (15.0, 15.69): B(c_, r_, 0.05, 0.05, 0.08, 0.62, WOODD, 0)
for c_, r_ in ((20.95, 15.35), (21.5, 15.4)): Sph(c_, r_, 0.25, 0.16, WHITE, (1.2, 0.9, 1)); Sph(c_ - 0.16, r_, 0.4, 0.08, WHITE); Sph(c_ - 0.17, r_, 0.49, 0.03, REDM)
G('bags', at=(5.3, 6.7), dyn=True)
for c_, r_, m_, h_ in ((5.0, 6.5, REDM, 0.45), (5.4, 6.6, WHITE, 0.38), (5.15, 6.95, YEL, 0.42), (5.6, 7.0, BLUEM, 0.36)): B(c_, r_, 0.32, 0.22, 0, h_, m_, 0.04); B(c_ + 0.1, r_ + 0.1, 0.12, 0.02, h_, h_ + 0.12, DARK, 0)
G('grime', at=(2, 8), dyn=True)                      # 末日后楼道里的痕迹
BL = mat('bloodf', (70, 18, 18), 0.4); PAPER = mat('paper', (200, 196, 180), 1.0)
for c_, r_, w_, h_ in ((2.6, 7.0, 1.1, 0.7), (1.4, 8.2, 0.8, 1.3), (3.2, 8.3, 0.5, 0.4), (0.8, 4.0, 0.9, 0.5), (2.2, 10.6, 1.2, 0.5)): B(c_, r_, w_, h_, 0.0, 0.006, BL, 0.2 * min(w_, h_))
for k in range(9):
    o = B(0.4 + (k * 1.37) % 3.2, 1.2 + (k * 2.31) % 10, 0.3, 0.4, 0.004, 0.012, PAPER, 0); o.rotation_euler = (0, 0, k * 0.9)
B(3.9, 6.9, 0.02, 0.5, 0.9, 1.4, BL, 0.1)
G('mattress', at=(16.6, 11.6), dyn=True)
B(15.7, 10.7, 1.8, 2.0, 0, 0.18, mat('mat1', (196, 186, 160), 1.0), 0.08); B(15.75, 11.4, 1.7, 1.25, 0.15, 0.26, mat('mat2', (96, 110, 96), 1.0), 0.08); B(15.9, 10.8, 0.6, 0.4, 0.18, 0.3, WHITE, 0.1)
G('buckets', at=(8.6, 4.4), dyn=True)
for c_, r_, m_ in ((8.3, 4.2, REDM), (8.9, 4.5, BLUEM), (8.4, 4.9, mat('bk', (90, 150, 200), 0.3))): Cy(c_, r_, 0.2, 0, 0.42, m_, 14); Cy(c_, r_, 0.17, 0.4, 0.425, mat('water', (150, 200, 220), 0.1), 14)
G('trashbags', at=(7.0, 8.3), dyn=True)
for c_, r_, z_ in ((6.7, 8.2, 0.2), (7.2, 8.45, 0.18), (6.95, 8.3, 0.45)): Sph(c_, r_, z_, 0.24, mat('tb', (40, 42, 48), 0.4), (1, 1, 0.85))
G('candles', at=(11.6, 9.3), dyn=True)
FL = mat('flame', (255, 200, 110), emit=6)
for c_, r_, z_ in ((11.4, 9.45, 0.4), (16.3, 7.2, 0.78), (6.9, 0.6, 0.92)): Cy(c_, r_, 0.035, z_, z_ + 0.14, WHITE, 8); Sph(c_, r_, z_ + 0.18, 0.03, FL, (1, 1, 1.6))
TAPE = mat('tape', (196, 176, 120), 0.6)
for i, (side, p, w) in enumerate(WINS):
    G(f'win{i}_tape', at=GROUPS[f'win{i}']['at'], dyn=True)
    for sg in (1, -1):
        ang = math.atan2(1.0, w) * sg
        if side == 'n': o = B(p - 0.05, 0.07, math.hypot(w, 1.0) * 0.98, 0.012, 1.52, 1.58, TAPE, 0); o.rotation_euler = (0, -ang, 0)
        else: o = B(24 - 0.082, p - 0.05, 0.012, math.hypot(w, 1.0) * 0.98, 1.52, 1.58, TAPE, 0); o.rotation_euler = (-ang, 0, 0)
        o.location = W(p + w / 2, 0.076, 1.55) if side == 'n' else W(24 - 0.076, p + w / 2, 1.55)

# ======================= 灯光：白天（末日前）/ 夜里（末日后）=======================
def setup_light():
    L = {}
    sun = bpy.data.lights.new('sun', 'SUN'); sun.angle = math.radians(8); L['sun'] = bpy.data.objects.new('sun', sun); sc.collection.objects.link(L['sun'])
    L['pts'] = []
    warm = (1.0, 0.72, 0.42)
    for (c_, r_, z_, col, wat) in ((12.0, 9.3, 1.5, warm, 520), (7.2, 2.8, 1.9, warm, 170), (17.6, 1.4, 1.5, warm, 130), (20.3, 7.8, 1.6, (0.55, 1.0, 0.8), 70), (2.0, 5.0, 2.2, (1.0, 0.25, 0.2), 150), (6.0, 7.6, 2.0, warm, 80), (16, 14.6, 2.4, (0.5, 0.62, 1.0), 120)):
        p = bpy.data.lights.new('pt', 'POINT'); p.color = col; p.energy = wat; p.shadow_soft_size = 0.25
        o = bpy.data.objects.new('pt', p); sc.collection.objects.link(o); o.location = W(c_, r_, z_); L['pts'].append(o)
    return L
LIGHTS = setup_light()
def emis(name, rgb, strength):
    m = bpy.data.materials.get(name)
    if not m: return
    b = m.node_tree.nodes.get('Principled BSDF'); col = tuple((x / 255) ** 2.2 for x in rgb) + (1,)
    b.inputs['Base Color'].default_value = col; b.inputs['Emission Color'].default_value = col; b.inputs['Emission Strength'].default_value = strength
def set_mode(mode):
    day = mode == 'day'
    bg = sc.world.node_tree.nodes.get('Background')
    bg.inputs[0].default_value = (0.9, 0.93, 1, 1) if day else (0.10, 0.14, 0.30, 1); bg.inputs[1].default_value = 0.6 if day else 0.55
    sun = LIGHTS['sun']; sun.data.energy = 2.2 if day else 0.5; sun.data.color = (1, 0.95, 0.86) if day else (0.5, 0.62, 1.0)
    sun.rotation_euler = (math.radians(32), math.radians(6), math.radians(-118)) if day else (math.radians(40), 0, math.radians(150))
    for o in LIGHTS['pts']: o.hide_render = day
    emis('glass', (150, 205, 235) if day else (26, 38, 72), 0.6 if day else 0.25)
    emis('shade', (250, 230, 170), 0.4 if day else 5); emis('mon', (90, 150, 130), 0.9 if day else 1.6)

# ======================= 取景：把整套房子刚好框住 =======================
bpy.context.view_layer.update()
def ndc(v): p = world_to_camera_view(sc, cam, v); return p.x, p.y
pts = [ndc(W(c, r, -0.5)) for c in (-0.2, 24.2) for r in (-0.2, 16.2)] + [ndc(W(-0.2, -0.2, 2.6)), ndc(W(24.2, -0.2, 2.6)), ndc(W(24.2, 13, 2.6)), ndc(W(0, 16, 1.2))]
x0, x1 = min(p[0] for p in pts), max(p[0] for p in pts); y0, y1 = min(p[1] for p in pts), max(p[1] for p in pts)
s0 = cam.data.ortho_scale; asp = sc.render.resolution_y / sc.render.resolution_x
ns = s0 * max(x1 - x0, y1 - y0) * 1.02
R3 = cam.matrix_world.to_3x3()
cam.location += R3 @ Vector((((x0 + x1) / 2 - 0.5) * s0, ((y0 + y1) / 2 - 0.5) * s0 * asp, 0))
cam.data.ortho_scale = ns; bpy.context.view_layer.update()
basis = C.basis(sc)

# ======================= 渲染 =======================
def hull(points):
    P = sorted(set((round(x, 4), round(y, 4)) for x, y in points))
    if len(P) < 3: return P
    def half(seq):
        h = []
        for p in seq:
            while len(h) >= 2 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0: h.pop()
            h.append(p)
        return h
    lo, up = half(P), half(P[::-1]); return lo[:-1] + up[:-1]

allobjs = [o for g in GROUPS.values() for o in g['objs']]
def show(ids, shadow_ids=()):
    for gid, g in GROUPS.items():
        for o in g['objs']:
            o.hide_render = not (gid in ids or gid in shadow_ids)
            o.visible_camera = gid in ids
meta = {'res': [2400, 1440], 'basis': basis, 'ppu': 2400 / ns, 'sprites': {}}
static = [g for g, v in GROUPS.items() if g != 'bg' and not v['dyn']]
for mode in ('day', 'night'):
    set_mode(mode)
    D_ = os.path.join(OUT, mode); os.makedirs(D_, exist_ok=True); meta['sprites'][mode] = {}
    if not ONLY or 'bg' in ONLY:
        show(['bg'], static); C.render(sc, os.path.join(D_, 'bg.png'))
    for gid, g in GROUPS.items():
        if gid == 'bg' or (ONLY and gid not in ONLY): continue
        show([gid])
        p = os.path.join(D_, gid + '.png'); C.render(sc, p)
        rect = C.crop(p)
        if not rect: print('EMPTY', gid); continue
        pts = []
        for o in g['objs']:
            for cnr in o.bound_box:
                x, y = ndc(o.matrix_world @ Vector(cnr)); pts.append((x, 1 - y))
        cs = [o.matrix_world.translation for o in g['objs']]
        at = g['at'] or (sum(v.x for v in cs) / len(cs), -sum(v.y for v in cs) / len(cs))
        ax, ay = ndc(W(at[0], at[1], 0))
        meta['sprites'][mode][gid] = {'rect': [float(x) for x in rect], 'at': [round(at[0], 2), round(at[1], 2)], 'anchor': [round(ax, 5), round(1 - ay, 5)],
                                      'hull': [[round((x - rect[0]) / rect[2] * 100, 1), round((y - rect[1]) / rect[3] * 100, 1)] for x, y in hull(pts)], 'move': g['move']}
mp = os.path.join(OUT, '..', 'apartment.json')
if ONLY and os.path.exists(mp):
    old = json.load(open(mp))
    for md in meta['sprites']: old['sprites'][md].update(meta['sprites'][md])
    meta['sprites'] = old['sprites']
json.dump(meta, open(mp, 'w'), ensure_ascii=False)
print('META', meta['ppu'], len(meta['sprites']['night']))

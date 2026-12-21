"""搭一个据点场景用的公共工具：材质、分组、矮墙、取景、白天/夜里两套渲染。bunker.py 在用（公寓是更早写的，自带一份）。"""
import bpy, sys, os, math, json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import common as C
from common import mat, box, cyl, W

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
ONLY = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
sc = C.reset(); sc.render.resolution_x, sc.render.resolution_y = 2400, 1440
cam = C.camera(sc, 29, sun=False)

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

GROUPS = {}; cur = ['bg']
OFF = [0, 0, 0]          # 接下来建的东西整体挪多少（列, 行, 高）：把一组家具搬到另一层用
def G(gid, at=None, dyn=False, move=False):
    if at: at = (at[0] + OFF[0], at[1] + OFF[1])
    cur[0] = gid; GROUPS.setdefault(gid, {'objs': [], 'dyn': dyn, 'at': at, 'move': move})
def reg(o):
    GROUPS.setdefault(cur[0], {'objs': [], 'dyn': False, 'at': None, 'move': False})['objs'].append(o); return o
def Wo(c, r, z): return W(c + OFF[0], r + OFF[1], z + OFF[2])
def B(c, r, w, h, z0, z1, m, bevel=0.03): return reg(box(cur[0], c + OFF[0], r + OFF[1], w, h, z0 + OFF[2], z1 + OFF[2], m, bevel=bevel))
def Cy(c, r, rad, z0, z1, m, v=20): return reg(cyl(cur[0], c + OFF[0], r + OFF[1], rad, z0 + OFF[2], z1 + OFF[2], m, verts=v))
def Sph(c, r, z, rad, m, sc_=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=rad, location=Wo(c, r, z), segments=16, ring_count=10)
    o = bpy.context.active_object; o.scale = sc_; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return reg(o)
def Cone(c, r, z, rad, h, m, v=8):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=rad, depth=h, location=Wo(c, r, z)); o = bpy.context.active_object; o.data.materials.append(m); return reg(o)

WALLS = {'low': 0.5, 't': 0.16, 'm': None, 'cap': None, 'z': 0}
def lw(c, r, w, h):
    z = WALLS['z']; B(c, r, w, h, z, z + WALLS['low'], WALLS['m'], 0); B(c - 0.01, r - 0.01, w + 0.02, h + 0.02, z + WALLS['low'], z + WALLS['low'] + 0.04, WALLS['cap'], 0)
def hwall(r, c0, c1, gaps=()):
    x = c0; T_ = WALLS['t']
    for g0, g1 in sorted(gaps) + [(c1, c1)]:
        if g0 > x: lw(x, r - T_ / 2, g0 - x, T_)
        x = max(x, g1)
def vwall(c, r0, r1, gaps=()):
    y = r0; T_ = WALLS['t']
    for g0, g1 in sorted(gaps) + [(r1, r1)]:
        if g0 > y: lw(c - T_ / 2, y, T_, g0 - y)
        y = max(y, g1)

def ndc(v): p = world_to_camera_view(sc, cam, v); return p.x, p.y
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
def emis(name, rgb, strength):
    m = bpy.data.materials.get(name)
    if not m: return
    b = m.node_tree.nodes.get('Principled BSDF'); col = tuple((x / 255) ** 2.2 for x in rgb) + (1,)
    b.inputs['Base Color'].default_value = col; b.inputs['Emission Color'].default_value = col; b.inputs['Emission Strength'].default_value = strength

def finish(name, fit, modes):
    """fit: 要框进画面的点 [(c, r, z)…]；modes: {'day': {world:(rgb,强度), sun:(强度,rgb,角度), pts:[(c,r,z,rgb,瓦)], emis:[(材质名,rgb,强度)]}, 'night': …}"""
    OUT = os.path.join(ROOT, 'assets', 'iso', name); os.makedirs(OUT, exist_ok=True)
    bpy.context.view_layer.update()
    pts = [ndc(W(*p)) for p in fit]
    x0, x1 = min(p[0] for p in pts), max(p[0] for p in pts); y0, y1 = min(p[1] for p in pts), max(p[1] for p in pts)
    s0 = cam.data.ortho_scale; asp = sc.render.resolution_y / sc.render.resolution_x
    ns = s0 * max(x1 - x0, y1 - y0) * 1.02
    cam.location += cam.matrix_world.to_3x3() @ Vector((((x0 + x1) / 2 - 0.5) * s0, ((y0 + y1) / 2 - 0.5) * s0 * asp, 0))
    cam.data.ortho_scale = ns; bpy.context.view_layer.update()
    basis = C.basis(sc)
    sun = bpy.data.lights.new('sun', 'SUN'); sun.angle = math.radians(8); so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so)
    lamps = {}
    for md, cfg in modes.items():
        lamps[md] = []
        for (c_, r_, z_, col, wat) in cfg.get('pts', []):
            p = bpy.data.lights.new('pt', 'POINT'); p.color = col; p.energy = wat; p.shadow_soft_size = 0.25; p.use_shadow = wat >= 300
            o = bpy.data.objects.new('pt', p); sc.collection.objects.link(o); o.location = W(c_, r_, z_); lamps[md].append(o)
    def show(ids, shadow_ids=()):
        for gid, g in GROUPS.items():
            for o in g['objs']:
                o.hide_render = not (gid in ids or gid in shadow_ids); o.visible_camera = gid in ids
    meta = {'res': [2400, 1440], 'basis': basis, 'ppu': 2400 / ns, 'sprites': {}}
    static = [g for g, v in GROUPS.items() if g != 'bg' and not v['dyn']]
    for mode, cfg in modes.items():
        bg = sc.world.node_tree.nodes.get('Background'); bg.inputs[0].default_value = tuple(cfg['world'][0]) + (1,); bg.inputs[1].default_value = cfg['world'][1]
        sun.energy, sun.color = cfg['sun'][0], cfg['sun'][1]; so.rotation_euler = tuple(math.radians(a) for a in cfg['sun'][2])
        for md, ls in lamps.items():
            for o in ls: o.hide_render = md != mode
        for e in cfg.get('emis', []): emis(*e)
        D_ = os.path.join(OUT, mode); os.makedirs(D_, exist_ok=True); meta['sprites'][mode] = {}
        if not ONLY or 'bg' in ONLY:
            show(['bg'], static); C.render(sc, os.path.join(D_, 'bg.png'))
        for gid, g in GROUPS.items():
            if gid == 'bg' or (ONLY and gid not in ONLY): continue
            show([gid]); p = os.path.join(D_, gid + '.png'); C.render(sc, p)
            rect = C.crop(p)
            if not rect: print('EMPTY', gid); continue
            pp = []
            for o in g['objs']:
                for cnr in o.bound_box:
                    x, y = ndc(o.matrix_world @ Vector(cnr)); pp.append((x, 1 - y))
            cs = [o.matrix_world.translation for o in g['objs']]
            at = g['at'] or (sum(v.x for v in cs) / len(cs), -sum(v.y for v in cs) / len(cs))
            ax, ay = ndc(W(at[0], at[1], 0))
            meta['sprites'][mode][gid] = {'rect': [float(x) for x in rect], 'at': [round(at[0], 2), round(at[1], 2)], 'anchor': [round(ax, 5), round(1 - ay, 5)],
                                          'hull': [[round((x - rect[0]) / rect[2] * 100, 1), round((y - rect[1]) / rect[3] * 100, 1)] for x, y in hull(pp)], 'move': g['move']}
    mp = os.path.join(OUT, '..', name + '.json')
    if ONLY and os.path.exists(mp):
        old = json.load(open(mp))
        for md in meta['sprites']: old['sprites'][md].update(meta['sprites'][md])
        meta['sprites'] = old['sprites']
    json.dump(meta, open(mp, 'w'), ensure_ascii=False)
    print('META', name, meta['ppu'], {k: len(v) for k, v in meta['sprites'].items()})

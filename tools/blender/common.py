"""庇护所 2.5D 素材：公用的相机、灯光、材质、渲染裁切。
格子坐标 (c, r, 高) → Blender 世界坐标 (c, -r, z)。镜头在西南上方，往东北看（2:1 斜视角）。
"""
import bpy, math, json, os
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

COLS, ROWS = 24, 16
RES = (2400, 1500)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x, sc.render.resolution_y = RES
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    try: sc.eevee.taa_render_samples = 32
    except Exception: pass
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 0.6
    return sc

def W(c, r, z=0.0):
    return Vector((c, -r, z))

def camera(sc, scale=30.5, sun=True):
    cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = scale
    ob = bpy.data.objects.new('cam', cam); sc.collection.objects.link(ob); sc.camera = ob
    ctr = W(COLS / 2, ROWS / 2, 0.9)
    d = 40
    # 西南上方：x 更小、y 更小（r 更大）、抬高 30°
    ob.location = ctr + Vector((-d, -d, d * math.sqrt(2) * math.tan(math.radians(30))))
    ob.rotation_euler = (math.radians(60), 0, math.radians(-45))
    cam.clip_start = 0.1; cam.clip_end = 300
    if not sun: return ob
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 2.3; sun.angle = math.radians(8)
    so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so)
    so.rotation_euler = (math.radians(32), math.radians(6), math.radians(-118))
    return ob

_mats = {}
def mat(name, rgb, rough=0.85, alpha=1.0, emit=0.0):
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    col = tuple(((x / 255) ** 2.2) for x in rgb) + (1,)
    b.inputs['Base Color'].default_value = col
    b.inputs['Roughness'].default_value = rough
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
    if emit:
        b.inputs['Emission Color'].default_value = col; b.inputs['Emission Strength'].default_value = emit
    _mats[name] = m
    return m

def box(name, c, r, w, h, z0, z1, m, col=None, bevel=0.03):
    """格子里的一个长方体：左上角 (c, r)，占 w×h 格，高度 z0→z1。"""
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.active_object; o.name = name
    o.scale = (w, h, z1 - z0); o.location = W(c + w / 2, r + h / 2, (z0 + z1) / 2)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        bv = o.modifiers.new('bv', 'BEVEL'); bv.width = bevel; bv.segments = 2
    o.data.materials.append(m)
    if col is not None: move(o, col)
    return o

def cyl(name, c, r, rad, z0, z1, m, col=None, verts=20):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=rad, depth=z1 - z0)
    o = bpy.context.active_object; o.name = name; o.location = W(c, r, (z0 + z1) / 2)
    o.data.materials.append(m); bpy.ops.object.shade_smooth()
    if col is not None: move(o, col)
    return o

def move(o, col):
    for c in list(o.users_collection): c.objects.unlink(o)
    col.objects.link(o)

def new_col(name, parent=None):
    c = bpy.data.collections.new(name); (parent or bpy.context.scene.collection).children.link(c); return c

def basis(sc):
    """把格子坐标换成画面百分比要用的系数（左上角为原点，y 向下）。"""
    cam = sc.camera
    def px(v):
        p = world_to_camera_view(sc, cam, v); return (p.x, 1 - p.y)
    o = px(W(0, 0, 0)); c1 = px(W(1, 0, 0)); r1 = px(W(0, 1, 0)); z1 = px(W(0, 0, 1))
    return {'o': o, 'c': (c1[0] - o[0], c1[1] - o[1]), 'r': (r1[0] - o[0], r1[1] - o[1]), 'z': (z1[0] - o[0], z1[1] - o[1])}

def render(sc, path):
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)

def crop(path, pad=4):
    """把透明边裁掉，返回 [x, y, w, h]（占整张画面的比例）。"""
    img = bpy.data.images.load(path); W_, H_ = img.size
    import numpy as np
    a = np.array(img.pixels[:], dtype=np.float32).reshape(H_, W_, 4)[::-1]   # 翻成从上往下
    ys, xs = np.where(a[:, :, 3] > 0.02)
    if len(xs) == 0:
        bpy.data.images.remove(img); return None
    x0, x1 = max(0, xs.min() - pad), min(W_, xs.max() + 1 + pad); y0, y1 = max(0, ys.min() - pad), min(H_, ys.max() + 1 + pad)
    sub = a[y0:y1, x0:x1][::-1]
    out = bpy.data.images.new('crop', x1 - x0, y1 - y0, alpha=True)
    out.pixels = sub.ravel().tolist(); out.filepath_raw = path; out.file_format = 'PNG'; out.save()
    bpy.data.images.remove(out); bpy.data.images.remove(img)
    return [round(x0 / W_, 5), round(y0 / H_, 5), round((x1 - x0) / W_, 5), round((y1 - y0) / H_, 5)]

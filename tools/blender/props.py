"""各个据点都会出现的东西（发电机、水桶、武器架、陷阱、猫狗……）：每样一个函数，原点 (0, 0, 0) 建模，P() 负责搬到指定位置并分好组。
用法：import props as PR; PR.P('generator', 20, 4)            # 放在 (20, 4) 的地上，组名就是函数名
      PR.P('radio', 5, 3, 0.76)                               # 放在桌面高度
      PR.std({'generator': (20, 4), 'radio': (5, 3, 0.76), …})  # 一次摆一批
朝向固定：带「正面」的东西（武器架、摄像头）正面朝 +r（画面右下）。
"""
import bpy, math
import room_kit as K
from room_kit import G, B, Cy, Sph, Cone, reg
from common import mat
R = math.radians
M = lambda n, rgb, *a, **k: mat('p_' + n, rgb, *a, **k)
STEEL = M('steel', (140, 148, 156), 0.35); DARK = M('dark', (44, 44, 50), 0.5); BLACK = M('black', (22, 22, 26), 0.3); WHITE = M('white', (222, 222, 212), 0.5)
REDM = M('red', (178, 60, 52)); BLUEM = M('blue', (70, 100, 150)); GREENM = M('green', (80, 132, 80)); YEL = M('yel', (206, 166, 62)); OLIVE = M('olive', (92, 104, 70))
WOODM = M('woodm', (128, 88, 58)); WOODD = M('woodd', (88, 60, 42)); WOODL = M('woodl', (176, 142, 100)); RUST = M('rust', (140, 86, 60)); SAND = M('sand', (180, 160, 118), 1.0)
CARD = M('card', (186, 148, 100), 0.9); CARDT = M('cardt', (158, 122, 80), 0.9); WATER = M('water', (150, 200, 220), 0.1)

def generator():
    B(-0.95, -0.6, 1.9, 1.2, 0.14, 0.95, YEL, 0.06); B(-1.0, -0.65, 2.0, 1.3, 0, 0.14, DARK, 0.02); B(-0.75, 0.6, 0.6, 0.03, 0.35, 0.7, DARK, 0.01); Cy(0.55, 0, 0.13, 0.95, 1.15, DARK, 10)
def diesel():
    for c, r in ((-0.3, -0.3), (0.2, -0.1), (-0.2, 0.3)): B(c, r, 0.36, 0.26, 0, 0.5, REDM, 0.05); B(c + 0.05, r + 0.05, 0.12, 0.1, 0.5, 0.58, DARK, 0.01)
def battery():
    for c in (-0.55, 0.05): B(c, -0.18, 0.5, 0.36, 0, 0.38, DARK, 0.03); Cy(c + 0.1, -0.08, 0.04, 0.38, 0.45, REDM, 8); Cy(c + 0.35, -0.08, 0.04, 0.38, 0.45, BLUEM, 8)
def tank(): Cy(0, 0, 0.38, 0, 1.0, BLUEM, 20); Cy(0, 0, 0.4, 1.0, 1.05, DARK, 20)
def purifier(): Cy(0, 0, 0.2, 0, 0.75, WHITE, 14); Cy(0, 0, 0.21, 0.25, 0.5, M('pur', (80, 170, 190), 0.3), 14); Cy(0, 0, 0.08, 0.75, 0.9, DARK, 8)
def raincollector(): Cy(0, 0, 0.4, 0, 0.8, M('barrel', (70, 110, 96)), 18); Cy(0, 0, 0.36, 0.78, 0.81, WATER, 18)
def solar():
    B(-0.8, -0.6, 1.6, 1.2, 0.5, 0.56, M('solarp', (40, 60, 120), 0.15), 0.01)
    for k in range(1, 4): B(-0.8 + k * 0.4 - 0.01, -0.6, 0.02, 1.2, 0.56, 0.565, STEEL, 0)
    for c, r in ((-0.75, -0.55), (0.7, -0.55), (-0.75, 0.5), (0.7, 0.5)): B(c, r, 0.06, 0.06, 0, 0.5, STEEL, 0)
def radio(): B(-0.3, -0.2, 0.6, 0.4, 0, 0.34, OLIVE, 0.02); B(-0.25, 0.2, 0.22, 0.01, 0.06, 0.27, DARK, 0); Cy(0.2, -0.1, 0.012, 0.34, 1.14, STEEL, 6)
def drone():
    B(-0.15, -0.15, 0.3, 0.3, 0, 0.08, WHITE, 0.03)
    for dc, dr in ((-0.21, -0.21), (0.21, -0.21), (-0.21, 0.21), (0.21, 0.21)): Cy(dc, dr, 0.13, 0.09, 0.1, DARK, 10)
def walkie():
    for c in (-0.16, 0.04): B(c, -0.05, 0.12, 0.1, 0, 0.24, DARK, 0.01); Cy(c + 0.04, 0, 0.012, 0.24, 0.44, BLACK, 6)
def stove(): B(-0.35, -0.25, 0.7, 0.5, 0, 0.1, M('cstove', (200, 80, 50), 0.4), 0.02); Cy(0, 0, 0.2, 0.1, 0.28, STEEL, 14)
def lantern(): Cy(0, 0, 0.1, 0, 0.05, OLIVE, 10); Cy(0, 0, 0.08, 0.05, 0.28, mat('lamp', (255, 220, 140), emit=3), 10); Cy(0, 0, 0.1, 0.28, 0.33, OLIVE, 10)
def weapons():                       # 靠墙的武器架：背板在 -r 一侧
    B(-1.3, -0.2, 2.6, 0.4, 0, 0.12, WOODD, 0.01); B(-1.3, -0.22, 2.6, 0.08, 0, 1.7, WOODD, 0.01); B(-1.3, -0.1, 2.6, 0.25, 0.9, 0.96, WOODD, 0.01)
    for k, m_ in enumerate((WOODM, STEEL, WOODL, DARK, WOODM, STEEL, DARK)):
        o = Cy(-1.05 + k * 0.35, 0.02, 0.035, 0.12, 1.45 + (k % 2) * 0.2, m_, 8); o.rotation_euler = (R(7), 0, 0)
def armor(): Cy(0, 0, 0.04, 0, 1.2, DARK, 8); Cy(0, 0, 0.2, 0, 0.04, DARK, 10); B(-0.25, -0.15, 0.5, 0.3, 0.75, 1.3, M('vest', (56, 66, 60)), 0.08); Sph(0, 0, 1.45, 0.14, WOODL)
def gasmask():
    B(-0.25, -0.25, 0.5, 0.5, 0, 0.45, WOODD, 0.02); Sph(0, 0, 0.6, 0.16, M('gm', (50, 56, 50), 0.6), (1, 1, 1.1))
    for dc in (-0.06, 0.06): Sph(dc, 0.14, 0.65, 0.045, M('lens', (150, 190, 200), 0.1))
def sleepbag(): B(-0.38, -0.85, 0.75, 1.7, 0, 0.16, M('sb', (220, 120, 50), 1.0), 0.08); B(-0.33, -0.8, 0.65, 0.4, 0.14, 0.24, M('sb2', (240, 200, 150), 1.0), 0.08)
def crate(): B(-0.22, -0.22, 0.44, 0.44, 0, 0.4, CARD, 0.015); B(-0.22, -0.03, 0.44, 0.06, 0.398, 0.404, CARDT, 0)
def nailtrap():
    B(-0.4, -0.4, 0.8, 0.8, 0, 0.05, WOODM, 0.0)
    for a in range(4):
        for b_ in range(4): Cone(-0.28 + a * 0.19, -0.28 + b_ * 0.19, 0.16, 0.035, 0.22, STEEL, 6)
def sandbag(n=5):                    # 一排沙袋，沿 c 方向，中心在原点
    w = n * 0.85
    for k in range(n): B(-w / 2 + k * 0.85, -0.22, 0.8, 0.45, 0, 0.3, SAND, 0.1)
    for k in range(n - 2): B(-w / 2 + 0.45 + k * 0.85 + (0.3 if k else 0), -0.22, 0.8, 0.45, 0.28, 0.58, SAND, 0.1)
def wire(n=12, along='c'):           # 一卷蛇腹铁丝网，沿 c（或 r）方向，中心在原点
    for k in range(n):
        d = (k - (n - 1) / 2) * 0.4; c, r = (d, 0) if along == 'c' else (0, d)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.3, minor_radius=0.02, location=K.Wo(c, r, 0.32), rotation=(0, R(90), 0) if along == 'c' else (R(90), 0, 0)); o = bpy.context.active_object; o.data.materials.append(STEEL); reg(o)
def spikes():                        # 拒马：沿 c 方向
    B(-1.2, -0.05, 2.4, 0.1, 0.45, 0.55, WOODD, 0.01)
    for k in range(5):
        for ang in (40, -40):
            o = B(-1.1 + k * 0.55, -0.5, 0.08, 1.0, 0.44, 0.52, WOODM, 0.01); o.rotation_euler = (R(ang), 0, 0)
def firetrap(): Cy(0, 0, 0.3, 0, 0.5, RUST, 14); Cone(0, 0, 0.7, 0.16, 0.4, mat('flame', (255, 200, 110), emit=6))
def searchlight(): Cy(0, 0, 0.04, 0, 1.3, DARK, 6); B(-0.15, -0.15, 0.3, 0.3, 1.3, 1.6, DARK, 0.03); B(-0.1, -0.17, 0.2, 0.02, 1.35, 1.55, mat('beam', (255, 244, 200), emit=5), 0)
def turret(): B(-0.2, -0.2, 0.4, 0.4, 0, 0.9, WOODD, 0.02); B(-0.04, -0.6, 0.08, 0.9, 0.9, 0.98, WOODM, 0.01); B(-0.4, -0.5, 0.8, 0.06, 0.94, 0.99, STEEL, 0.01)
def camera(): B(-0.07, 0, 0.14, 0.36, 0, 0.14, WHITE, 0.02); B(-0.04, 0.34, 0.08, 0.06, 0.03, 0.11, BLACK, 0)      # 挂在 -r 一侧的墙上，z 传安装高度（2 左右）
def fireext(): Cy(0, 0, 0.1, 0, 0.5, REDM, 12); Cy(0, 0, 0.04, 0.5, 0.62, DARK, 8)
def coop():
    B(-0.6, -0.35, 1.2, 0.7, 0, 0.08, WOODM, 0.01); B(-0.6, -0.35, 1.2, 0.7, 0.62, 0.68, WOODM, 0.01)
    for c in (-0.6, -0.2, 0.2, 0.55):
        for r in (-0.35, 0.3): B(c, r, 0.05, 0.05, 0.08, 0.62, WOODD, 0)
    for c, r in ((-0.3, -0.05), (0.25, 0)): Sph(c, r, 0.25, 0.16, WHITE, (1.2, 0.9, 1)); Sph(c - 0.16, r, 0.4, 0.08, WHITE); Sph(c - 0.17, r, 0.49, 0.03, REDM)
def bags():
    for c, r, m_, h in ((-0.3, -0.25, REDM, 0.45), (0.1, -0.15, WHITE, 0.38), (-0.15, 0.2, YEL, 0.42), (0.3, 0.25, BLUEM, 0.36)): B(c, r, 0.32, 0.22, 0, h, m_, 0.04); B(c + 0.1, r + 0.1, 0.12, 0.02, h, h + 0.12, DARK, 0)
def cat():
    CATM = M('cat', (226, 150, 70), 1.0); Sph(0, 0, 0.16, 0.2, CATM, (1.5, 0.9, 0.8)); Sph(0.32, 0, 0.3, 0.14, CATM)
    for dr in (-0.07, 0.07): Cone(0.34, dr, 0.46, 0.05, 0.1, CATM, 4)
def dog():
    DG = M('dog', (214, 170, 100), 1.0); Sph(0, 0, 0.36, 0.26, DG, (0.9, 1.7, 0.9)); Sph(0, -0.5, 0.56, 0.2, DG); Sph(0, -0.67, 0.5, 0.1, DG, (0.9, 1.4, 0.8))
    for dc, dr in ((-0.12, -0.3), (0.12, -0.3), (-0.12, 0.3), (0.12, 0.3)): Cy(dc, dr, 0.05, 0, 0.3, DG, 8)
def buckets():
    for c, r, m_ in ((-0.3, -0.1, REDM), (0.25, 0.05, BLUEM), (-0.05, 0.45, M('bk', (90, 150, 200), 0.3))): Cy(c, r, 0.2, 0, 0.42, m_, 14); Cy(c, r, 0.17, 0.4, 0.425, WATER, 14)
def trashbags():
    for c, r, z in ((-0.15, -0.1, 0.2), (0.15, 0.3, 0.18), (0, 0, 0.45)): Sph(c, r, z, 0.24, M('tb', (40, 42, 48), 0.4), (1, 1, 0.85))
def barricade(w=3.3):                # 堵门的箱子和木板：沿 c 方向，贴在门的 +r 一侧
    B(-1.5, 0.1, 0.8, 0.7, 0, 0.75, CARD, 0.02); B(-0.6, 0.05, 0.9, 0.8, 0, 0.85, WOODL, 0.02); B(0.5, 0.1, 0.75, 0.7, 0, 0.7, OLIVE, 0.02); B(-1.3, 0.15, 0.6, 0.6, 0.75, 1.3, CARDT, 0.02); B(0.4, 0.15, 0.7, 0.6, 0.7, 1.2, CARD, 0.02); B(-w / 2, 0, w, 0.1, 1.35, 1.47, STEEL, 0.01)
def candle(c, r, z=0): Cy(c, r, 0.035, z, z + 0.14, WHITE, 8); Sph(c, r, z + 0.18, 0.03, mat('flame', (255, 200, 110), emit=6), (1, 1, 1.6))
def tally(n=14, along='c'):          # 墙上划的「正」字；贴在 -r 一侧的墙上用 along='c'，贴在 +c 一侧的墙上用 'r'
    for k in range(n):
        d = k * 0.13 + (k // 5) * 0.1
        if along == 'c': B(d, 0, 0.03, 0.01, 0, 0.25, DARK, 0)
        else: B(0, d, 0.01, 0.03, 0, 0.25, DARK, 0)

MOVE = ('sleepbag', 'crate', 'nailtrap')
def P(name, c, r, z=0, gid=None, dyn=True, **kw):
    """把一件道具摆到 (c, r, z)。可移动的三样（箱子、睡袋、钉板）游戏里会重新摆位置，这里随便放个不挡事的地方就行。"""
    K.OFF[:] = [c, r, z]; G(gid or name, at=(0, 0), dyn=dyn, move=name in MOVE); globals()[name](**kw); K.OFF[:] = [0, 0, 0]
def std(spots):
    for name, v in spots.items():
        kw = v[3] if len(v) > 3 else {}
        P(name, v[0], v[1], v[2] if len(v) > 2 else 0, **kw)

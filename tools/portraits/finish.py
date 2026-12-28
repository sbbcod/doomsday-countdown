"""给头像加「末日质感」：不改画本身，只改图片的质感。
褪色、冷暖分色、胶片颗粒、灰尘和划痕、粗糙纸纹、暗角。

用法：python3 tools/portraits/finish.py 输入.png 输出.png [强度 0-1，默认 0.6]
所有头像用同一个强度处理，质感就是统一的。
"""
import sys
import numpy as np
from PIL import Image, ImageFilter


def finish(src, dst, k=0.6, seed=7):
    rng = np.random.default_rng(seed)
    im = Image.open(src).convert('RGB')
    a = np.asarray(im).astype(np.float32) / 255.0
    h, w, _ = a.shape
    lum = (a * [0.299, 0.587, 0.114]).sum(axis=2, keepdims=True)

    # 1. 褪色：降一点饱和度
    a = lum + (a - lum) * (1 - 0.38 * k)

    # 2. 冷暖分色：暗部偏冷的青蓝，亮部偏暖的土黄
    shadow = np.array([0.80, 0.97, 1.10], dtype=np.float32)
    light = np.array([1.08, 1.00, 0.84], dtype=np.float32)
    t = np.clip(lum, 0, 1)
    tint = shadow * (1 - t) + light * t
    a = a * (1 + (tint - 1) * 0.55 * k)

    # 3. 旧胶片的曲线：黑色抬起来一点，高光压下去一点
    a = 0.045 * k + a * (1 - 0.10 * k)

    # 4. 粗糙纸纹：大块的不均匀（模糊过的噪点）
    def soft_noise(radius):
        n = rng.random((h, w)).astype(np.float32)
        img = Image.fromarray((n * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius))
        v = np.asarray(img).astype(np.float32) / 255.0
        return (v - v.mean()) / (v.std() + 1e-6)

    blotch = soft_noise(w / 18) * 0.045 + soft_noise(w / 90) * 0.03
    a = a * (1 + blotch[..., None] * 1.6 * k)

    # 5. 胶片颗粒：暗部和中间调更明显
    grain = rng.normal(0, 1, (h, w)).astype(np.float32)
    grain = np.asarray(Image.fromarray(((grain * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))).astype(np.float32) / 255.0 - 0.5
    weight = 1.0 - 0.55 * np.clip(lum[..., 0], 0, 1)
    a = a + (grain * weight)[..., None] * 0.20 * k

    # 6. 灰尘斑点和几道划痕
    dust = np.zeros((h, w), dtype=np.float32)
    for _ in range(int(260 * k)):
        x, y = rng.integers(0, w), rng.integers(0, h)
        r = rng.choice([1, 1, 1, 2, 2, 3])
        dust[max(0, y - r):y + r, max(0, x - r):x + r] = rng.uniform(0.25, 0.8)
    for _ in range(int(9 * k)):
        x = rng.integers(0, w)
        y0 = rng.integers(0, h // 2)
        ln = rng.integers(h // 6, h // 2)
        drift = np.cumsum(rng.normal(0, 0.35, ln)).astype(int)
        for i in range(ln):
            xx = min(w - 1, max(0, x + drift[i]))
            dust[min(h - 1, y0 + i), xx] = max(dust[min(h - 1, y0 + i), xx], rng.uniform(0.15, 0.45))
    dust = np.asarray(Image.fromarray((dust * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))).astype(np.float32) / 255.0
    a = a + dust[..., None] * np.array([0.55, 0.50, 0.42], dtype=np.float32) * 0.5 * k

    # 7. 暗角
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    vig = 1 - np.clip(d - 0.55, 0, 1) ** 2 * 0.75 * k
    a = a * vig[..., None]

    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(dst)


if __name__ == '__main__':
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    finish(sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 0.6)

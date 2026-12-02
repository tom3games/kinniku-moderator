# 緑背景を抜いて webp(透過) にする。python key.py（Pillow と numpy が要る）
import numpy as np, glob, os, sys
from PIL import Image, ImageFilter
D = os.path.dirname(os.path.abspath(__file__)); OUT = D + '/../img/'; RAW = D + '/../../_art_raw/kinniku-moderator/raw'  # 生成元の画像はリポジトリの外
def key(src, size=None):
    a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    k = g - np.maximum(r, b)
    al = 1 - np.clip((k - 2) / (40 - 2), 0, 1)
    lim = np.maximum(r, b); g = np.where(g > lim, lim, g)  # 縁の緑かぶりを取る
    # 縁の黄緑のにじみ: 半透明の所は緑を赤青の平均まで落とす
    spill = (k > -6) | (al < 0.98); g = np.where(spill, np.minimum(g, 0.72 * r + 0.28 * b), g)
    im = Image.fromarray(np.dstack([r, g, b, al * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
    A = im.split()[3].filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(0.9)); im.putalpha(A)
    return im.resize(size, Image.LANCZOS) if size else im
def save(im, n, q=80):
    im.save(OUT + n + '.webp', quality=q, method=6); print(n, im.size, os.path.getsize(OUT + n + '.webp') // 1024, 'KB')
for n in ['k_talk', 'k_lift', 'k_lift2', 'k_look', 'k_happy', 'k_annoyed', 'k_angry', 'k_throw', 'k_raise', 'k_slam']:
    save(key(RAW + '/' + n + '.png', (640, 960)), n, 78)
db = key(RAW + '/dumbbell.png'); db = db.crop(db.getbbox()); db.thumbnail((420, 420)); save(db, 'dumbbell', 82)
bg = Image.open(RAW + '/bg.png').convert('RGB'); bg.thumbnail((1280, 1280)); save(bg, 'bg', 76)

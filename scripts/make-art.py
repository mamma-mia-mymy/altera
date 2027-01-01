"""Paints ALTERA's cover art and icons from code (numpy + Pillow). Run: python scripts/make-art.py [name ...]"""
import sys, math, numpy as np
from PIL import Image
from pathlib import Path
OUT = Path('public/art'); OUT.mkdir(parents=True, exist_ok=True)
W, H = 800, 1000
def hx(s): return np.array([int(s[i:i+2], 16) for i in (1, 3, 5)], dtype=np.float32) / 255
def sst(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t[..., None]
def grid(w=W, h=H):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); return (x - w / 2) / w, (y - h / 2) / w
def noise(x, y, seed):
    def hsh(i, j): n = np.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453; return n - np.floor(n)
    i, j = np.floor(x), np.floor(y); f, g = x - i, y - j; u, v = f*f*f*(f*(f*6-15)+10), g*g*g*(g*(g*6-15)+10)
    return (hsh(i, j)*(1-u)+hsh(i+1, j)*u)*(1-v)+(hsh(i, j+1)*(1-u)+hsh(i+1, j+1)*u)*v
def fbm(x, y, seed, o=5):
    s, a = 0, .5
    for k in range(o): s = s + a * noise(x, y, seed + k * 3); x, y = x * 1.6 + y * 1.2 + 3.1, -x * 1.2 + y * 1.6 + 1.7; a *= .5
    return s
def ramp(t, cols):
    t = np.clip(t, 0, 1) * (len(cols) - 1); i = np.minimum(t.astype(int), len(cols) - 2); f = t - i; c = np.stack([hx(k) for k in cols]); f = f * f * (3 - 2 * f)
    return c[i] + (c[i + 1] - c[i]) * f[..., None]
def backdrop(x, y, cols, seed, ang=.35, warp=.35):
    n = fbm(x * 1.3 + 5, y * 1.3, seed, 3) - .5
    return ramp((y * math.cos(ang) + x * math.sin(ang)) / 1.25 + .5 + n * warp, cols)
def petals(img, x, y, cx, cy, n, L, wd, cols, seed, a0=0, spread=2*math.pi, alpha=.55, tip=.5, jit=.12, light=(-.5, -.85), vein=1):
    """Translucent petals, back to front, each with a soft gradient, a fold and a lit rim."""
    rng = np.random.default_rng(seed); order = rng.permutation(n)
    for k in order:
        a = a0 + spread * (k + .5) / n + rng.normal(0, jit); l = L * rng.uniform(.86, 1.1); w = wd * rng.uniform(.85, 1.15); curl = rng.normal(0, .22)
        dx, dy = x - cx, y - cy; u = (dx * math.cos(a) + dy * math.sin(a)) / l; v = (-dx * math.sin(a) + dy * math.cos(a)) / w
        v = v - curl * u * u * (l / w) * .5
        uu = np.clip(u, 1e-4, 1); half = (uu ** tip) * np.clip(1 - uu, 0, 1) ** .42 * 1.18
        d = half - np.abs(v); mask = sst(0, .035, d) * sst(0, .05, u)
        if mask.max() <= 0: continue
        t = np.clip(u, 0, 1); col = ramp(t * .92 + .06 * np.sin(v * 3 + k), cols)
        rim = np.exp(-np.clip(d, 0, 1) / .05) * (.35 + .65 * np.clip(u, 0, 1)); side = .5 + .5 * np.tanh(v * 2.2 * (1 if light[0] * -math.sin(a) + light[1] * math.cos(a) > 0 else -1))
        fold = np.exp(-(v / .09) ** 2) * .16; lines = (np.sin(v / np.maximum(half, .05) * 17) * .5 + .5) ** 3 * .07 * vein * (1 - t * .6)
        shade = .83 + .2 * side + fold + lines
        col = np.clip(col * shade[..., None], 0, 1.05); col = col + rim[..., None] * .22
        al = mask * alpha * (.55 + .45 * t) ; img = mix(img, col, al)
    return img
def glow(img, x, y, cx, cy, r, c, s): return img + np.exp(-((x-cx)**2 + (y-cy)**2) / (r*r))[..., None] * hx(c) * s
def screen(img, x, y, cx, cy, r, c, s): g = np.exp(-((x-cx)**2 + (y-cy)**2) / (r*r))[..., None] * hx(c) * s; return 1 - (1 - np.clip(img, 0, 1)) * (1 - np.clip(g, 0, 1))
def sphere(img, x, y, cx, cy, r, base, hi, sh, ground=True):
    if ground:
        g = np.exp(-(((x - cx - r * .35) / (r * 1.25)) ** 2 + ((y - cy - r * .92) / (r * .32)) ** 2)); img = mix(img, hx(sh) * .8, g * .45)
    dx, dy = (x - cx) / r, (y - cy) / r; q = dx * dx + dy * dy; m = sst(1.0, .985, q); z = np.sqrt(np.clip(1 - q, 0, 1))
    lam = np.clip(-.52 * dx - .62 * dy + .58 * z, 0, 1); rimb = np.clip(1 - z, 0, 1) ** 2.2
    col = mix(mix(np.broadcast_to(hx(sh), img.shape), hx(base), sst(0, .55, lam)), hx(hi), sst(.5, 1, lam) * .85)
    irid = .5 + .5 * np.cos(6.28 * (z[..., None] * 1.1 + np.array([0, .33, .67]))); col = col + irid * rimb[..., None] * .10 + (rimb * np.clip(dy + dx * .3, 0, 1))[..., None] * .16
    sp = np.exp(-(((dx + .36) ** 2 + (dy + .44) ** 2) / .018)); col = col + sp[..., None] * .55
    return mix(img, np.clip(col, 0, 1), m)
def silk(x, y, cols, seed, f=2.1, ang=.6):
    u = x * math.cos(ang) + y * math.sin(ang); v = -x * math.sin(ang) + y * math.cos(ang)
    w1 = fbm(u * 1.1 + 3, v * .7, seed, 3); w2 = fbm(u * 1.5 + 9, v * 1.0 + 2, seed + 5, 3)
    ph = (u * f + w1 * 2.6 + .5 * np.sin(v * 2.4 + w2 * 3)) * 3.1
    hgt = .55 * np.sin(ph) + .28 * np.sin(ph * 1.9 + w2 * 5) + .17 * np.sin(ph * 3.3 + 1 + w1 * 7)
    gy, gx = np.gradient(hgt); k = 60; nx, ny = -gx * k, -gy * k; nz = 1 / np.sqrt(nx*nx + ny*ny + 1); lam = np.clip((nx * -.45 + ny * -.5 + .74) * nz, 0, 1); spec = np.clip((nx * -.3 + ny * -.38 + .87) * nz, 0, 1) ** 22
    return ramp(lam * .86 + hgt * .09 + .04, cols) + spec[..., None] * .26
def clouds(img, x, y, seed, level, lit, shad, scale=2.0, dens=1.0):
    n = fbm(x * scale, y * scale * 1.7, seed, 6); n2 = fbm(x * scale + .10, y * scale * 1.7 + .17, seed, 6)
    m = sst(.0, .34, (n - .46) + level) * dens; s = np.clip(.5 + (n - n2) * 4.2, 0, 1); return mix(img, mix(np.broadcast_to(hx(shad), img.shape), hx(lit), s), np.clip(m, 0, 1))
def ring(img, x, y, cx, cy, r, th=.008, s=.8):
    d = np.sqrt((x-cx)**2 + (y-cy)**2) - r; a = np.arctan2(y-cy, x-cx); irid = .62 + .38 * np.cos(a[..., None] * 1.0 + np.array([.3, 2.6, 1.4])); w = th * (1 + .6 * np.sin(a * 2 + .8))
    l = np.exp(-(d / w) ** 2) * s + np.exp(-(d / (w * 7)) ** 2) * .16; return 1 - (1 - np.clip(img, 0, 1)) * (1 - np.clip(irid * l[..., None], 0, 1))
def stars(img, x, y, n, seed, amt=.8, ymax=.7):
    r = np.random.default_rng(seed)
    for _ in range(n):
        sx, sy, s = r.uniform(-.5, .5), r.uniform(-.63, ymax), r.uniform(.0009, .0022); img = img + (np.exp(-(((x-sx)**2 + (y-sy)**2) / s**2)) * amt * r.uniform(.3, 1))[..., None]
    return img
def windowlight(x, y, wall, lightc, seed, plant=True, ang=-.28):
    img = backdrop(x, y, wall, seed, .5, .18); X = x + y * ang; Y = y - x * .32; lm = np.zeros_like(x)
    for cx in (-.30, .0, .30):
        for cy in (-.36, .0, .36): lm = np.maximum(lm, sst(.135, .118, np.abs(X - cx - .02)) * sst(.165, .148, np.abs(Y - cy - .02)))
    if plant:
        sh = np.zeros_like(x); r = np.random.default_rng(seed)
        for s in range(3):
            bx, by, a0 = .42 - s * .16, .62 - s * .05, -1.95 - s * .22
            for k in range(15):
                t = k / 14; px, py = bx + math.cos(a0) * t * .95 + .12 * t * t, by + math.sin(a0) * t * .95
                for sg in (-1, 1):
                    a = a0 + sg * (1.05 - .4 * t) + r.normal(0, .06); l = .2 * (1 - t * .55) + .03; dx, dy = x - px, y - py; u = (dx*math.cos(a) + dy*math.sin(a)) / l; v = (-dx*math.sin(a) + dy*math.cos(a)) / (l * .2); uu = np.clip(u, 0, 1)
                    sh = np.maximum(sh, sst(-.02, .28, np.sqrt(uu) * (1 - uu) * 2.1 - np.abs(v)) * sst(0, .04, u))
        lm = lm * (1 - sh * .8)
    fall = np.clip(1.08 - ((x + .1) ** 2 + (y + .05) ** 2) * .9, .35, 1.1); return 1 - (1 - np.clip(img, 0, 1)) * (1 - (lm * fall * .62)[..., None] * hx(lightc))
def leafy(x, y, cols, leaf, seed):
    img = backdrop(x, y, cols, seed, .3, .3); r = np.random.default_rng(seed)
    for depth in range(3):
        for s in range(3):
            bx, by = r.uniform(-.55, .55), .72 - depth * .02; a0 = -math.pi/2 + r.uniform(-.55, .55); L = .95 + depth * .15; al = .22 + depth * .17
            for k in range(13):
                t = .12 + k / 13 * .9; px, py = bx + math.cos(a0) * L * t, by + math.sin(a0) * L * t
                for sg in (-1, 1): img = petals(img, x, y, px, py, 1, .30 * (1.15 - t * .7), .05 * (1.2 - t * .6), leaf, int(seed + k * 7 + s * 31 + depth * 97 + sg), a0=a0 + sg * (1.0 - .35 * t) , spread=0, alpha=al, tip=.55, jit=.05, vein=.3)
    return img

def art(name):
    x, y = grid()
    if name == 'love':
        i = backdrop(x, y, ['#fbe4e6', '#f6c1ca', '#ee9fb0', '#f4b9b2'], 3); i = glow(i, x, y, -.3, -.5, .45, '#fff3ee', .28)
        for n, L, w, a, s in ((9, .86, .30, .42, 1), (9, .66, .25, .48, 2), (8, .46, .19, .52, 3), (7, .28, .12, .6, 4)): i = petals(i, x, y, .08, .14, n, L, w, ['#c9506f', '#ea8fa3', '#f9c6cd', '#ffeceb'], s, a0=s * .35, alpha=a, tip=.62)
        return screen(i, x, y, .08, .14, .1, '#ffd9b8', .55)
    if name == 'glowup':
        i = backdrop(x, y, ['#fdeee6', '#fbd3cb', '#f5b3b7', '#eaa3bd'], 11, -.4)
        for n, L, w, a, s in ((11, 1.0, .27, .36, 21), (10, .78, .24, .42, 22), (9, .54, .19, .5, 23), (9, .34, .12, .55, 24)): i = petals(i, x, y, -.42, .48, n, L, w, ['#d9627a', '#f29a9c', '#fcc9bb', '#fff3e6'], s, a0=s * .3, alpha=a, tip=.7)
        return screen(i, x, y, .35, -.45, .5, '#fff0dd', .5)
    if name == 'spirit':
        i = backdrop(x, y, ['#b9b2e6', '#d7c4ee', '#f2d3e6', '#f6dfe4'], 31, 0, .2); i = screen(i, x, y, 0, -.26, .42, '#fff4f4', .75); i = stars(i, x, y, 60, 4, .55, .1)
        for n, L, w, a, s in ((9, .62, .15, .45, 41), (7, .50, .14, .5, 42), (5, .38, .12, .6, 43)): i = petals(i, x, y, 0, .24, n, L, w, ['#a06fc4', '#cf9fe0', '#f2c9ea', '#fff5fb'], s, a0=-math.pi * .97 + (.0 if n == 9 else .22 if n == 7 else .5), spread=math.pi * (.94 if n == 9 else .8 if n == 7 else .62), alpha=a, tip=.6, jit=.02)
        refl = np.exp(-np.clip(y - .25, 0, 1) * 5) * (y > .25); rip = .5 + .5 * np.sin((y - .25) * 150 / (1 + (y - .25) * 6) + fbm(x * 3, y * 9, 2, 3) * 5); i = mix(i, hx('#fdf1f8'), refl * .55 * (.5 + .5 * rip)); i = mix(i, hx('#b79bdc'), (y > .25) * (1 - rip) * .16)
        return screen(i, x, y, 0, .2, .09, '#ffe6c9', .75)
    if name == 'money': return glow(silk(x, y, ['#b98a5e', '#dcb58a', '#f1d6b4', '#fbeada', '#fff8ef'], 7, 1.7, .55), x, y, .35, -.5, .6, '#f7c9c0', .10)
    if name == 'confidence': return silk(x, y, ['#a983c4', '#cfa6dc', '#efc3dd', '#fbe0e8', '#fff6f7'], 19, 1.9, -.5)
    if name == 'career': return windowlight(x, y, ['#ecd9c6', '#e2c8b2', '#d6b49d', '#cda690'], '#fff3dd', 5)
    if name == 'family': return windowlight(x, y, ['#f6d5c6', '#efbfb2', '#e6a9a2', '#d9979a'], '#fff0da', 23, True, .22)
    if name == 'health': return screen(leafy(x, y, ['#eef3e6', '#d7e4cf', '#bfd4bb', '#d9dfc9'], ['#5f8a6c', '#8fb592', '#c0d9b6', '#eef6df'], 8), x, y, -.3, -.5, .55, '#fffbe6', .6)
    if name == 'travel':
        i = backdrop(x, y, ['#9cc3ec', '#bcd3f5', '#dcd8f6', '#fadfe9', '#ffe9dc'], 2, 0, .1); i = screen(i, x, y, .12, -.05, .34, '#fff3e0', .8); i = ring(i, x, y, .12, -.05, .27); i = clouds(i, x, y, 12, (y - .05) * .9 - .10, '#ffffff', '#c9c3ea'); return clouds(i, x + .4, y * .9, 28, (y - .32) * 1.5, '#fffafa', '#e6cfe6', 1.6)
    if name == 'freedom':
        i = backdrop(x, y, ['#f3c0d6', '#f9c6bf', '#fdd6b8', '#ffe8cd'], 6, 0, .08); i = clouds(i, x * .6, y * 2.6, 44, -.13, '#fff1e6', '#eeb0c0', 2.2, .75); i = screen(i, x, y, 0, .05, .30, '#fff0d0', .9); i = mix(i, hx('#fffaf0'), sst(.104, .100, np.sqrt(x**2 + (y-.03)**2)))
        sea = y > .12; d = np.clip(y - .12, 0, 1); wv = np.sin(fbm(x * 3 / (d + .12), 26 / (d * 3 + .25), 9, 4) * 22); base = ramp(d / .5, ['#f2b6b6', '#dd9fbf', '#b592cf', '#9c8ccb']); gl = np.exp(-(x / (.05 + d * .42)) ** 2) * (.35 + .65 * (wv > .1)); base = base + (wv * .035)[..., None] + gl[..., None] * hx('#ffe2bd') * .42; return np.where(sea[..., None], base, i)
    if name == 'dreamlife':
        i = backdrop(x, y, ['#4a3a7c', '#7a5aa8', '#b781c0', '#eaa7c0', '#f9cfc4'], 14, 0, .12); i = stars(i, x, y, 170, 9, .9, .15); cx, cy, r = .1, -.24, .17; d = np.sqrt((x-cx)**2 + (y-cy)**2); d2 = np.sqrt((x-cx-.075)**2 + (y-cy+.035)**2); m = sst(r, r-.004, d) * sst(r*.93, r*.93+.012, d2); i = screen(i, x, y, cx-.04, cy, .33, '#f6c9dc', .5); i = mix(i, ramp(.5 + (x-cx) * 2 + fbm(x*14, y*14, 3, 4) * .5 - .2, ['#fff8ea', '#fbe3c2', '#f0c89c']), m)
        i = clouds(i, x, y, 51, (y - .16) * .95, '#ffe3e6', '#a678bd', 2.1); return clouds(i, x + 1, y, 77, (y - .36) * 1.5, '#fff3f0', '#dfa0bd', 1.7)
    if name == 'business':
        i = backdrop(x, y, ['#fbe9e2', '#f3cfc6', '#e8b3ae', '#dca0a2'], 9, .2, .15); i = mix(i, hx('#f5d6cc'), sst(.18, .2, y) * .5)
        for a in ((-.16, .17, .25, '#f2c3ae', '#fff3e6', '#a8665e'), (.25, .22, .17, '#f7d9d6', '#ffffff', '#b57b86'), (.06, .33, .085, '#e9b27f', '#fff0cf', '#8f5836'), (-.33, .36, .06, '#f9e6e4', '#ffffff', '#b98a90'), (.37, .38, .045, '#efbf92', '#fff3da', '#9a6244')): i = sphere(i, x, y, *a)
        return screen(i, x, y, -.4, -.5, .5, '#fff4e8', .5)
    if name == 'lifestyle':
        i = silk(x, y, ['#c9909c', '#e6b3b9', '#f5d2d1', '#fceae6', '#fffaf7'], 33, 1.3, .9); r = np.random.default_rng(5); t = np.linspace(0, 1, 17)
        for k in t: px, py = -.62 + k * 1.28, .20 + .24 * math.sin(k * 5.2 - .4) - .1 * k; i = sphere(i, x, y, px, py, .046 + .014 * math.sin(k * 3.14), '#fbeeea', '#ffffff', '#b98791')
        return i
    if name == 'friends':
        i = backdrop(x, y, ['#ffe7d6', '#ffcfc0', '#f9b3b3', '#ef9fb9'], 15, .4, .25); r = np.random.default_rng(12)
        for k in range(15):
            cx, cy, rr = r.uniform(-.5, .5), r.uniform(-.62, .62), r.uniform(.09, .27); d = np.sqrt((x-cx)**2 + (y-cy)**2); m = sst(rr, rr-.006-(k % 3) * .02, d); c = ['#fff0d9', '#ffd3b5', '#fbb9c6', '#f7c9ea', '#ffe3e3'][k % 5]; e = np.exp(-((d - rr) / .012) ** 2) * (d < rr + .004); i = mix(i, hx(c), m * .34); i = i + (e * .13)[..., None]
        return i
    if name == 'academic':
        i = backdrop(x, y, ['#eef0fd', '#dfe0f8', '#e9d9f3', '#f6dfe9'], 17, .3, .15)
        for k, c in enumerate(['#d9dcf7', '#cdc9f0', '#dcc3ea', '#eec6dd', '#f8d6da', '#fdeae2']):
            b = -.34 + k * .165; ed = b + .10 * np.sin(x * (3.1 + k * .5) + k * 1.9) + .05 * np.sin(x * 7 + k); d = y - ed; i = mix(i, hx('#7f6fae'), np.exp(-np.clip(-d, 0, 1) / .045) * (d < 0) * .30); i = mix(i, hx(c) * 1.0 + (np.exp(-np.clip(d, 0, 1) / .012) * .10)[..., None], sst(0, .002, d))
        return screen(i, x, y, -.35, -.55, .45, '#ffffff', .6)
NAMES = ['love', 'money', 'career', 'business', 'glowup', 'health', 'travel', 'friends', 'family', 'confidence', 'lifestyle', 'academic', 'spirit', 'freedom', 'dreamlife']
def save(img, path, size=None, q=84, fmt='WEBP'):
    rng = np.random.default_rng(1); img = np.clip(img, 0, 1); img = img + rng.normal(0, .006, img.shape[:2])[..., None]
    im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8));
    if size: im = im.resize(size, Image.LANCZOS)
    im.save(path, fmt, quality=q)
def icon():
    n = 1024; y, x = np.mgrid[0:n, 0:n].astype(np.float32); x, y = x / n - .5, y / n - .5
    i = ramp((y + .5) * .8 + (x + .5) * .2, ['#fff1ee', '#fbd0d6', '#f3aebf', '#d9a0d2']); i = glow(i, x, y, -.2, -.34, .35, '#ffffff', .25)
    for k, (L, w, al) in enumerate(((.40, .125, .55), (.345, .11, .62), (.28, .09, .75))):
        m = [8, 5, 3][k]; sp = [2.55, 1.55, .78][k]; i = petals(i, x, y, 0, .205, m, L, w, ['#d76f93', '#f3a9bd', '#fde0e3', '#fffaf7'], 60 + k, a0=-math.pi / 2 - sp / 2 * m / (m - 1) * 1.0, spread=sp * m / (m - 1), alpha=al, tip=.6, jit=0, vein=0)
    i = screen(i, x, y, 0, .2, .06, '#ffe7c7', .8)
    im = Image.fromarray((np.clip(i, 0, 1) * 255).astype(np.uint8)); p = Path('public/icons'); p.mkdir(exist_ok=True)
    for s, nme in ((180, 'apple-touch-icon'), (192, 'icon-192'), (512, 'icon-512'), (64, 'favicon')): im.resize((s, s), Image.LANCZOS).save(p / f'{nme}.png')
for n in (sys.argv[1:] or NAMES + ['icon']):
    if n == 'icon': icon(); continue
    save(art(n), OUT / f'{n}.webp'); save(art(n) if False else np.asarray(Image.open(OUT / f'{n}.webp')).astype(np.float32) / 255, OUT / f'{n}-s.webp', (240, 300), 80)

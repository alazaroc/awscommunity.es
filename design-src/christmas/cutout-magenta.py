import numpy as np
from PIL import Image
M = np.array([255, 0, 255], dtype=np.float32)

def key(im, lo=45, hi=210, despill=False, cut=0.0):
    c = np.asarray(im.convert('RGB'), dtype=np.float32)
    mag = np.minimum(c[..., 0], c[..., 2]) - c[..., 1]
    a = np.clip(1 - (mag - lo) / (hi - lo), 0, 1)
    a[a < 0.04] = 0
    if cut:
        a = np.clip((a - cut) / (1 - cut), 0, 1)
    safe = np.maximum(a, 1e-3)[..., None]
    f = np.clip((c - (1 - a)[..., None] * M) / safe, 0, 255)
    if despill:
        edge = a < 0.995
        f[..., 2] = np.where(edge, np.minimum(f[..., 2], f[..., 1]), f[..., 2])
    if despill:
        pink = (np.minimum(f[..., 0], f[..., 2]) - f[..., 1]) > 10  # leftover magenta tint anywhere
        f[..., 2] = np.where(pink, f[..., 1], f[..., 2])
    f[a == 0] = 0
    out = np.dstack([f, a * 255]).astype(np.uint8)
    return Image.fromarray(out)

def trim(im, pad=6):
    box = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    l, t, r, b = box
    return im.crop((max(l - pad, 0), max(t - pad, 0), min(r + pad, im.width), min(b + pad, im.height)))

def fit(im, longest):
    s = longest / max(im.size)
    if s < 1:
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    return im

CUT = {'moon': 0.93, 'garland': 0.35}  # drop the semi-transparent glow fringe that blended with the magenta
DESPILL = {'moon', 'garland', 'sleigh'}
specs = {  # name: (source, crop box or None, longest side)
    'tree': ('tree.png', None, 1000),
    'sign': ('sign.png', None, 900),
    'moon': ('moon.png', None, 700),
    'holly': ('holly.png', None, 520),
    'gift': ('gift.png', None, 520),
    'garland': ('garland.png', None, 1600),
    'sleigh': ('pack.png', (710, 660, 1312, 1000), 700),
}
def clear_red_rim(im):
    # The generator painted a red-pink rim around the moon disc. Peel it off in the sky area only
    # (top half, right of the left berries), a few pixels at a time from the outer boundary, so
    # reddish craters inside the disc, berries, bow and ribbon stay untouched.
    from PIL import ImageFilter
    a = np.asarray(im, dtype=np.float32).copy()
    h, w = a.shape[:2]
    ys, xs = np.mgrid[0:h, 0:w]
    zone = (ys < 0.5 * h) & (xs > 0.28 * w)
    for _ in range(6):
        alpha = Image.fromarray(a[..., 3].astype(np.uint8))
        inner = np.asarray(alpha.filter(ImageFilter.MinFilter(7)), dtype=np.float32)
        border = (a[..., 3] > 0) & (inner < 250)
        rim = zone & border & (a[..., 0] > a[..., 1] * 1.2)
        a[rim, 3] = 0
    return Image.fromarray(a.astype(np.uint8))

for name, (src, box, longest) in specs.items():
    im = Image.open(src)
    if box: im = im.crop(box)
    keyed = key(im, despill=name in DESPILL, cut=CUT.get(name, 0.0))
    if name == 'moon': keyed = clear_red_rim(keyed)
    out = fit(trim(keyed), longest)
    out.save(f'out_{name}.png')
    print(name, out.size)

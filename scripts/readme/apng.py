"""Join numbered PNG frames into one animated PNG. Pixels that stay the same are left out of each later frame.
Usage: python3 -I apng.py <frames dir> <out.png> <fps>      (needs Pillow and numpy)"""
import struct, sys, zlib
from pathlib import Path
import numpy as np
from PIL import Image

src, out, fps = Path(sys.argv[1]), Path(sys.argv[2]), int(sys.argv[3])
frames = [np.asarray(Image.open(f).convert('RGB')) for f in sorted(src.glob('*.png'))]
H, W, _ = frames[0].shape


def chunk(kind, data):
    return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))


def pack(a):  # RGBA rows, best of "none" and "up" filters
    h = a.shape[0]
    flat = a.reshape(h, -1)
    up = flat.copy(); up[1:] = flat[1:] - flat[:-1]
    z = [zlib.compress(np.hstack([np.full((h, 1), k, np.uint8), d]).tobytes(), 9) for k, d in ((0, flat), (2, up))]
    return min(z, key=len)


body, seq = [], 0
shown = frames[0]
for i, f in enumerate(frames):
    if i == 0:
        x = y = 0; a = np.dstack([f, np.full((H, W), 255, np.uint8)])
    else:
        diff = (f != shown).any(axis=2)
        ys, xs = np.where(diff)
        if len(ys) == 0: ys = xs = np.array([0])
        y, x = ys.min(), xs.min()
        cut = diff[y:ys.max() + 1, x:xs.max() + 1]
        a = np.dstack([f[y:ys.max() + 1, x:xs.max() + 1], np.full(cut.shape, 255, np.uint8)])
        a[~cut] = 0
    shown = f
    h, w = a.shape[:2]
    body.append(chunk(b'fcTL', struct.pack('>IIIIIHHBB', seq, w, h, x, y, 1, fps, 0, 1 if i else 0))); seq += 1
    if i == 0:
        body.append(chunk(b'IDAT', pack(a)))
    else:
        body.append(chunk(b'fdAT', struct.pack('>I', seq) + pack(a))); seq += 1
head = chunk(b'IHDR', struct.pack('>IIBBBBB', W, H, 8, 6, 0, 0, 0))
out.write_bytes(b'\x89PNG\r\n\x1a\n' + head + chunk(b'acTL', struct.pack('>II', len(frames), 0)) + b''.join(body) + chunk(b'IEND', b''))

#!/usr/bin/env python3
"""Tab Runner icon: the teal hero character on a bright tile. 16/48/128. No deps."""
import struct, zlib, math, os
HERE = os.path.dirname(os.path.abspath(__file__))

def png(w, h, px):
    def chunk(t, d): c = t + d; return struct.pack(">I", len(d)) + c + struct.pack(">I", zlib.crc32(c) & 0xffffffff)
    raw = bytearray()
    for y in range(h):
        raw.append(0)
        for x in range(w): raw += bytes(px[y*w+x])
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)) + \
           chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")

def lerp(a, b, t): return tuple(int(a[i]+(b[i]-a[i])*t) for i in range(len(a)))
BG1, BG2 = (60, 84, 120), (34, 46, 70)     # dark slate tile
HERO = (56, 208, 189)                       # teal
INK = (27, 31, 46)

def make(size):
    px = []
    cx = cy = size/2; radius = size*0.22
    # hero body rect (rounded-ish) centered
    bw, bh = size*0.42, size*0.46
    bx, by = cx - bw/2, cy - bh/2 + size*0.02
    for y in range(size):
        for x in range(size):
            dx = max(abs(x-cx)-(size/2-radius), 0); dy = max(abs(y-cy)-(size/2-radius), 0)
            if dx*dx+dy*dy > radius*radius: px.append((0,0,0,0)); continue
            col = lerp(BG1, BG2, y/size)
            # body
            r = size*0.10
            inx = bx+r <= x <= bx+bw-r or by+r <= y <= by+bh-r
            inside = (bx <= x <= bx+bw and by <= y <= by+bh)
            # rounded corners check
            corner = True
            for (ccx, ccy) in [(bx+r,by+r),(bx+bw-r,by+r),(bx+r,by+bh-r),(bx+bw-r,by+bh-r)]:
                if (x < bx+r or x > bx+bw-r) and (y < by+r or y > by+bh-r):
                    if math.hypot(x-ccx, y-ccy) > r: corner = False
            if inside and corner:
                col = HERO
                # eye
                if math.hypot(x-(bx+bw-size*0.11), y-(by+size*0.13)) <= size*0.05:
                    col = (255,255,255)
                if math.hypot(x-(bx+bw-size*0.10), y-(by+size*0.13)) <= size*0.025:
                    col = INK
            px.append((col[0], col[1], col[2], 255))
    return png(size, size, px)

for s in (16, 48, 128):
    open(os.path.join(HERE, f"icon{s}.png"), "wb").write(make(s))
    print("wrote icon%d.png" % s)

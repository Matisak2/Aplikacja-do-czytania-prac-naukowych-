# Draws the app icons (run once: python3 tools/icons.py). An open book on a pastel mint tile with a small ECG line.
from PIL import Image, ImageDraw

def icon(size, maskable=False):
    s = 4  # supersampling for smooth edges
    W = size * s
    img = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    pad = 0 if maskable else int(W * 0.04)
    r = 0 if maskable else int(W * 0.22)
    d.rounded_rectangle([pad, pad, W - pad, W - pad], radius=r, fill=(204, 251, 241, 255))
    # soft lavender circle behind the book
    k = 0.60 if maskable else 0.70
    c = W / 2
    R = W * k / 2
    d.ellipse([c - R, c - R * 0.95, c + R, c + R * 1.05], fill=(237, 233, 254, 255))
    # open book: two pages
    bw = W * (0.50 if maskable else 0.58)
    bh = bw * 0.62
    x0, y0 = c - bw / 2, c - bh / 2 + W * 0.03
    ink = (17, 94, 89, 255)
    lw = max(2, int(W * 0.018))
    left = [(x0, y0 + bh * 0.08), (c, y0 + bh * 0.18), (c, y0 + bh * 1.0), (x0, y0 + bh * 0.9)]
    right = [(c, y0 + bh * 0.18), (x0 + bw, y0 + bh * 0.08), (x0 + bw, y0 + bh * 0.9), (c, y0 + bh * 1.0)]
    d.polygon(left, fill=(255, 255, 255, 255), outline=ink)
    d.polygon(right, fill=(255, 255, 255, 255), outline=ink)
    d.line(left + [left[0]], fill=ink, width=lw, joint='curve')
    d.line(right + [right[0]], fill=ink, width=lw, joint='curve')
    d.line([(c, y0 + bh * 0.18), (c, y0 + bh)], fill=ink, width=lw)
    # ECG line across the pages
    yb = y0 + bh * 0.58
    pts = [(x0 + bw * 0.08, yb), (x0 + bw * 0.30, yb), (x0 + bw * 0.38, yb - bh * 0.30), (x0 + bw * 0.46, yb + bh * 0.22),
           (x0 + bw * 0.54, yb - bh * 0.12), (x0 + bw * 0.60, yb), (x0 + bw * 0.92, yb)]
    d.line(pts, fill=(15, 118, 110, 255), width=int(lw * 1.3), joint='curve')
    # a small pink heart above the book
    hx, hy, hs = c, y0 - W * 0.07, W * 0.06
    d.ellipse([hx - hs, hy - hs * 0.5, hx, hy + hs * 0.5], fill=(244, 114, 182, 255))
    d.ellipse([hx, hy - hs * 0.5, hx + hs, hy + hs * 0.5], fill=(244, 114, 182, 255))
    d.polygon([(hx - hs * 0.98, hy + hs * 0.1), (hx + hs * 0.98, hy + hs * 0.1), (hx, hy + hs * 1.15)], fill=(244, 114, 182, 255))
    return img.resize((size, size), Image.LANCZOS)

if __name__ == '__main__':
    icon(192).save('icon-192.png')
    icon(512).save('icon-512.png')
    icon(512, maskable=True).save('icon-maskable-512.png')
    icon(180, maskable=True).convert('RGB').save('apple-touch-icon.png')
    print('ok')

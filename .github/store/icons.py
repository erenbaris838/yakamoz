"""Draw Yakamoz PNG icons (same design as icon.svg). Usage: python icons.py OUTDIR"""
import sys
from PIL import Image, ImageDraw

def draw(size, maskable=False):
    S = 4 * size
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    grad = Image.new('RGB', (1, 3)); grad.putpixel((0, 0), (10, 16, 51)); grad.putpixel((0, 1), (29, 44, 102)); grad.putpixel((0, 2), (5, 8, 26))
    grad = grad.resize((S, S), Image.BILINEAR).convert('RGBA')
    mask = Image.new('L', (S, S), 0); md = ImageDraw.Draw(mask)
    if maskable: md.rectangle([0, 0, S, S], fill=255)
    else: md.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 112 / 512), fill=255)
    img.paste(grad, (0, 0), mask)
    sc = 0.8 if maskable else 1.0
    u = S / 512 * sc; o = S * (1 - sc) / 2
    P = lambda x, y: (o + x * u, o + y * u)
    beam = Image.new('RGBA', (S, S), (0, 0, 0, 0)); bd = ImageDraw.Draw(beam)
    for i in range(40):
        a = int(200 * (1 - i / 40))
        x0 = 226 + i * 6.5
        bd.polygon([P(x0, 152 - i * 1.4), P(x0 + 7, 152 - (i + 1) * 1.4), P(x0 + 7, 152 + (i + 1) * 1.9), P(x0, 152 + i * 1.9)], fill=(255, 233, 176, a))
    img = Image.alpha_composite(img, beam)
    d = ImageDraw.Draw(img)
    d.polygon([P(190, 400), P(250, 400), P(240, 176), P(200, 176)], fill='#e9e3d6')
    d.polygon([P(196, 300), P(244, 300), P(242, 262), P(198, 262)], fill='#c0473f')
    d.polygon([P(200, 220), P(240, 220), P(239, 196), P(201, 196)], fill='#c0473f')
    d.rectangle([P(190, 164), P(250, 176)], fill='#151a2e')
    d.rectangle([P(200, 128), P(240, 164)], fill='#ffd98a')
    d.polygon([P(194, 128), P(220, 104), P(246, 128)], fill='#151a2e')
    d.polygon([P(60, 400), P(256, 386), P(452, 400), P(452, 452), P(256, 438), P(60, 452)], fill='#0b1438')
    for cx, cy, r in [(110, 420, 5), (170, 438, 4), (300, 424, 5), (360, 440, 3.5), (410, 418, 4), (250, 446, 3)]:
        (x0, y0), (x1, y1) = P(cx - r, cy - r), P(cx + r, cy + r); d.ellipse([x0, y0, x1, y1], fill='#8ffff0')
    return img.resize((size, size), Image.LANCZOS)

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    draw(192).save(f'{out}/icon-192.png'); draw(512).save(f'{out}/icon-512.png'); draw(512, True).save(f'{out}/icon-maskable-512.png')
    print('icons ok')

# Draws the app icons: a pawn standing on a wall, centred and symmetrical.
# Run: python tools/make_icons.py
from PIL import Image, ImageDraw

def lerp(a, b, t):
    return tuple(int(x + (y - x) * t) for x, y in zip(a, b))

def icon(size, out):
    S = size * 4  # draw big, shrink for smooth edges
    img = Image.new("RGB", (S, S))
    px = img.load()
    top, bot = (0x36, 0x62, 0x9e), (0x14, 0x26, 0x44)
    for yy in range(S):
        row = lerp(top, bot, yy / S)
        for xx in range(S):
            px[xx, yy] = row
    d = ImageDraw.Draw(img)
    cx = S / 2

    # wall: one wide rounded bar, centred (inside the maskable safe zone)
    ww, wh = S * 0.54, S * 0.105
    r = S * 0.15
    gap = S * 0.05
    group = 2 * r + gap + wh
    by = (S - group) / 2 + r          # pawn centre
    wy = by + r + gap                 # wall top
    d.rounded_rectangle([cx - ww / 2, wy, cx + ww / 2, wy + wh], radius=wh / 2, fill=(0xa4, 0xca, 0xff))

    # pawn: shaded ball resting on the wall, same centre line
    ball = Image.new("RGB", (int(2 * r), int(2 * r)))
    bp = ball.load()
    n = int(2 * r)
    for yy in range(n):
        for xx in range(n):
            dist = (((xx - n * 0.35) ** 2 + (yy - n * 0.28) ** 2) ** 0.5) / n
            bp[xx, yy] = lerp((255, 255, 255), (0xb8, 0xd6, 0xff), min(1, dist * 1.3))
    mask = Image.new("L", (n, n), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, n - 1, n - 1], fill=255)
    img.paste(ball, (int(cx - r), int(by - r)), mask)

    img.resize((size, size), Image.LANCZOS).save(out)

icon(180, "icons/apple-touch-icon.png")
icon(192, "icons/icon-192.png")
icon(512, "icons/icon-512.png")

"""
Generate high-detail botanical RGBA branch-cluster textures (512x512) for Blender 4.5
cupped foliage cards:
  - spruce_bough.png (layered dark/emerald pine needle sprays + woody twig)
  - birch_twig.png (serrated summer birch leaves on slender dark twig)
  - bush_cluster.png (ornamental garden foliage + soft white hydrangea florets)
"""
import math
import os
import random
from PIL import Image, ImageDraw, ImageFilter

OUT_DIR = r"C:\Users\exerp\.gemini\antigravity\scratch\moduls-banya-3d\public\textures\foliage"
os.makedirs(OUT_DIR, exist_ok=True)


def make_spruce_bough():
    size = 512
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    rng = random.Random(314)

    # Central woody stem + side shoots
    shoots = [
        ((256, 480), (256, 70), 9),
        ((256, 390), (110, 260), 6),
        ((256, 380), (402, 250), 6),
        ((256, 290), (95, 165), 5),
        ((256, 285), (415, 160), 5),
        ((256, 195), (145, 95), 4),
        ((256, 190), (365, 95), 4),
    ]
    for p0, p1, w in shoots:
        draw.line([p0, p1], fill=(56, 40, 26, 255), width=w)

    # Thousands of fine pine needles along every shoot
    for p0, p1, _ in shoots:
        dx, dy = p1[0] - p0[0], p1[1] - p0[1]
        base_ang = math.atan2(dy, dx)
        steps = 46
        for s in range(steps):
            t = s / (steps - 1)
            bx = p0[0] + dx * t
            by = p0[1] + dy * t
            for side in (-1, 1):
                for _ in range(3):
                    ang = base_ang + side * rng.uniform(0.45, 1.15) + rng.uniform(-0.18, 0.18)
                    nlen = rng.uniform(22, 44) * (1.0 - 0.32 * t)
                    nx = bx + math.cos(ang) * nlen
                    ny = by + math.sin(ang) * nlen
                    # Rich natural coniferous palette (deep shadow core -> brighter needle tips)
                    shade = rng.uniform(0.65, 1.25) * (0.75 + 0.35 * t)
                    r = int(max(14, min(72, 26 * shade)))
                    g = int(max(38, min(118, 66 * shade)))
                    b = int(max(16, min(58, 28 * shade)))
                    draw.line([(bx, by), (nx, ny)], fill=(r, g, b, 255), width=rng.choice([2, 3]))

    img.save(os.path.join(OUT_DIR, "spruce_bough.png"), format="PNG")
    print("Saved spruce_bough.png")


def make_birch_twig():
    size = 512
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    rng = random.Random(707)

    twigs = [
        ((256, 490), (256, 75), 6),
        ((256, 385), (125, 250), 4),
        ((256, 370), (390, 235), 4),
        ((256, 265), (110, 145), 3),
        ((256, 250), (400, 135), 3),
        ((256, 165), (175, 75), 3),
        ((256, 160), (340, 80), 3),
    ]
    for p0, p1, w in twigs:
        draw.line([p0, p1], fill=(72, 56, 46, 255), width=w)

    def draw_leaf(cx, cy, ang, sc, tone):
        pts = [
            (0, 0),
            (12 * sc, -14 * sc),
            (32 * sc, -10 * sc),
            (46 * sc, 0),
            (32 * sc, 10 * sc),
            (12 * sc, 14 * sc),
        ]
        ca, sa = math.cos(ang), math.sin(ang)
        poly = [(cx + px * ca - py * sa, cy + px * sa + py * ca) for px, py in pts]
        r = int(max(30, min(115, 62 * tone)))
        g = int(max(65, min(168, 108 * tone)))
        b = int(max(20, min(70, 38 * tone)))
        draw.polygon(poly, fill=(r, g, b, 255))
        # Subtle midrib vein
        tip = (cx + 40 * sc * ca, cy + 40 * sc * sa)
        draw.line([(cx, cy), tip], fill=(min(255, r + 18), min(255, g + 22), min(255, b + 10), 255), width=1)

    for p0, p1, _ in twigs:
        dx, dy = p1[0] - p0[0], p1[1] - p0[1]
        base_ang = math.atan2(dy, dx)
        for s in range(11):
            t = 0.15 + (s / 10.0) * 0.85
            bx = p0[0] + dx * t
            by = p0[1] + dy * t
            for side in (-1, 1):
                ang = base_ang + side * rng.uniform(0.45, 1.05) + rng.uniform(-0.2, 0.2)
                sc = rng.uniform(0.65, 1.12)
                tone = rng.uniform(0.75, 1.28)
                draw_leaf(bx, by, ang, sc, tone)

    img.save(os.path.join(OUT_DIR, "birch_twig.png"), format="PNG")
    print("Saved birch_twig.png")


def make_bush_cluster():
    size = 512
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    rng = random.Random(909)

    for _ in range(90):
        ang = rng.uniform(0, math.tau)
        dist = rng.uniform(15, 195)
        cx = 256 + math.cos(ang) * dist
        cy = 266 + math.sin(ang) * dist * 0.85
        rx = rng.uniform(18, 34)
        ry = rng.uniform(12, 22)
        tone = rng.uniform(0.70, 1.25)
        r = int(max(20, min(80, 42 * tone)))
        g = int(max(45, min(130, 80 * tone)))
        b = int(max(18, min(60, 32 * tone)))
        draw.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(r, g, b, 255))

    # Soft hydrangea cream-white florets on top half
    for _ in range(28):
        cx = 256 + rng.uniform(-110, 110)
        cy = 180 + rng.uniform(-90, 60)
        rad = rng.uniform(9, 17)
        shade = rng.randint(218, 246)
        draw.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=(shade, shade, int(shade * 0.96), 255))

    img.save(os.path.join(OUT_DIR, "bush_cluster.png"), format="PNG")
    print("Saved bush_cluster.png")


if __name__ == "__main__":
    make_spruce_bough()
    make_birch_twig()
    make_bush_cluster()

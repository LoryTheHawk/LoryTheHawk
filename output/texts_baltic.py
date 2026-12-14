"""Text overlays (transparent PNG, 1080x1920) for the Baltic edit."""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, H = 1080, 1920
OUT = sys.argv[1]
EMOJI = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"

def flag(code, h):
    emo = ImageFont.truetype(EMOJI, 109)
    im = Image.new("RGBA", (200, 160), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((0, 0), code, font=emo, embedded_color=True)
    im = im.crop(im.getbbox())
    return im.resize((int(im.width * h / im.height), h), Image.LANCZOS)

# 1) Reference-style title: heavy white sans, soft dark shadow, two centred lines, flags on line 2
def title():
    fp = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
    l1 = "Soviet Baltics"
    size = 20; font = ImageFont.truetype(fp, size)
    while font.getlength(l1) < W * 0.80: size += 2; font = ImageFont.truetype(fp, size)
    asc, _ = font.getmetrics()
    y1 = int(H * 0.425); y2 = y1 + int(size * 1.12)
    fh = int(size * 0.80); flags = [flag(c, fh) for c in ("\U0001F1F1\U0001F1F9", "\U0001F1F1\U0001F1FB", "\U0001F1EA\U0001F1EA")]
    gap = int(size * 0.35); total = sum(f.width for f in flags) + gap * 2
    x1 = (W - font.getlength(l1)) / 2; fx0 = (W - total) // 2; fy = int(y2 + (asc - fh) * 0.62)
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(sh)
    d.text((x1 + 3, y1 + 5), l1, font=font, fill=(0, 0, 0, 235), stroke_width=7, stroke_fill=(0, 0, 0, 235))
    x = fx0
    for f in flags: d.rectangle((x + 3, fy + 5, x + f.width + 3, fy + fh + 5), fill=(0, 0, 0, 150)); x += f.width + gap
    lay = sh.filter(ImageFilter.GaussianBlur(6)); d = ImageDraw.Draw(lay)
    d.text((x1, y1), l1, font=font, fill=(255, 255, 255, 255), stroke_width=2, stroke_fill=(20, 20, 20, 255))
    x = fx0
    for f in flags: lay.alpha_composite(f, (x, fy)); x += f.width + gap
    return lay

# 3) TikTok "Classic" text: white bold sans with a black outline, centred, wrapped
def tiktok(text):
    fp = "/usr/share/fonts/opentype/inter/Inter-Bold.otf"
    size = 62; font = ImageFont.truetype(fp, size); maxw = W * 0.84
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if font.getlength(t) <= maxw: cur = t
        else: lines.append(cur); cur = w
    lines.append(cur)
    lh = int(size * 1.22); y = int(H * 0.36) - lh * len(lines) // 2
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for ln in lines:
        x = (W - font.getlength(ln)) / 2
        d.text((x, y), ln, font=font, fill=(255, 255, 255, 255), stroke_width=6, stroke_fill=(0, 0, 0, 255))
        y += lh
    return lay

title().save(f"{OUT}/text_v1_title.png")
tiktok("Mentre loro sono a Barcellona, Parigi o Londra noi siamo in Lituania, Lettonia ed Estonia "
       "ad ammirare il decadentismo post sovietico").save(f"{OUT}/text_v3_tiktok.png")

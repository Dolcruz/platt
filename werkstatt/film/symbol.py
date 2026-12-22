# Symbol, Startbild und Ensemble aus den durchsichtigen Standbildern zusammensetzen: python3 symbol.py ordner
import math, sys; from PIL import Image, ImageDraw
Q = sys.argv[1]; HIER = __file__.rsplit('/werkstatt', 1)[0] if '/werkstatt' in __file__ else '../..'
def stern(n, gelb, rot, zacken=15, r=.5, i=.36):
    b = Image.new('RGB', (n, n), gelb); d = ImageDraw.Draw(b)
    P = [(n / 2 + n * (r * (.97 + .05 * math.sin(k * 7.3)) if k % 2 == 0 else i) * math.cos(k * math.pi / zacken + .1), n * .52 + n * (r * (.97 + .05 * math.sin(k * 7.3)) if k % 2 == 0 else i) * math.sin(k * math.pi / zacken + .1)) for k in range(zacken * 2)]
    d.polygon(P, fill=rot); return b
k = Image.open(Q + '/sym.png').convert('RGBA'); k = k.crop(k.getbbox()); b = stern(2048, '#f0cf72', '#c8402b'); h = 1900; k = k.resize((int(k.width * h / k.height), h), Image.LANCZOS); b.paste(k, ((2048 - k.width) // 2, 2048 - h - 40), k)
b.resize((512, 512), Image.LANCZOS).save(HIER + '/app/icon.png'); b.resize((512, 512), Image.LANCZOS).save(HIER + '/store/bilder/symbol-512.png'); b.resize((180, 180), Image.LANCZOS).save(HIER + '/store/bilder/symbol-180.png')
l = Image.open(Q + '/logo.png').convert('RGBA'); l = l.crop(l.getbbox()); l.save(HIER + '/store/bilder/schriftzug-durchsichtig.png'); s = Image.new('RGBA', (1024, 512), (0, 0, 0, 0)); l.thumbnail((880, 400), Image.LANCZOS); s.paste(l, ((1024 - l.width) // 2, (512 - l.height) // 2), l); s.save(HIER + '/app/splash.png')
e = Image.open(Q + '/ens.png').convert('RGBA'); g = Image.new('RGB', e.size); d = ImageDraw.Draw(g)
for y in range(e.height): t = y / e.height; d.line([(0, y), (e.width, y)], fill=tuple(int(a + (c - a) * t) for a, c in zip((244, 216, 138), (232, 168, 92))))
g.paste(e, (0, 0), e); g.save(HIER + '/store/bilder/ensemble.jpg', quality=92)

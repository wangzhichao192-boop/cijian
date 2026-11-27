"""Subset locally cached, OFL-licensed Noto fonts for the website's text.

Originals: https://github.com/google/fonts/tree/main/ofl/notoserifsc
           https://github.com/google/fonts/tree/main/ofl/notosanssc
           https://github.com/google/fonts/tree/main/ofl/notoserif
No downloads or paid requests are made by this script.
"""
from pathlib import Path
import sys
import hashlib
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "work/font-python"))
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset

root = Path(__file__).resolve().parents[1]
public = root / "public"
text = "".join(p.read_text() for p in public.rglob("*") if p.suffix in (".js", ".json", ".html", ".css"))
unicodes = set(map(ord, text)) | set(range(0x20, 0x250))
css = []
for original, family, slug in [("NotoSerifSC", "Cijian Serif", "serif"), ("NotoSansSC", "Cijian UI", "ui"), ("NotoSerif", "Cijian Latin", "latin")]:
    source = root / "work/font-source" / (original + ".ttf")
    if not source.exists():
        raise SystemExit("Cache missing: " + str(source))
    # Subset before instancing to avoid processing unused CJK glyphs.
    font = TTFont(source)
    options = subset.Options()
    options.name_IDs = ["*"]
    sub = subset.Subsetter(options=options)
    sub.populate(unicodes=unicodes)
    sub.subset(font)
    for weight in (400, 600):
        axes = {a.axisTag: a.defaultValue for a in font["fvar"].axes}
        axes["wght"] = weight
        instance = instantiateVariableFont(font, axes, inplace=False)
        instance.flavor = "woff2"
        name = f"cijian-{slug}-{weight}.woff2"
        instance.save(public / "fonts" / name)
        version = hashlib.sha256((public / "fonts" / name).read_bytes()).hexdigest()[:12]
        css.append(f"@font-face{{font-family:'{family}';src:url('fonts/{name}?v={version}') format('woff2');font-weight:{weight};font-style:normal;font-display:swap}}")
        print(name, (public / "fonts" / name).stat().st_size)
(public / "fonts.css").write_text("\n".join(css) + "\n")

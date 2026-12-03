"""Lossless WOFF2 packaging: retain all glyphs, metrics and OpenType tables."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "deps"))
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[2]
for name in ("TT-Livret-Display-Light", "TT-Livret-Display-Light-Italic"):
    source = root / "couturebook-assets" / (name + ".ttf")
    target = source.with_suffix(".woff2")
    font = TTFont(source, recalcTimestamp=False)
    font.flavor = "woff2"
    font.save(target)
    restored = TTFont(target)
    assert font.getBestCmap() == restored.getBestCmap()
    assert font["hmtx"].metrics == restored["hmtx"].metrics
    assert font.getGlyphOrder() == restored.getGlyphOrder()
    print(f"{name}: {source.stat().st_size} -> {target.stat().st_size} bytes; glyphs and metrics preserved")

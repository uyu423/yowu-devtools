#!/usr/bin/env python3
"""Cut the two fonts of the site into slices and write src/fonts.css.

Browsers load a slice only when a page has a character of its unicode-range.
Run it by hand, only when the source fonts or the slices change:

    pip install fonttools brotli
    python3 scripts/build-fonts.py <NanumSquareNeo-Variable.woff2> <PretendardVariable.woff2>

The sources are in the git history: apps/web/public/fonts/ in commit 20e6620.

- NanumSquareNeo has all of Hangul, so Pretendard only has what is missing there:
  accented letters, kana and some symbols. Neither has Han characters.
- "hangul-ui" and "latin" have the characters in the texts of the site. One that
  is added to a text later comes from another slice: no need to run this again.
- The Open Font License reserves the names of the fonts for unmodified files.
  The slices have other names inside; the names in the CSS stay.
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

WEB = Path(__file__).resolve().parent.parent
OUT = WEB / 'src/assets/fonts'
OFL_URL = 'https://openfontlicense.org'
HANGUL = range(0xAC00, 0xD7A4)
HANGUL_SLICE = 1000


def used_in_site():
    """Every character in the source of the site, texts of all languages included"""
    files = [f for f in (WEB / 'src').rglob('*.ts*') if '.test.' not in f.name]
    return {ord(c) for f in files for c in f.read_text('utf-8')}


def slices(nanum, pretendard):
    """Yields font, name, characters of the file and unicode-range.

    Where ranges overlap, the browser takes the last rule. So the first slices
    of Hangul can claim a whole block, which keeps the CSS small.
    """
    used = used_in_site()
    hangul = nanum & set(HANGUL)
    ui = hangul & used
    for i in range(0, len(HANGUL), HANGUL_SLICE):
        block = set(HANGUL[i:i + HANGUL_SLICE])
        yield 'nanum', f'hangul-{i // HANGUL_SLICE + 1}', block - ui, block
    basic = {c for c in nanum - hangul if c < 0x250 or 0x2000 <= c < 0x2070 or c in used}
    symbols = nanum - hangul - basic
    yield 'nanum', 'symbols', symbols, symbols
    yield 'nanum', 'hangul-ui', ui, ui
    yield 'nanum', 'latin', basic, basic
    extra = pretendard - nanum
    kana = {c for c in extra if 0x3000 <= c < 0x3100}
    latin = {c for c in extra if c < 0x180 or c in used} - kana
    rest = extra - latin - kana
    yield 'pretendard', 'symbols', rest, rest
    yield 'pretendard', 'kana', kana, kana
    yield 'pretendard', 'latin', latin, latin


def ranges(codes):
    parts, codes = [], sorted(codes)
    start = last = codes[0]
    for code in [*codes[1:], None]:
        if code is not None and code == last + 1:
            last = code
            continue
        parts.append(f'U+{start:X}' if start == last else f'U+{start:X}-{last:X}')
        start = last = code
    return ', '.join(parts)


def rename(font, name):
    table = font['name']
    copyright_ = table.getDebugName(0)
    table.names = []
    for name_id, value in {0: copyright_, 1: name, 2: 'Regular', 4: name,
                           6: name.replace(' ', ''), 13: 'SIL Open Font License 1.1',
                           14: OFL_URL}.items():
        table.setName(value, name_id, 3, 1, 0x409)


def main():
    sources = dict(zip(('nanum', 'pretendard'), sys.argv[1:3], strict=True))
    cmaps = {k: set(TTFont(p).getBestCmap()) for k, p in sources.items()}
    family = {'nanum': ('NanumSquareNeo', '300 900'), 'pretendard': ('Pretendard', '100 900')}
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob('*.woff2'):
        old.unlink()
    css = ['/* Written by scripts/build-fonts.py: do not edit */']
    for key, name, codes, claimed in slices(cmaps['nanum'], cmaps['pretendard']):
        options = subset.Options(flavor='woff2', layout_features=['*'], notdef_outline=True,
                                 name_IDs=['*'], drop_tables=['DSIG'])
        font = subset.load_font(sources[key], options)
        cutter = subset.Subsetter(options)
        cutter.populate(unicodes=codes)
        cutter.subset(font)
        rename(font, f'DevTools {"Sans" if key == "nanum" else "Sans Extra"}')
        file = OUT / f'{key}-{name}.woff2'
        subset.save_font(font, str(file), options)
        print(f'{file.name:32}{len(codes):6} characters {file.stat().st_size / 1000:8.1f} kB')
        css.append(f"""@font-face {{
  font-family: '{family[key][0]}';
  src: url('./assets/fonts/{file.name}') format('woff2');
  font-weight: {family[key][1]};
  font-display: swap;
  unicode-range: {ranges(claimed)};
}}""")
    (WEB / 'src/fonts.css').write_text('\n\n'.join(css) + '\n', 'utf-8')


if __name__ == '__main__':
    main()

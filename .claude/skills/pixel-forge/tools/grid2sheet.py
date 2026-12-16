#!/usr/bin/env python3
"""글자 격자 스프라이트 정의(.sprite.json) -> PNG 스프라이트시트 + Phaser용 JSON.

한 픽셀 = 한 글자. legend가 글자를 팔레트 색으로 바꾼다('.'은 투명).
프레임은 base 격자에서 시작해 ops를 차례로 적용해 만든다.

ops:
  {"shift": [x, y, w, h], "by": [dx, dy]}         영역을 잘라 옮김 (빈 곳은 투명)
  {"paste": "부품이름", "at": [x, y]}               부품 격자를 덮어씀 ('.'은 지움, '_'는 그대로 둠)
  {"set": [[x, y, "글자"], ...]}                    픽셀 몇 개 바꿈

사용: python grid2sheet.py hero.sprite.json -o out_dir [--palette palettes/forge32.hex]
출력: <name>.png (가로로 이어붙인 시트), <name>.json (frameWidth/Height, 애니 정의)
네트워크나 외부 프로그램을 쓰지 않는다.
"""
import argparse
import json
import sys
from pathlib import Path

from PIL import Image


def load_palette(path):
    cols = set()
    for line in Path(path).read_text(encoding='utf-8').splitlines():
        line = line.strip()
        if line.startswith('#') and len(line) == 7:
            cols.add(line.lower())
    return cols


def check_grid(name, rows, w, h):
    if len(rows) != h:
        sys.exit(f'{name}: 줄 수 {len(rows)} != {h}')
    for i, r in enumerate(rows):
        if len(r) != w:
            sys.exit(f'{name}: {i}번째 줄 길이 {len(r)} != {w}')


def apply_ops(grid, ops, parts, w, h):
    g = [list(r) for r in grid]
    for op in ops:
        if 'shift' in op:
            x, y, rw, rh = op['shift']; dx, dy = op['by']
            cut = [[g[yy][xx] for xx in range(x, x + rw)] for yy in range(y, y + rh)]
            for yy in range(y, y + rh):
                for xx in range(x, x + rw):
                    g[yy][xx] = '.'
            for j, row in enumerate(cut):
                for i, ch in enumerate(row):
                    tx, ty = x + i + dx, y + j + dy
                    if ch != '.' and 0 <= tx < w and 0 <= ty < h:
                        g[ty][tx] = ch
        elif 'paste' in op:
            part = parts[op['paste']]; px, py = op['at']
            for j, row in enumerate(part):
                for i, ch in enumerate(row):
                    tx, ty = px + i, py + j
                    if ch != '_' and 0 <= tx < w and 0 <= ty < h:
                        g[ty][tx] = ch
        elif 'set' in op:
            for x, y, ch in op['set']:
                g[y][x] = ch
        else:
            sys.exit(f'모르는 op: {op}')
    return [''.join(r) for r in g]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('spec')
    ap.add_argument('-o', '--out', required=True)
    ap.add_argument('--palette', default=str(Path(__file__).resolve().parent.parent / 'palettes' / 'forge32.hex'))
    a = ap.parse_args()

    spec = json.loads(Path(a.spec).read_text(encoding='utf-8'))
    name, w, h = spec['name'], spec['width'], spec['height']
    legend = {k: v.lower() for k, v in spec['legend'].items()}
    pal = load_palette(a.palette)
    off = sorted({v for v in legend.values() if v not in pal})
    if off:
        sys.exit(f'팔레트 밖 색: {off}')

    check_grid('base', spec['base'], w, h)
    parts = spec.get('parts', {})
    frames = {}
    for fname, ops in spec['frames'].items():
        frames[fname] = apply_ops(spec['base'], ops, parts, w, h)

    order = list(frames)
    sheet = Image.new('RGBA', (w * len(order), h), (0, 0, 0, 0))
    px = sheet.load()
    for fi, fname in enumerate(order):
        for y, row in enumerate(frames[fname]):
            for x, ch in enumerate(row):
                if ch == '.':
                    continue
                if ch not in legend:
                    sys.exit(f'{fname} ({x},{y}): 범례에 없는 글자 {ch!r}')
                c = legend[ch]
                px[fi * w + x, y] = (int(c[1:3], 16), int(c[3:5], 16), int(c[5:7], 16), 255)

    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    sheet.save(out / f'{name}.png')
    anims = {k: {'frames': [order.index(f) for f in v['frames']], 'frameRate': v.get('frameRate', 8), 'repeat': v.get('repeat', -1)}
             for k, v in spec.get('anims', {}).items()}
    meta = {'image': f'{name}.png', 'frameWidth': w, 'frameHeight': h, 'frames': order, 'anims': anims,
            'origin': spec.get('origin', [0.5, 1])}
    (out / f'{name}.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding='utf-8')
    used = {legend[ch] for f in frames.values() for r in f for ch in r if ch != '.'}
    print(f'{name}: {len(order)}프레임 {w}x{h}, 색 {len(used)}개 -> {out / (name + ".png")}')


if __name__ == '__main__':
    main()

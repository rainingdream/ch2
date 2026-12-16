#!/usr/bin/env python3
"""눈으로 확인할 미리보기 한 장: 확대 프레임 / 흑백 명도 / 실루엣 / 실제 배경 위 1배·2배.

사용: python preview.py sheet.png sheet.json -o preview.png [--bg bg/dusk-ground.png] [--scale 8]
"""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageOps

HERE = Path(__file__).resolve().parent.parent


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('png'); ap.add_argument('meta')
    ap.add_argument('-o', '--out', required=True)
    ap.add_argument('--bg', default=str(HERE / 'bg' / 'dusk-ground.png'))
    ap.add_argument('--scale', type=int, default=8)
    o = ap.parse_args()
    meta = json.loads(Path(o.meta).read_text(encoding='utf-8'))
    fw, fh, s = meta['frameWidth'], meta['frameHeight'], o.scale
    sheet = Image.open(o.png).convert('RGBA')
    n = sheet.width // fw
    frames = [sheet.crop((i * fw, 0, (i + 1) * fw, fh)) for i in range(n)]
    pad = 2 * s
    cw = n * (fw * s + pad) + pad
    bg = Image.open(o.bg).convert('RGBA')
    bgs = bg.resize((bg.width * 3, bg.height * 3), Image.NEAREST)
    H = (fh * s + pad) * 3 + pad + bgs.height + pad
    out = Image.new('RGBA', (max(cw, bgs.width + pad * 2), H), (42, 27, 38, 255))
    for i, f in enumerate(frames):
        x = pad + i * (fw * s + pad)
        big = f.resize((fw * s, fh * s), Image.NEAREST)
        panel = Image.new('RGBA', big.size, (232, 182, 198, 255)); panel.alpha_composite(big)
        out.paste(panel, (x, pad))
        gray = ImageOps.grayscale(f.convert('RGB')).convert('RGBA'); gray.putalpha(f.getchannel('A'))
        gpanel = Image.new('RGBA', big.size, (200, 200, 200, 255)); gpanel.alpha_composite(gray.resize(big.size, Image.NEAREST))
        out.paste(gpanel, (x, pad + fh * s + pad))
        sil = Image.new('RGBA', f.size, (20, 16, 32, 255)); sil.putalpha(f.getchannel('A'))
        spanel = Image.new('RGBA', big.size, (248, 221, 214, 255)); spanel.alpha_composite(sil.resize(big.size, Image.NEAREST))
        out.paste(spanel, (x, pad + (fh * s + pad) * 2))
    # 실제 배경 위: 1배로 합성한 뒤 3배로 키워서 게임 속 크기 느낌을 본다
    scene = bg.copy()
    ground = scene.height - 32  # 배경 조각에서 땅 높이
    for k, f in enumerate(frames[:4]):
        scene.alpha_composite(f, (10 + k * (fw + 6), ground - fh + 1))
    out.paste(scene.resize((scene.width * 3, scene.height * 3), Image.NEAREST), (pad, (fh * s + pad) * 3 + pad))
    out.save(o.out)
    print(f'미리보기 -> {o.out} (위부터: 확대, 흑백 명도, 실루엣, 게임 배경 위 실제 크기x3)')


if __name__ == '__main__':
    main()

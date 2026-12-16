#!/usr/bin/env python3
"""스프라이트시트 품질 검사 -> 10줄 안팎 요약.

qc_core(MIT, 외톨이/겹선/베개명암/색조이동/실루엣)를 프레임마다 돌리고,
절제된 화풍용 추가 검사를 더한다:
  - 프레임당 색 수 (기본 상한 12)
  - 명도 대비: 흑백으로 바꿨을 때 가장 어두운 덩어리와 밝은 포인트의 차이
  - 포인트 색 비율: 가장 밝고 채도 높은 색이 차지하는 면적 (작을수록 절제)
  - 외곽선 비율: 가장 어두운 색이 테두리를 둘러싼 비율 (높으면 스티커 느낌)
  - 프레임 간 무게중심 흔들림

사용: python qc.py sheet.png sheet.json [--cap 12]
"""
import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import qc_core  # noqa: E402


def lum(rgb):
    return 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]


def frame_extra(arr):
    a = arr[..., 3] > 0
    rgb = arr[..., :3].astype(float)
    cols = {tuple(c) for c in arr[a][:, :3]}
    L = lum(rgb)
    lv = L[a]
    contrast = float(np.percentile(lv, 95) - np.percentile(lv, 5)) / 255 if lv.size else 0
    mx = rgb.max(-1); mn = rgb.min(-1)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    accent = a & (sat > 0.45) & (L > 150)
    # 테두리 픽셀 중 가장 어두운 색인 비율
    pad = np.pad(a, 1)
    edge = a & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    darkest = lv.min() if lv.size else 0
    outline = float((edge & (L <= darkest + 4)).sum()) / max(1, edge.sum())
    ys, xs = np.nonzero(a)
    com = (float(xs.mean()), float(ys.mean())) if xs.size else (0, 0)
    return {'colors': len(cols), 'contrast': contrast, 'accent': float(accent.sum()) / max(1, a.sum()), 'outline': outline, 'com': com}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('png'); ap.add_argument('meta')
    ap.add_argument('--cap', type=int, default=12)
    o = ap.parse_args()
    meta = json.loads(Path(o.meta).read_text(encoding='utf-8'))
    fw, fh = meta['frameWidth'], meta['frameHeight']
    sheet = np.array(Image.open(o.png).convert('RGBA'))
    n = sheet.shape[1] // fw
    rows = []
    tmp = Path(o.png).with_suffix('.qc-frame.png')
    for i in range(n):
        arr = sheet[:, i * fw:(i + 1) * fw]
        Image.fromarray(arr).save(tmp)
        core = qc_core.evaluate_image(str(tmp), palette_cap=o.cap)
        rows.append((meta['frames'][i], core, frame_extra(arr)))
    tmp.unlink(missing_ok=True)

    def g(core, key, field='count'):
        v = core.get('findings', {}).get(key, {})
        return v.get(field, v.get('detected', 0)) if isinstance(v, dict) else 0

    worst = min(r[1]['summary']['score'] if 'summary' in r[1] else r[1].get('score', 0) for r in rows)
    print(f'프레임 {n}개, 최저 점수 {worst}/100 (80 이상 통과)')
    for name, core, ex in rows:
        sc = core['summary']['score'] if 'summary' in core else core.get('score', 0)
        print(f'  {name:10s} 점수 {sc:3d} | 색 {ex["colors"]:2d} | 명도대비 {ex["contrast"]:.2f} | 포인트 {ex["accent"]*100:4.1f}% | 외곽선 {ex["outline"]*100:3.0f}%'
              f' | 외톨이 {g(core, "orphans")} 겹선 {g(core, "doublies")} 베개 {int(bool(g(core, "pillow_shading", "detected")))}')
    # 애니메이션 무게중심 흔들림
    for anim, d in meta.get('anims', {}).items():
        cs = [rows[i][2]['com'] for i in d['frames']]
        jit = max(abs(a[0] - b[0]) + abs(a[1] - b[1]) for a, b in zip(cs, cs[1:] + cs[:1])) if len(cs) > 1 else 0
        print(f'  애니 {anim}: 무게중심 최대 이동 {jit:.1f}px' + (' (튐 주의)' if jit > 2.5 else ''))
    tips = []
    if any(r[2]['colors'] > o.cap for r in rows): tips.append(f'색이 {o.cap}개를 넘음')
    if any(r[2]['outline'] > 0.6 for r in rows): tips.append('외곽선이 테두리 대부분을 감쌈: 빛 쪽 선을 빼기')
    if any(r[2]['accent'] > 0.15 for r in rows): tips.append('포인트 색이 너무 넓음: 한두 군데로 줄이기')
    if any(r[2]['contrast'] < 0.45 for r in rows): tips.append('명도 대비가 약함: 흑백에서 형태가 흐려짐')
    print('  조언: ' + ('; '.join(tips) if tips else '없음'))


if __name__ == '__main__':
    main()

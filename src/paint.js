// 붓질 느낌 도트 배경 렌더러
// 노이즈로 형태와 질감을 만들고, 정해진 색 램프로 깎아(4x4 베이어 디더링) 손으로 찍은 듯한 도트를 만든다.
// 배경에는 외곽선을 쓰지 않고, 그림자 쪽은 보라/남색, 빛 쪽은 복숭아/노랑으로 색조를 옮긴다.

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

const toABGR = (hex) => {
  const c = typeof hex === 'string' ? parseInt(hex.slice(1), 16) : hex;
  return ((255 << 24) | ((c & 255) << 16) | (((c >> 8) & 255) << 8) | ((c >> 16) & 255)) >>> 0;
};

// ---------- 노이즈 ----------
function hash(x, y, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function vnoise(x, y, seed) {
  const xi = Math.floor(x); const yi = Math.floor(y);
  const xf = x - xi; const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf); const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, seed); const b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed); const d = hash(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, seed, oct = 4) {
  let s = 0; let a = 0.5; let f = 1; let n = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, seed + i * 17); n += a; a *= 0.5; f *= 2; }
  return s / n;
}
function ridged(x, seed, oct = 4) {
  let s = 0; let a = 0.5; let f = 1; let n = 0;
  for (let i = 0; i < oct; i++) { s += a * (1 - Math.abs(vnoise(x * f, 0.5, seed + i * 31) * 2 - 1)); n += a; a *= 0.5; f *= 2; }
  return s / n;
}
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// ---------- 레이어 (투명 배경의 픽셀 버퍼) ----------
export class Layer {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  set(x, y, col) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.d[y * this.w + x] = col;
  }
  ramp(x, y, ramp, v) {
    const n = ramp.length;
    let i = Math.floor(clamp01(v) * (n - 1) + BAYER[(y & 3) * 4 + (x & 3)]);
    if (i < 0) i = 0; if (i >= n) i = n - 1;
    this.set(x, y, ramp[i]);
  }
  dither(x, y, col, p) { if (p > BAYER[(y & 3) * 4 + (x & 3)]) this.set(x, y, col); }
  rect(x, y, w, h, col) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, col); }
  toCanvas() {
    const c = document.createElement('canvas');
    c.width = this.w; c.height = this.h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(this.w, this.h);
    new Uint32Array(img.data.buffer).set(this.d);
    ctx.putImageData(img, 0, 0);
    return c;
  }
}

// ---------- 화풍 시안 ----------
const RAW_STYLES = {
  dusk: {
    name: 'A. 분홍 노을 수채화',
    sky: ['#c88db2', '#d39abb', '#dea8c3', '#e7b6c9', '#eec4cd', '#f4d1d1', '#f8ddd6'],
    cloud: ['#b588ab', '#c799b9', '#d8acc5', '#e8c0cf', '#f4d6db', '#fcece8'],
    light: [0.8, -0.6], sun: { x: 520, y: 108, r: 13, core: '#fff6ec', glow: '#fae2dc' },
    mtFar: ['#b597c3', '#c0a3c9', '#cbb0cf', '#d6bdd5'],
    mtNear: ['#8f71a3', '#9d80ae', '#ad90b9', '#bea2c4'],
    hillFar: ['#8a7798', '#9887a4', '#a898b1', '#b9a9be'],
    hillNear: ['#5c6f66', '#6a7f72', '#7c917f', '#91a58f', '#a9b9a0'],
    foliage: ['#4f5f55', '#5f7262', '#72876f', '#8a9e7e', '#a5b690'],
    blossom: ['#a46a8f', '#bd80a3', '#d398b6', '#e6b1c8', '#f4cdd9', '#fde6ec'],
    grass: ['#3c5649', '#4b6a52', '#5d7f5c', '#749668', '#91ad79'],
    soil: ['#2b2030', '#36293a', '#433345', '#524052'],
    wood: ['#47303c', '#5a3e48', '#704f55', '#886566'],
    wall: ['#b3a1a8', '#c6b4b6', '#d8c7c3', '#e8dacf'],
    roof: ['#5f3a55', '#734763', '#875571', '#9c6681'],
    win: '#ffd9a8', stone: ['#6e6478', '#857a8c', '#9d93a2'],
  },
  golden: {
    name: 'B. 황금빛 늦은 오후',
    sky: ['#d98d5c', '#e39d66', '#ebad72', '#f0bd81', '#f4cb93', '#f7d8a6', '#f9e3ba'],
    cloud: ['#c27f5a', '#d6956a', '#e6ab7c', '#f1c191', '#f8d8ae', '#fff0d4'],
    light: [0.9, -0.4], sun: { x: 540, y: 118, r: 15, core: '#fffbe8', glow: '#fde9bf' },
    mtFar: ['#b98a79', '#c69886', '#d2a794', '#ddb7a3'],
    mtNear: ['#8b6a63', '#9a786e', '#ab887a', '#bd9988'],
    hillFar: ['#8e8768', '#9d9573', '#ada480', '#bdb48e'],
    hillNear: ['#56693b', '#677c44', '#7b914f', '#93a75c', '#afbf6e'],
    foliage: ['#475a30', '#586e38', '#6d8442', '#869c4f', '#a3b562'],
    blossom: ['#7f3627', '#a0482c', '#c05f32', '#d97d3d', '#ec9f4f', '#f8c56d'],
    grass: ['#3a5229', '#4b6830', '#5f8038', '#789a44', '#97b553'],
    soil: ['#30221b', '#3f2d22', '#4f3a2b', '#614a36'],
    wood: ['#47301f', '#5d4029', '#765435', '#916b44'],
    wall: ['#bf9f82', '#d2b493', '#e2c7a6', '#efd9ba'],
    roof: ['#643526', '#7a432e', '#915237', '#a86442'],
    win: '#ffe4a6', stone: ['#7a6a5c', '#93826f', '#ad9c86'],
    rays: '#fff1c8',
  },
  blue: {
    name: 'C. 푸른 황혼',
    sky: ['#1c2045', '#252c55', '#303a66', '#3e4a78', '#515d8a', '#68719a', '#8686a9'],
    cloud: ['#272c52', '#343a63', '#444b74', '#585e86', '#717599', '#8f8fae'],
    light: [-0.7, -0.7], moon: { x: 470, y: 34, r: 11 },
    mtFar: ['#3d4673', '#47517d', '#525d87', '#5e6990'],
    mtNear: ['#2b335e', '#333c68', '#3c4672', '#46507b'],
    hillFar: ['#2b3759', '#334063', '#3c4a6c', '#465475'],
    hillNear: ['#1c2b41', '#22344b', '#2a3e55', '#33495f', '#3e5568'],
    foliage: ['#18253a', '#1f2e44', '#27384f', '#31435a', '#3d5066'],
    blossom: ['#3f3f6e', '#4d4b7d', '#5d598d', '#706a9e', '#887fb2', '#a69ac6'],
    grass: ['#132131', '#192a3b', '#213446', '#2b4052', '#384e60'],
    soil: ['#0d101c', '#141826', '#1b2031', '#24293b'],
    wood: ['#1c1b2c', '#252336', '#2f2c42', '#3b374f'],
    wall: ['#474b6b', '#535777', '#606484', '#6e7191'],
    roof: ['#272240', '#302a4a', '#3a3355', '#453e61'],
    win: '#ffc46e', stone: ['#2c3247', '#373e54', '#444b62'],
    stars: true, fireflies: true, glow: true,
  },
};

export const STYLES = Object.fromEntries(Object.entries(RAW_STYLES).map(([k, s]) => {
  const out = { ...s };
  Object.entries(s).forEach(([key, val]) => {
    if (Array.isArray(val) && typeof val[0] === 'string') out[key] = val.map(toABGR);
  });
  out.winC = toABGR(s.win);
  return [k, out];
}));

// ---------- 그리는 함수들 ----------
// 노이즈로 경계가 흐트러진 덩어리(구름, 나뭇잎)를 빛 방향으로 명암 처리
function blob(L, S, ramp, cx, cy, rx, ry, seed, { freq = 0.035, rough = 1.1, flat = 2.2, contrast = 1.6, base = 0.42 } = {}) {
  const [lx, ly] = S.light;
  const dens = (x, y) => {
    const dx = (x - cx) / rx; const dy = (y - cy) / ry;
    const s = 1 - (dx * dx + (dy > 0 ? dy * dy * flat : dy * dy));
    return s * 1.1 + (fbm(x * freq, y * freq * 1.6, seed, 3) - 0.5) * rough;
  };
  const x0 = Math.floor(cx - rx * 1.3); const x1 = Math.ceil(cx + rx * 1.3);
  const y0 = Math.floor(cy - ry * 1.4); const y1 = Math.ceil(cy + ry * 1.1);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const d = dens(x, y);
      if (d <= 0.12) continue;
      const lit = d - dens(x + lx * 4, y + ly * 4);
      const under = Math.max(0, (y - cy) / ry);
      L.ramp(x, y, ramp, base + lit * contrast + Math.min(d, 0.5) * 0.35 - under * 0.4);
    }
  }
}

function drawSky(L, S) {
  const { w, h } = L;
  for (let y = 0; y < h; y++) {
    const v = clamp01(y / (h * 0.82));
    for (let x = 0; x < w; x++) L.ramp(x, y, S.sky, v);
  }
  if (S.stars) {
    for (let i = 0; i < 160; i++) {
      const x = Math.floor(hash(i, 1, 9) * w); const y = Math.floor(hash(i, 2, 9) * h * 0.55);
      L.set(x, y, toABGR(hash(i, 3, 9) > 0.8 ? '#e8e6ff' : '#9aa0d0'));
    }
  }
  if (S.sun) {
    const { x: sx, y: sy, r } = S.sun;
    const core = toABGR(S.sun.core); const glow = toABGR(S.sun.glow);
    for (let y = sy - r * 4; y < sy + r * 4; y++) {
      for (let x = sx - r * 4; x < sx + r * 4; x++) {
        const d = Math.hypot(x - sx, y - sy);
        if (d < r) L.set(x, y, core);
        else if (d < r * 3.5) L.dither(x, y, glow, (1 - (d - r) / (r * 2.5)) * 0.85);
      }
    }
  }
  if (S.moon) {
    const { x: mx, y: my, r } = S.moon;
    const lightC = toABGR('#e9e4f2'); const shade = toABGR('#c6c0d8'); const halo = toABGR('#4d5785');
    for (let y = my - r * 4; y < my + r * 4; y++) {
      for (let x = mx - r * 4; x < mx + r * 4; x++) {
        const d = Math.hypot(x - mx, y - my);
        if (d < r) L.set(x, y, (fbm(x * 0.25, y * 0.25, 5, 2) > 0.58 || x - mx > r * 0.45) ? shade : lightC);
        else if (d < r * 2.6) L.dither(x, y, halo, (1 - (d - r) / (r * 1.6)) * 0.55);
      }
    }
  }
}

function drawClouds(L, S) {
  // 레이어 폭 전체에 구름을 흩뿌린다
  let x = 70; let i = 0;
  while (x < L.w - 40) {
    const rx = 50 + Math.floor(hash(i, 1, 77) * 60);
    const ry = 14 + Math.floor(hash(i, 2, 77) * 16);
    const cy = 40 + Math.floor(hash(i, 3, 77) * 80);
    blob(L, S, S.cloud, x, cy, rx, ry, 11 + i * 12);
    x += rx * 2 + 20 + Math.floor(hash(i, 4, 77) * 60);
    i++;
  }
}

function drawRange(L, S, ramp, base, amp, freq, seed, lightK = 0.12) {
  const { w, h } = L;
  const ridge = (x) => base - amp * Math.pow(ridged(x * freq, seed), 1.4);
  const lsign = Math.sign(S.light[0]) || 1;
  for (let x = 0; x < w; x++) {
    const top = Math.round(ridge(x));
    const slope = ridge(x + 2) - ridge(x - 2);
    for (let y = top; y < h; y++) {
      const depth = (y - top) / (base - top + 50);
      const facet = fbm(x * 0.05, y * 0.09, seed + 3, 3) - 0.5;
      const gully = fbm(x * 0.12, y * 0.04, seed + 7, 2) - 0.5;
      const rim = y - top < 2 && slope * lsign > 0 ? 0.35 : 0;
      const v = 0.55 + slope * lightK * lsign + facet * 0.8 + gully * 0.18 - depth * 0.45 + rim;
      L.ramp(x, y, ramp, v);
    }
  }
}

function drawHills(L, S, ramp, base, amp, seed, bumpScale) {
  const { w, h } = L;
  const [lx] = S.light;
  const topY = (x) => base - amp * fbm(x * 0.008, 0, seed, 3) - Math.max(0, fbm(x * 0.07, 3, seed + 1, 3) - 0.45) * bumpScale;
  for (let x = 0; x < w; x++) {
    const top = Math.round(topY(x));
    const slope = topY(x + 1) - topY(x - 1);
    for (let y = top; y < h; y++) {
      const edge = Math.max(0, 1 - (y - top) / 5);
      const tex = fbm(x * 0.11, y * 0.11, seed + 5, 3) - 0.5;
      const v = 0.45 + tex * 0.9 + edge * (0.25 + slope * lx * 0.2) - (y - top) / 60;
      L.ramp(x, y, ramp, v);
    }
  }
}

function drawTree(L, S, cx, ground, seed) {
  const wood = S.wood;
  const [lx] = S.light;
  // 줄기: 아래가 넓고 살짝 휜 형태
  for (let y = ground - 70; y <= ground; y++) {
    const t = (y - (ground - 70)) / 70;
    const half = 3 + t * t * 5;
    const bend = Math.sin(t * 2.4) * 4;
    for (let x = Math.round(cx + bend - half); x <= Math.round(cx + bend + half); x++) {
      const side = (x - (cx + bend)) / half;
      const bark = fbm(x * 0.4, y * 0.08, seed, 2) - 0.5;
      L.ramp(x, y, wood, 0.45 + side * lx * 0.45 + bark * 0.8);
    }
  }
  // 가지
  [[-1, 0.55, 26], [1, 0.4, 24], [-1, 0.25, 16]].forEach(([dir, at, len], i) => {
    const sy = ground - 70 + at * 30;
    for (let k = 0; k < len; k++) {
      const x = cx + dir * k; const y = sy - k * 0.8 - Math.sin(k / len * 3) * 2;
      L.ramp(x, y, wood, 0.35 + i * 0.1); L.ramp(x, y + 1, wood, 0.2);
    }
  });
  // 잎 덩어리
  const clusters = [[cx - 26, ground - 92, 26, 18], [cx + 4, ground - 104, 32, 22], [cx + 30, ground - 88, 24, 16], [cx - 8, ground - 80, 28, 14], [cx - 44, ground - 76, 14, 9], [cx + 48, ground - 74, 14, 9]];
  clusters.forEach(([x, y, rx, ry], i) => blob(L, S, S.blossom, x, y, rx, ry, seed + i * 13, { freq: 0.1, rough: 1.0, flat: 1.6, contrast: 1.9, base: 0.48 }));
}

function drawBush(L, S, cx, ground, rx, seed) {
  blob(L, S, S.foliage, cx, ground - rx * 0.45, rx, rx * 0.55, seed, { freq: 0.14, rough: 1.2, flat: 3.5, contrast: 1.8, base: 0.45 });
}

function drawHouse(L, S, x, ground, glowL) {
  const wallTop = ground - 40; const w = 84;
  const [lx] = S.light;
  // 굴뚝
  for (let y = wallTop - 40; y < wallTop; y++) for (let i = 0; i < 9; i++) L.ramp(x + 62 + i, y, S.wood, 0.35 + (lx > 0 ? i / 9 : 1 - i / 9) * 0.3 + ((y % 5 === 0) ? -0.25 : 0));
  // 벽 (회벽 질감 + 나무 기둥)
  for (let y = wallTop; y < ground; y++) {
    for (let i = 0; i < w; i++) {
      const grain = fbm((x + i) * 0.2, y * 0.2, 41, 2) - 0.5;
      const sideShade = lx > 0 ? i / w : 1 - i / w;
      L.ramp(x + i, y, S.wall, 0.35 + sideShade * 0.4 + grain * 0.5 - (y - wallTop) / 90);
    }
  }
  [0, 28, 56, 82].forEach((bx) => { for (let y = wallTop; y < ground; y++) { L.ramp(x + bx, y, S.wood, 0.2); L.ramp(x + bx + 1, y, S.wood, 0.45); } });
  for (let i = 0; i < w; i++) { L.ramp(x + i, wallTop + 16, S.wood, 0.3); L.ramp(x + i, wallTop, S.wood, 0.15); }
  // 창문
  [[x + 8, wallTop + 20], [x + 64, wallTop + 20]].forEach(([wx, wy]) => {
    L.rect(wx - 1, wy - 1, 14, 13, S.wood[0]);
    L.rect(wx, wy, 12, 11, S.winC);
    L.rect(wx + 5, wy, 2, 11, S.wood[1]); L.rect(wx, wy + 5, 12, 1, S.wood[1]);
    if (glowL) {
      for (let y = wy - 22; y < wy + 34; y++) {
        for (let xx = wx - 22; xx < wx + 34; xx++) {
          const d = Math.hypot(xx - (wx + 6), (y - (wy + 5)) * 1.2);
          if (d > 8) glowL.dither(xx, y, S.winC, (1 - d / 28) * 0.55);
        }
      }
    }
  });
  // 문
  for (let y = wallTop + 18; y < ground; y++) for (let i = 0; i < 14; i++) L.ramp(x + 35 + i, y, S.wood, 0.3 + (i % 5 === 0 ? -0.2 : 0.15) + (fbm(i, y * 0.2, 7, 2) - 0.5) * 0.3);
  // 지붕
  const peak = wallTop - 34; const rx0 = x - 10; const rx1 = x + w + 10; const mid = (rx0 + rx1) / 2;
  for (let y = peak; y <= wallTop + 2; y++) {
    const hw = (y - peak) / (wallTop + 2 - peak) * (mid - rx0);
    for (let xx = Math.round(mid - hw); xx <= Math.round(mid + hw); xx++) {
      const sideShade = (xx < mid) === (lx < 0) ? 0.3 : 0;
      const row = (y - peak) % 6 === 0 ? -0.3 : 0;
      const tile = (Math.floor((xx + ((Math.floor((y - peak) / 6) % 2) * 4)) / 8) % 2) * 0.06;
      L.ramp(xx, y, S.roof, 0.4 + sideShade + row + tile + (fbm(xx * 0.3, y * 0.3, 77, 2) - 0.5) * 0.4);
    }
  }
  for (let xx = rx0 - 2; xx <= rx1 + 2; xx++) { L.ramp(xx, wallTop + 3, S.roof, 0.05); L.ramp(xx, wallTop + 4, S.wood, 0.1); }
}

function drawFence(L, S, x0, x1, ground) {
  for (let x = x0; x < x1; x++) {
    L.ramp(x, ground - 13, S.wood, 0.7); L.ramp(x, ground - 12, S.wood, 0.4);
    L.ramp(x, ground - 6, S.wood, 0.7); L.ramp(x, ground - 5, S.wood, 0.4);
  }
  for (let x = x0 + 3; x < x1; x += 14) {
    const hgt = 18 + Math.round(hash(x, 4, 3) * 3);
    for (let y = ground - hgt; y < ground; y++) { L.ramp(x, y, S.wood, 0.75); L.ramp(x + 1, y, S.wood, 0.5); L.ramp(x + 2, y, S.wood, 0.2); }
  }
}

function drawGround(L, S, ground) {
  const { w, h } = L;
  for (let x = 0; x < w; x++) {
    const top = ground - Math.round(fbm(x * 0.15, 1, 21, 2) * 3);
    for (let y = top; y < h; y++) {
      const dy = y - top;
      const gd = 11 + Math.round(fbm(x * 0.2, 9, 27, 2) * 5);
      if (dy < gd) {
        const tex = fbm(x * 0.3, y * 0.5, 23, 2) - 0.5;
        L.ramp(x, y, S.grass, 0.85 - (dy / gd) * 0.75 + tex * 0.6);
      } else {
        const tex = fbm(x * 0.12, y * 0.12, 25, 3) - 0.5;
        L.ramp(x, y, S.soil, 0.55 + tex * 0.8 - (dy - gd) / 30);
      }
    }
    // 풀 끝이 흙 위로 늘어진 부분
    if (hash(x, 5, 1) > 0.55) for (let k = 0; k < 1 + Math.floor(hash(x, 6, 1) * 5); k++) L.ramp(x, top + 13 + k, S.grass, 0.1);
  }
  // 돌과 뿌리
  for (let i = 0; i < 10; i++) {
    const sx = Math.floor(hash(i, 7, 2) * w); const sy = ground + 18 + Math.floor(hash(i, 8, 2) * Math.max(1, h - ground - 22));
    const r = 1 + Math.floor(hash(i, 9, 2) * 3);
    for (let y = -r; y <= r; y++) for (let x = -r - 1; x <= r + 1; x++) if (x * x * 0.6 + y * y <= r * r) L.ramp(sx + x, sy + y, S.stone, 0.5 - y / (r + 1) * 0.5);
  }
}

// 캐릭터 앞을 가리는 풀잎 (따로 그려 맨 앞에 깐다)
function drawFrontGrass(L, S, ground) {
  for (let x = 0; x < L.w; x += 2) {
    if (hash(x, 11, 4) < 0.45) continue;
    const hgt = 3 + Math.floor(hash(x, 12, 4) * 8);
    const lean = hash(x, 13, 4) > 0.5 ? 1 : -1;
    for (let k = 0; k < hgt; k++) {
      const xx = x + (k > hgt * 0.6 ? lean : 0);
      L.ramp(xx, ground + 4 - k, S.grass, 0.25 + (k / hgt) * 0.75);
    }
  }
  // 작은 들꽃
  const flowers = S.stars ? ['#b6b4e8', '#8fb8d8'] : ['#fff3ea', '#f7d36a', '#f0a8c4'];
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(hash(i, 14, 4) * L.w); const y = ground - Math.floor(hash(i, 15, 4) * 5);
    L.set(x, y, toABGR(flowers[i % flowers.length]));
  }
}

function drawRays(L, S, ground) {
  const { x: sx, y: sy } = S.sun;
  const col = toABGR(S.rays);
  for (let y = 0; y < ground; y++) {
    for (let x = 0; x < sx + 40; x++) {
      const ang = Math.atan2(y - sy, x - sx);
      const band = fbm(ang * 9, 0.3, 91, 2);
      const d = Math.hypot(x - sx, y - sy);
      if (band > 0.55) L.dither(x, y, col, (band - 0.55) * 3 * Math.max(0, 1 - d / 520));
    }
  }
}

// 기본 배치 (640폭 한 화면)
export const DEFAULT_PROPS = [
  ['fence', 20, 230], ['bush', 60, 22, 501], ['bush', 250, 16, 511], ['house', 290],
  ['tree', 515, 601], ['bush', 590, 20, 521], ['fence', 560, 640],
];

// 패럴랙스 비율 (0이면 화면에 고정)
export const PARALLAX = { sky: 0, rays: 0, clouds: 0.2, far: 0.12, near: 0.25, hills: 0.45, hills2: 0.7 };

// 한 장면을 레이어별 캔버스로 그린다. worldW가 화면보다 넓으면 먼 레이어는 패럴랙스 비율만큼만 넓게 그린다.
export function paintScene(styleKey, { W, H, ground, worldW = W, props = DEFAULT_PROPS }) {
  const S = STYLES[styleKey];
  const widthFor = (sf) => Math.ceil(W + (worldW - W) * sf) + 8;
  const sky = new Layer(W, H); drawSky(sky, S);
  const clouds = new Layer(widthFor(PARALLAX.clouds) + 200, H); drawClouds(clouds, S);
  const far = new Layer(widthFor(PARALLAX.far), H); drawRange(far, S, S.mtFar, 200, 110, 0.006, 101, 0.08);
  const near = new Layer(widthFor(PARALLAX.near), H); drawRange(near, S, S.mtNear, 222, 80, 0.009, 203, 0.12);
  const hills = new Layer(widthFor(PARALLAX.hills), H); drawHills(hills, S, S.hillFar, 222, 18, 301, 22);
  const hills2 = new Layer(widthFor(PARALLAX.hills2), H); drawHills(hills2, S, S.hillNear, 238, 12, 401, 26);
  const glow = S.glow ? new Layer(worldW, H) : null;
  const propsL = new Layer(worldW, H);
  props.forEach(([kind, a, b, c]) => {
    if (kind === 'fence') drawFence(propsL, S, a, b, ground);
    else if (kind === 'bush') drawBush(propsL, S, a, ground, b, c);
    else if (kind === 'house') drawHouse(propsL, S, a, ground, glow);
    else if (kind === 'tree') drawTree(propsL, S, a, ground, b);
  });
  const groundL = new Layer(worldW, H); drawGround(groundL, S, ground);
  const front = new Layer(worldW, H); drawFrontGrass(front, S, ground);
  const rays = S.rays ? new Layer(W, H) : null;
  if (rays) drawRays(rays, S, ground - 2);
  return { S, layers: { sky, clouds, far, near, hills, hills2, props: propsL, glow, ground: groundL, front, rays } };
}

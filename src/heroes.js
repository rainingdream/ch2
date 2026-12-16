// 32px급 오리지널 주인공 후보 3종 (도트 생성기)
// 원칙: 큰 실루엣 하나(후드/점퍼/코트), 2차 움직임(망토·머리·끈), 적은 색 수, 오른쪽 역광(림 라이트), 색조가 옮겨가는 명암

import { PB } from './sprites.js';

const OUT = 0x1c1428;

// ---------- 그리기 도우미 ----------
function ellipse(p, cx, cy, rx, ry, c) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx; const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1.0) p.px(x, y, c);
    }
  }
}
function poly(p, pts, c) {
  const ys = pts.map((q) => q[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    const yc = y + 0.5; const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i]; const [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= yc && y1 > yc) || (y1 <= yc && y0 > yc)) xs.push(x0 + (yc - y0) / (y1 - y0) * (x1 - x0));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) p.px(x, y, c);
  }
}
// 이미 칠해진 픽셀 중 해당 색만 다른 색으로 (명암 덧칠용)
function recolor(p, test, from, to) {
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.get(x, y) === from && test(x, y)) p.px(x, y, to);
}
// 오른쪽 가장자리(빛 받는 쪽) 1px 림 라이트
function rim(p, colors, rimC) {
  for (let y = 0; y < p.h; y++) {
    for (let x = p.w - 1; x >= 0; x--) {
      const c = p.get(x, y);
      if (c === -1) continue;
      if (colors.includes(c)) p.px(x, y, rimC);
      break;
    }
  }
}
function legs(p, C, [bdx, fdx, bl, fl], top, foot) {
  // 뒷다리(어둡게) -> 앞다리
  p.rect(12 + bdx, top, 2, foot - top - 2 - bl, C.pantsD);
  p.rect(11 + bdx, foot - 2 - bl, 3, 2, C.bootsD ?? C.boots);
  p.rect(17 + fdx, top, 2, foot - top - 2 - fl, C.pants);
  p.rect(17 + fdx, foot - 2 - fl, 3, 2, C.boots);
  p.px(19 + fdx, foot - 2 - fl, C.bootsL ?? C.boots);
}

// 걷기 6프레임: [뒷다리 x, 앞다리 x, 뒷다리 들림, 앞다리 들림], 몸 들썩임
export const WALK = [
  { l: [-2, 2, 0, 0], bob: 0 }, { l: [-1, 1, 0, 1], bob: 1 }, { l: [1, -1, 1, 0], bob: 0 },
  { l: [2, -2, 0, 0], bob: 0 }, { l: [1, -1, 1, 0], bob: 1 }, { l: [-1, 1, 0, 1], bob: 0 },
];
const STAND = [0, 0, 0, 0];

// ---------- 1. 등불지기 ----------
const KEEPER = {
  cloakD: 0x1d3f4a, cloak: 0x2c6466, cloakL: 0x4a8f84, rimC: 0xa8dcbc,
  face: 0x0d0b15, eye: 0xffd27a, cream: 0xeadcc0, creamD: 0xb7a28a,
  pants: 0x2e2840, pantsD: 0x221d31, boots: 0x3a2a2e, bootsD: 0x2a1f24, bootsL: 0x5c4246,
  staff: 0x6b4a3a, staffL: 0x93694c, paper: 0xffbf63, paperL: 0xfff0b8, paperD: 0xd9873a, frame: 0x2e2228,
};
export function keeper({ bob = 0, hem = 0, tail = 0, swing = 0, blink = false, l = STAND, staffX = 0 } = {}) {
  const C = KEEPER; const p = new PB(36, 42); const u = bob; const foot = 41;
  legs(p, C, l, 31, foot);
  // 망토
  const hemPts = [[11, 15 + u], [21, 15 + u], [24 + hem, 33], [21, 34], [17 + hem, 32], [13, 34], [8 + hem, 33], [9, 24 + u]];
  poly(p, hemPts, C.cloak);
  poly(p, [[11, 15 + u], [14, 15 + u], [12 + hem, 33], [8 + hem, 33], [9, 24 + u]], C.cloakD);
  poly(p, [[19, 16 + u], [21, 15 + u], [24 + hem, 33], [21, 33]], C.cloakL);
  for (let y = 20; y < 33; y += 4) p.px(16 + Math.round(hem * (y - 15) / 18), y + u * 0, C.cloakD); // 주름
  // 목도리 꼬리
  for (let i = 0; i < 8; i++) {
    const x = 10 - i; const y = 15 + u + Math.round(Math.sin(tail * 1.4 + i * 0.75) * (i * 0.18) + i * 0.15);
    p.px(x, y, i % 3 === 2 ? C.creamD : C.cream); if (i < 4) p.px(x, y + 1, C.creamD);
  }
  // 후드
  poly(p, [[11, 5 + u], [3 + tail, 12 + u], [11, 13 + u]], C.cloakD);
  ellipse(p, 16, 9 + u, 7, 7, C.cloak);
  ellipse(p, 13.5, 10 + u, 4.5, 6, C.cloakD);
  ellipse(p, 19.5, 11 + u, 3.6, 3.8, C.face);
  if (blink) { p.px(19, 12 + u, C.eye); p.px(21, 12 + u, C.eye); }
  else { p.rect(19, 11 + u, 1, 2, C.eye); p.rect(21, 11 + u, 1, 2, C.eye); }
  // 목도리
  p.rect(10, 14 + u, 12, 2, C.cream); p.rect(10, 15 + u, 12, 1, C.creamD);
  // 지팡이 + 등불
  const sx = 26 + staffX;
  p.line(sx, 5 + u, sx, foot - 1, C.staff); p.line(sx + 1, 6 + u, sx + 1, foot - 1, C.staffL);
  p.px(sx + 1, 4 + u, C.staff); p.px(sx + 2, 4 + u, C.staff); p.px(sx + 3, 5 + u, C.staff);
  const lx = sx + 2 + swing; const ly = 7 + u;
  p.px(sx + 3, 6 + u, C.frame);
  p.rect(lx, ly, 4, 1, C.frame); p.rect(lx, ly + 1, 4, 4, C.paper); p.rect(lx + 3, ly + 1, 1, 4, C.paperD);
  p.rect(lx + 1, ly + 2, 1, 2, C.paperL); p.rect(lx, ly + 5, 4, 1, C.frame); p.px(lx + 1, ly + 6, C.paperD);
  // 소매와 손
  poly(p, [[19, 16 + u], [23, 17 + u], [25, 22 + u], [21, 23 + u]], C.cloak);
  p.rect(22, 21 + u, 2, 2, C.cloakL);
  p.rect(sx - 1, 20 + u, 2, 2, C.cream);
  rim(p, [C.cloak, C.cloakL, C.cloakD], C.rimC);
  return p.outline(OUT);
}

// ---------- 2. 고철 정비공 ----------
const MECH = {
  jacket: 0xc98a3c, jacketD: 0x8c5a32, jacketL: 0xe8b45e, rimC: 0xffe4a6,
  hair: 0xe0664a, hairD: 0x9e3f3a, hairL: 0xf59a6a, skin: 0xf3c7a4, skinD: 0xcc8c74,
  eye: 0x1f1a2a, white: 0xffffff, blush: 0xf28a7a,
  gog: 0x4a3a44, lens: 0x7ff0d8, lensD: 0x3fa8a0,
  pants: 0x3e4c5e, pantsD: 0x2b3546, boots: 0x2c2430, bootsD: 0x221b26, bootsL: 0x55465a,
  metal: 0x9aa7ba, metalL: 0xdde5ee, metalD: 0x5b6579, pack: 0x5a4a56, packD: 0x3e3240, glove: 0x3b3a4c,
};
export function mechanic({ bob = 0, tail = 0, blink = false, l = STAND, arm = 0 } = {}) {
  const C = MECH; const p = new PB(36, 42); const u = bob; const foot = 41;
  // 등의 렌치 (몸 뒤)
  p.line(7, 30 + u, 11, 8 + u, C.metalD); p.line(8, 30 + u, 12, 8 + u, C.metal); p.line(9, 30 + u, 13, 8 + u, C.metalL);
  ellipse(p, 12, 6 + u, 3.2, 3, C.metal); p.rect(11, 2 + u, 3, 3, -1);
  for (let y = 2; y < 5; y++) for (let x = 11; x < 14; x++) p.d[(y + u) * p.w + x] = -1; // 렌치 입
  p.px(10, 5 + u, C.metalL); p.px(14, 7 + u, C.metalD);
  // 다리 (짧고 튼튼)
  legs(p, C, l, 30, foot);
  p.rect(10 + l[0], foot - 3 - l[2], 5, 3, C.bootsD); p.rect(16 + l[1], foot - 3 - l[3], 5, 3, C.boots);
  p.rect(16 + l[1], foot - 3 - l[3], 5, 1, C.bootsL);
  // 배낭
  p.rect(5, 17 + u, 6, 10, C.pack); p.rect(5, 17 + u, 2, 10, C.packD); p.rect(6, 20 + u, 4, 1, C.packD);
  // 큰 점퍼
  poly(p, [[9, 16 + u], [22, 16 + u], [25, 31 + u], [7, 31 + u]], C.jacket);
  poly(p, [[9, 16 + u], [12, 16 + u], [10, 31 + u], [7, 31 + u]], C.jacketD);
  p.rect(7, 29 + u, 18, 2, C.jacketD);
  p.rect(16, 17 + u, 3, 7, 0x2c2a3a); // 안쪽 셔츠
  p.rect(11, 15 + u, 10, 2, C.jacketD); p.rect(12, 15 + u, 8, 1, C.jacketL);
  for (let y = 19; y < 29; y += 3) p.px(19, y + u, C.jacketD); // 지퍼
  // 머리 (큰 머리, 삐죽 머리카락)
  p.rect(12, 7 + u, 10, 8, C.skin); p.rect(12, 7 + u, 2, 8, C.skinD); p.px(22, 10 + u, C.skin);
  ellipse(p, 15, 6 + u, 7, 4.5, C.hair);
  poly(p, [[9, 7 + u], [4 + tail, 4 + u], [9, 3 + u]], C.hair);
  poly(p, [[10, 3 + u], [9, -1 + u + tail], [14, 2 + u]], C.hair);
  poly(p, [[14, 2 + u], [16, -1 + u], [18, 2 + u]], C.hair);
  poly(p, [[8, 8 + u], [7, 14 + u], [12, 12 + u], [12, 8 + u]], C.hairD);
  p.px(13, 3 + u, C.hairL); p.px(14, 3 + u, C.hairL); p.px(17, 4 + u, C.hairL); p.px(16, 1 + u, C.hairL);
  p.rect(20, 7 + u, 3, 2, C.hair); // 앞머리
  // 고글
  p.rect(11, 5 + u, 11, 1, C.gog);
  ellipse(p, 17.5, 5 + u, 2.2, 2, C.gog); ellipse(p, 17.5, 5 + u, 1.3, 1.2, C.lens); p.px(17, 4 + u, C.white);
  ellipse(p, 21.5, 5 + u, 1.6, 1.8, C.gog); p.px(22, 5 + u, C.lensD);
  // 눈과 볼
  if (blink) p.rect(19, 11 + u, 2, 1, C.eye);
  else { p.rect(19, 10 + u, 2, 2, C.eye); p.px(20, 10 + u, C.white); }
  p.px(21, 12 + u, C.blush); p.px(17, 13 + u, C.skinD);
  // 큰 소매 + 장갑
  ellipse(p, 21 + arm, 21 + u, 3.2, 4.6, C.jacket); ellipse(p, 22 + arm, 20 + u, 1.6, 3, C.jacketL);
  p.rect(19 + arm, 25 + u, 5, 1, C.jacketD); p.rect(19 + arm, 26 + u, 5, 3, C.glove); p.px(23 + arm, 26 + u, 0x55546a);
  rim(p, [C.jacket, C.jacketL, C.jacketD, C.hair], C.rimC);
  return p.outline(OUT);
}

// ---------- 3. 백의 검객 ----------
const BLADE = {
  coat: 0xe9e3d8, coatD: 0xb3a9bf, coatDD: 0x7d7494, rimC: 0xfffaf0,
  sash: 0xc8344a, sashD: 0x8a2238, hair: 0x2b2a4a, hairL: 0x4c4a7c, hairD: 0x1c1b33,
  skin: 0xf2c9ac, skinD: 0xc99382, eye: 0x2a1424, lip: 0xd07a7a,
  pants: 0x3a3a60, pantsD: 0x2a2a48, boots: 0x2a2238, bootsD: 0x1f1a2a, bootsL: 0x4a3e5a,
  sheath: 0x3a2a3c, gold: 0xe2b252, wrap: 0xa82a3e,
};
export function blade({ bob = 0, hem = 0, tail = 0, blink = false, l = STAND } = {}) {
  const C = BLADE; const p = new PB(38, 44); const u = bob; const foot = 43;
  // 긴 포니테일 (몸 뒤로 흐름)
  for (let i = 0; i < 16; i++) {
    const x = 10 - i * 0.55 - Math.sin(tail * 1.3 + i * 0.45) * i * 0.12; const y = 4 + u + i * 1.15;
    const wdt = i < 5 ? 3 : i < 11 ? 2 : 1;
    for (let k = 0; k < wdt; k++) p.px(x, y + k, k === 0 && i % 4 < 2 ? C.hairL : C.hair);
  }
  // 허리띠 리본
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 9; i++) {
      const x = 10 - i; const y = 26 + u + r * 2 + Math.round(Math.sin(tail * 1.6 + i * 0.7 + r) * (i * 0.2) + i * 0.3);
      p.px(x, y, r ? C.sashD : C.sash);
    }
  }
  legs(p, C, l, 31, foot);
  // 긴 코트
  poly(p, [[11, 15 + u], [21, 15 + u], [24 + hem, 35], [17, 36], [8 + hem, 35], [9, 22 + u]], C.coat);
  poly(p, [[11, 15 + u], [14, 15 + u], [13 + hem, 35], [8 + hem, 35], [9, 22 + u]], C.coatD);
  p.line(15, 27 + u, 14 + hem, 35, C.coatDD); p.line(20, 26 + u, 22 + hem, 35, C.coatD);
  p.line(19, 28 + u, 20 + hem, 35, C.pantsD); // 앞트임
  p.rect(13, 14 + u, 7, 2, C.coatD); // 높은 깃
  // 허리띠
  p.rect(10, 25 + u, 13, 2, C.sash); p.rect(10, 26 + u, 13, 1, C.sashD);
  // 칼 (허리에서 뒤로 비스듬히)
  p.line(6, 32 + u, 19, 25 + u, C.sheath); p.line(6, 33 + u, 19, 26 + u, C.sheath); p.px(6, 32 + u, C.gold);
  p.rect(19, 24 + u, 1, 3, C.gold);
  p.line(20, 25 + u, 25, 22 + u, C.wrap); p.px(26, 22 + u, C.gold);
  // 머리
  p.rect(13, 6 + u, 8, 8, C.skin); p.rect(13, 6 + u, 2, 8, C.skinD);
  ellipse(p, 15.5, 6 + u, 6, 4.5, C.hair);
  p.rect(17, 5 + u, 5, 2, C.hair); p.px(21, 7 + u, C.hair); p.px(20, 7 + u, C.hair); // 앞머리
  p.rect(11, 6 + u, 3, 9, C.hair); p.rect(11, 6 + u, 1, 9, C.hairD); // 옆머리
  p.px(15, 2 + u, C.hairL); p.px(16, 2 + u, C.hairL); p.px(18, 3 + u, C.hairL);
  p.rect(10, 3 + u, 2, 2, C.sash); // 머리끈
  if (blink) p.rect(18, 10 + u, 3, 1, C.eye);
  else { p.rect(18, 9 + u, 3, 1, C.eye); p.rect(19, 10 + u, 2, 1, C.eye); }
  p.px(20, 12 + u, C.lip);
  // 팔 (손은 칼자루 위)
  poly(p, [[18, 16 + u], [22, 17 + u], [23, 23 + u], [20, 24 + u]], C.coat);
  p.line(21, 17 + u, 22, 22 + u, C.coatD);
  p.rect(21, 23 + u, 2, 2, C.skin);
  rim(p, [C.coat, C.coatD, C.hair], C.rimC);
  return p.outline(OUT);
}

// 각 후보의 대기(4) + 걷기(6) 프레임
export function heroFrames(kind) {
  const f = { keeper, mechanic, blade }[kind];
  const idle = [
    f({ bob: 0, hem: 0, tail: 0, swing: 0 }),
    f({ bob: 0, hem: -1, tail: 1, swing: 1 }),
    f({ bob: 1, hem: -1, tail: 2, swing: 1 }),
    f({ bob: 1, hem: 0, tail: 3, swing: 0, blink: true }),
  ];
  const walk = WALK.map((w, i) => f({ bob: w.bob, l: w.l, hem: -1 - (i % 2), tail: i * 1.1, swing: i % 3 === 0 ? -1 : 0, staffX: i < 3 ? 0 : 1, arm: i < 3 ? 0 : -1 }));
  return { idle, walk };
}

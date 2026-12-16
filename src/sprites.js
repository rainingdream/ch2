// 코드로 찍는 도트 스프라이트 + 애니메이션 정의
// 모든 캐릭터는 픽셀 버퍼에 그린 뒤 자동 외곽선을 둘러 한 장의 스프라이트시트로 만든다.

export const OUT = 0x3b2433; // 따뜻한 짙은 자주색 외곽선

export class PB {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.d = new Array(w * h).fill(-1);
  }
  px(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.d[y * this.w + x] = c;
  }
  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return -1;
    return this.d[y * this.w + x];
  }
  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c);
  }
  line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0); const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1; const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.px(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  outline(c = OUT) {
    const add = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.get(x, y) !== -1) continue;
        if (this.get(x - 1, y) !== -1 || this.get(x + 1, y) !== -1 || this.get(x, y - 1) !== -1 || this.get(x, y + 1) !== -1) add.push([x, y]);
      }
    }
    add.forEach(([x, y]) => this.px(x, y, c));
    return this;
  }
}

function buildSheet(scene, key, frames) {
  if (scene.textures.exists(key)) return;
  const { w, h } = frames[0];
  const tex = scene.textures.createCanvas(key, w * frames.length, h);
  const ctx = tex.getContext();
  frames.forEach((pb, i) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const c = pb.get(x, y);
        if (c === -1) continue;
        ctx.fillStyle = `#${c.toString(16).padStart(6, '0')}`;
        ctx.fillRect(i * w + x, y, 1, 1);
      }
    }
    tex.add(i, 0, i * w, 0, w, h);
  });
  tex.refresh();
}

// ---------- 주인공: 청록 망토의 여행자 (오른쪽을 봄) ----------
const HERO = {
  hair: 0x7a4630, hairL: 0xa8683f, skin: 0xf6d2b2, skinS: 0xdda587, eye: 0x2a1a26, blush: 0xf0a4a0,
  cloak: 0x4e8f86, cloakL: 0x76b8a4, cloakD: 0x36676a, scarf: 0xf2b84c, scarfD: 0xc98a33,
  bag: 0x9a6440, bagD: 0x6e4430, pants: 0x5a4660, boots: 0x4a3038,
};

function hero({ bob = 0, step = 0, arm = 0, blink = false, air = false, stretch = false, tail = 0, sit = false } = {}) {
  const C = HERO;
  const p = new PB(16, 25);
  const u = sit ? 5 + bob : bob;
  const bottom = sit ? 21 : 18;

  // 다리
  if (sit) {
    p.rect(6, 22, 7, 2, C.pants);
    p.rect(12, 20, 2, 4, C.boots);
  } else if (air) {
    p.rect(5, 18, 2, 3, C.pants); p.rect(9, 17, 2, 3, C.pants);
    p.rect(4, 21, 3, 2, C.boots); p.rect(9, 20, 3, 2, C.boots);
  } else {
    const bx = 6 - step; const fx = 9 + step;
    const bl = step < 0 ? 1 : 0; const fl = step > 0 ? 1 : 0;
    p.rect(bx, 18, 2, 4 - bl, C.pants); p.rect(bx - 1, 22 - bl, 3, 2, C.boots);
    p.rect(fx, 18, 2, 4 - fl, C.pants); p.rect(fx, 22 - fl, 3, 2, C.boots);
  }

  // 망토
  const top = 10 + u;
  p.rect(4, top, 8, bottom - top + 1, C.cloak);
  p.rect(3, bottom - 1, 10, 2, C.cloak);
  p.rect(4, top, 1, bottom - top + 1, C.cloakD);
  p.rect(3, bottom - 1, 1, 2, C.cloakD);
  p.rect(11, top + 1, 1, bottom - top, C.cloakL);
  p.rect(3, bottom, 10, 1, C.cloakD);

  // 가방 + 끈
  p.rect(2, 14 + u, 3, 3, C.bag); p.rect(2, 16 + u, 3, 1, C.bagD);
  for (let i = 0; i <= 5; i++) p.px(10 - i, 10 + u + i, C.bagD);

  // 목도리
  p.rect(4, 9 + u, 8, 2, C.scarf); p.rect(4, 10 + u, 8, 1, C.scarfD);
  p.rect(2, 10 + u + tail, 2, 1, C.scarf); p.px(1, 11 + u + tail, C.scarfD); p.px(2, 11 + u + tail, C.scarfD);

  // 머리
  p.rect(5, 3 + u, 7, 6, C.skin); p.rect(5, 3 + u, 1, 6, C.skinS);
  p.rect(4, 1 + u, 8, 3, C.hair); p.rect(4, 4 + u, 3, 3, C.hair); p.rect(10, 3 + u, 2, 1, C.hair); p.px(11, 4 + u, C.hair);
  p.px(5, 2 + u, C.hairL); p.px(6, 1 + u, C.hairL); p.px(7, 1 + u, C.hairL); p.px(8, 2 + u, C.hairL);
  if (blink) p.px(10, 6 + u, C.eye);
  else p.rect(10, 5 + u, 1, 2, C.eye);
  p.px(11, 7 + u, C.blush);

  // 팔
  if (stretch) {
    p.rect(12, 2 + u, 2, 9, C.cloakL); p.rect(12, 1 + u, 2, 1, C.skin);
  } else {
    p.rect(9 + arm, 11 + u, 2, 5, C.cloakL); p.rect(9 + arm, 16 + u, 2, 1, C.skin);
  }
  return p.outline();
}

// ---------- 할머니: 보라 두건, 빗자루질 (오른쪽을 봄) ----------
const GRANNY = {
  skin: 0xf0c9a8, skinS: 0xd39c80, eye: 0x2a1a26, scarf: 0x9b7bb5, scarfL: 0xbc9fd2, scarfD: 0x76588f,
  hair: 0xd8d0d6, dress: 0xb0646a, dressD: 0x844653, apron: 0xf1e6d2, apronD: 0xd2c2a8, shoe: 0x4a3038,
  stick: 0x9a6440, straw: 0xe3bb5e, strawD: 0xb88d3a,
};

function granny({ s = 0, bob = 0, blink = false, rest = false } = {}) {
  const C = GRANNY;
  const p = new PB(22, 25);
  if (rest) {
    p.line(15, 7 + bob, 15, 20, C.stick);
    p.rect(13, 20, 5, 3, C.straw); p.rect(13, 22, 5, 1, C.strawD);
  } else {
    p.line(12, 10 + bob, 16 + s, 20, C.stick);
    p.rect(14 + s, 20, 6, 3, C.straw); p.rect(14 + s, 22, 6, 1, C.strawD); p.px(14 + s, 20, C.strawD);
  }
  p.rect(6, 22, 3, 2, C.shoe); p.rect(10, 22, 3, 2, C.shoe);
  p.rect(5, 11 + bob, 9, 11 - bob, C.dress); p.rect(4, 18, 11, 4, C.dress);
  p.rect(5, 11 + bob, 1, 11 - bob, C.dressD); p.rect(4, 18, 1, 4, C.dressD); p.rect(4, 21, 11, 1, C.dressD);
  p.rect(8, 13 + bob, 5, 8 - bob, C.apron); p.rect(12, 13 + bob, 1, 8 - bob, C.apronD);
  p.rect(6, 4 + bob, 7, 6, C.skin); p.rect(6, 4 + bob, 1, 6, C.skinS);
  p.rect(5, 2 + bob, 9, 3, C.scarf); p.rect(5, 5 + bob, 2, 4, C.scarf); p.rect(7, 2 + bob, 4, 1, C.scarfL);
  p.px(4, 8 + bob, C.scarf); p.px(3, 9 + bob, C.scarfD); p.px(4, 9 + bob, C.scarfD);
  p.px(12, 5 + bob, C.hair); p.px(13, 5 + bob, C.hair);
  p.px(11, 7 + bob, blink ? C.skinS : C.eye);
  p.px(12, 9 + bob, C.skinS);
  if (rest) { p.rect(11, 12 + bob, 4, 2, C.dressD); p.rect(14, 11 + bob, 2, 2, C.skin); }
  else { p.rect(10, 13 + bob, 3, 2, C.dressD); p.rect(12, 14 + bob, 2, 2, C.skin); }
  return p.outline();
}

// ---------- 고양이: 앉아있는 치즈냥 (왼쪽을 봄) ----------
const CAT = { fur: 0xe59c4c, furD: 0xb86a2e, light: 0xf6d29a, eye: 0x3a5a2a, nose: 0xf08a9a };

function cat({ tail = 0, blink = false, ear = false, happy = false } = {}) {
  const C = CAT;
  const p = new PB(16, 12);
  const tails = [
    [[11, 9], [12, 8], [13, 7], [13, 6]],
    [[11, 9], [12, 9], [13, 8], [14, 7]],
    [[11, 10], [12, 10], [13, 10], [14, 9]],
  ];
  (happy ? [[11, 8], [12, 7], [12, 6], [12, 5], [13, 4]] : tails[tail]).forEach(([x, y]) => p.px(x, y, C.fur));
  p.rect(5, 5, 7, 6, C.fur); p.rect(4, 7, 1, 4, C.fur);
  p.px(9, 6, C.furD); p.px(10, 7, C.furD); p.px(9, 8, C.furD);
  p.rect(5, 7, 2, 4, C.light); p.rect(4, 10, 2, 1, C.light); p.rect(7, 10, 2, 1, C.light);
  p.rect(2, 2, 6, 5, C.fur); p.rect(2, 5, 3, 2, C.light);
  p.px(2, 1, C.fur); p.px(3, 1, C.fur); p.px(2, 0, C.fur);
  if (ear) { p.px(6, 1, C.fur); p.px(7, 1, C.fur); } else { p.px(6, 1, C.fur); p.px(7, 1, C.fur); p.px(7, 0, C.fur); }
  p.px(4, 2, C.furD); p.px(5, 2, C.furD);
  if (happy || blink) { p.px(3, 4, C.furD); p.px(6, 4, C.furD); } else { p.px(3, 3, C.eye); p.px(6, 3, C.eye); }
  p.px(4, 5, C.nose);
  return p.outline();
}

// ---------- 닭 (왼쪽을 봄) ----------
const CHICK = { white: 0xfaf3ea, shade: 0xd9cbbb, comb: 0xe0474e, beak: 0xf2b54a, leg: 0xe39a3a, eye: 0x2a1a26 };

function chicken({ peck = 0, walk = 0 } = {}) {
  const C = CHICK;
  const p = new PB(12, 12);
  if (walk === 1) { p.px(4, 9, C.leg); p.px(4, 10, C.leg); p.px(7, 9, C.leg); p.px(8, 10, C.leg); }
  else { p.rect(5, 9, 1, 2, C.leg); p.rect(7, 9, 1, 2, C.leg); }
  p.rect(4, 4, 6, 5, C.white); p.rect(3, 5, 1, 3, C.white);
  p.rect(5, 7, 5, 2, C.shade); p.rect(6, 5, 3, 2, C.shade);
  p.rect(9, 2, 2, 3, C.white); p.px(10, 1, C.white);
  const hy = [1, 3, 5][peck]; const hx = peck === 0 ? 2 : 1;
  p.rect(hx + 1, hy + 2, 2, Math.max(1, 5 - hy), C.white);
  p.rect(hx, hy, 3, 3, C.white);
  p.px(hx + 1, hy - 1, C.comb); p.px(hx + 2, hy - 1, C.comb);
  p.px(hx - 1, hy + 1, C.beak); p.px(hx, hy + 2, C.comb);
  p.px(hx + 1, hy + 1, C.eye);
  return p.outline();
}

// ---------- 새, 나비 (외곽선 없음) ----------
function bird(up) {
  const p = new PB(8, 5);
  const c = 0x6a4560;
  p.rect(3, 2, 3, 2, c); p.px(2, 2, c); p.px(1, 2, 0xf2b54a); p.px(6, 2, c);
  if (up) { p.px(4, 1, c); p.px(5, 0, c); p.px(3, 1, c); }
  else { p.px(4, 4, c); p.px(5, 4, c); }
  return p;
}

function butterfly(open, color) {
  const p = new PB(5, 4);
  if (open) { p.rect(0, 0, 2, 2, color); p.rect(3, 0, 2, 2, color); p.px(1, 2, color); p.px(3, 2, color); }
  else { p.rect(1, 0, 1, 2, color); p.rect(3, 0, 1, 2, color); }
  p.rect(2, 0, 1, 3, OUT);
  return p;
}

export function buildCharacters(scene) {
  buildSheet(scene, 'hero', [
    hero({}), // 0 idle
    hero({ bob: 1, tail: 1 }), // 1 idle 숨
    hero({ blink: true }), // 2 눈 깜빡
    hero({ step: -1, arm: 1, tail: 1 }), // 3-6 걷기
    hero({ step: 0, bob: 1 }),
    hero({ step: 1, arm: -1, tail: 1 }),
    hero({ step: 0, bob: 1 }),
    hero({ air: true, arm: -1, tail: 1 }), // 7 점프
    hero({ stretch: true, blink: true }), // 8 기지개
    hero({ stretch: true, bob: 1, blink: true, tail: 1 }), // 9
    hero({ sit: true }), // 10 앉기
    hero({ sit: true, bob: 1, tail: 1 }), // 11
    hero({ sit: true, blink: true }), // 12
  ]);
  buildSheet(scene, 'granny', [
    granny({ s: -2 }), granny({ s: 0, bob: 1 }), granny({ s: 2 }), granny({ s: 0, bob: 1 }),
    granny({ rest: true }), granny({ rest: true, bob: 1 }), granny({ rest: true, blink: true }),
  ]);
  buildSheet(scene, 'cat', [
    cat({ tail: 0 }), cat({ tail: 1 }), cat({ tail: 2 }), cat({ tail: 1 }),
    cat({ tail: 0, blink: true }), cat({ tail: 0, ear: true }), cat({ happy: true }),
  ]);
  buildSheet(scene, 'chicken', [
    chicken({}), chicken({ peck: 1 }), chicken({ peck: 2 }), chicken({ walk: 0 }), chicken({ walk: 1 }),
  ]);
  buildSheet(scene, 'bird', [bird(true), bird(false)]);
  buildSheet(scene, 'bfly-pink', [butterfly(true, 0xf49ac0), butterfly(false, 0xf49ac0)]);
  buildSheet(scene, 'bfly-yellow', [butterfly(true, 0xf7d36a), butterfly(false, 0xf7d36a)]);

  const A = scene.anims;
  if (A.exists('hero-idle')) return;
  const seq = (key, list) => list.map(([frame, duration]) => ({ key, frame, duration }));

  A.create({ key: 'hero-idle', frames: seq('hero', [[0, 450], [1, 450], [0, 450], [1, 450], [0, 300], [2, 120], [0, 400], [1, 450]]), repeat: -1 });
  A.create({ key: 'hero-walk', frames: seq('hero', [[3, 0], [4, 0], [5, 0], [6, 0]]), frameRate: 8, repeat: -1 });
  A.create({ key: 'hero-run', frames: seq('hero', [[3, 0], [4, 0], [5, 0], [6, 0]]), frameRate: 13, repeat: -1 });
  A.create({ key: 'hero-jump', frames: seq('hero', [[7, 0]]), frameRate: 1, repeat: -1 });
  A.create({ key: 'hero-stretch', frames: seq('hero', [[8, 600], [9, 500], [8, 500], [9, 400], [2, 200]]) });
  A.create({ key: 'hero-sit', frames: seq('hero', [[10, 650], [11, 650], [10, 650], [11, 650], [12, 150]]), repeat: -1 });

  A.create({ key: 'granny-sweep', frames: seq('granny', [[0, 0], [1, 0], [2, 0], [3, 0]]), frameRate: 5, repeat: -1 });
  A.create({ key: 'granny-rest', frames: seq('granny', [[4, 500], [5, 500], [4, 500], [6, 140], [4, 400], [5, 500]]), repeat: -1 });

  A.create({ key: 'cat-idle', frames: seq('cat', [[0, 350], [1, 350], [2, 350], [1, 350], [0, 500], [4, 150], [0, 600], [5, 200], [0, 400], [1, 350], [2, 350], [1, 350]]), repeat: -1 });
  A.create({ key: 'cat-happy', frames: seq('cat', [[6, 1400]]) });

  A.create({ key: 'chick-stand', frames: seq('chicken', [[0, 0]]), frameRate: 1, repeat: -1 });
  A.create({ key: 'chick-peck', frames: seq('chicken', [[0, 0], [1, 0], [2, 0], [1, 0], [2, 0], [1, 0], [0, 0]]), frameRate: 10 });
  A.create({ key: 'chick-walk', frames: seq('chicken', [[3, 0], [4, 0]]), frameRate: 8, repeat: -1 });

  A.create({ key: 'bird-fly', frames: seq('bird', [[0, 0], [1, 0]]), frameRate: 7, repeat: -1 });
  A.create({ key: 'bfly-pink', frames: seq('bfly-pink', [[0, 0], [1, 0]]), frameRate: 9, repeat: -1 });
  A.create({ key: 'bfly-yellow', frames: seq('bfly-yellow', [[0, 0], [1, 0]]), frameRate: 9, repeat: -1 });
}

import Phaser from 'phaser';

// 비 내리는 밤, 네온 도시 옥상 끝에 선 체인 의수의 주인공 — 도트 컷신 한 장면
const W = 320;
const H = 180;
const ROOF_Y = 140; // 옥상 바닥 높이

const PAL = {
  outline: 0x0b0a14,
  hair: 0x1d1a2c,
  skin: 0xd9a98a,
  coat: 0x2b2f45,
  coatLight: 0x434b6b,
  scarf: 0xd9304f,
  scarfDark: 0x8f1d38,
  metal: 0x5f6f86,
  glow: 0x6ff3ff,
  pants: 0x171926,
  boots: 0x0e0d16,
  pink: 0xff4f8b,
  cyan: 0x4fe6ff,
  amber: 0xffc35a,
  violet: 0x9a6bff,
};

// 주인공 도트 (오른쪽을 바라봄)
const HERO = [
  '......kkkkk.....',
  '.....khhhhhk....',
  '....khhhhhhhk...',
  '....khhhhhssk...',
  '....khhhhsksk...',
  '.....khssssk....',
  '....krrrrrrk....',
  '...krrRRrrrk....',
  '...kcccrrcck....',
  '..kcCccccmmmk...',
  '..kcCcccckmgmk..',
  '..kcCcccckmgmk..',
  '..kcCccccckmgk..',
  '..kcCcccccmggk..',
  '...kcccccckgk...',
  '...kcccccck.k...',
  '...kccccccck....',
  '....kppkppk.....',
  '....kppkppk.....',
  '....kppkppk.....',
  '...kbbbkbbbk....',
  '...kkkkkkkkk....',
];
const HERO_COLORS = {
  k: PAL.outline, h: PAL.hair, s: PAL.skin, c: PAL.coat, C: PAL.coatLight,
  r: PAL.scarf, R: PAL.scarfDark, m: PAL.metal, g: PAL.glow, p: PAL.pants, b: PAL.boots,
};

// 3x5 픽셀 폰트 (간판용)
const FONT = {
  H: ['101', '101', '111', '101', '101'],
  O: ['111', '101', '101', '101', '111'],
  T: ['111', '010', '010', '010', '010'],
  E: ['111', '100', '110', '100', '111'],
  L: ['100', '100', '100', '100', '111'],
  B: ['110', '101', '110', '101', '110'],
  A: ['010', '101', '111', '101', '101'],
  R: ['110', '101', '110', '101', '101'],
  N: ['101', '111', '111', '111', '101'],
  2: ['111', '001', '111', '100', '111'],
  4: ['101', '101', '111', '001', '001'],
};

export default class NeonRooftopScene extends Phaser.Scene {
  constructor() {
    super('NeonRooftop');
  }

  create() {
    this.rng = new Phaser.Math.RandomDataGenerator(['ch2-neon']);
    this.makeTextures();

    // 레이어(마우스에 따라 살짝 움직이는 패럴랙스)
    this.layers = [];
    this.layers.push({ obj: this.drawSky(), depth: 0.0 });
    this.layers.push({ obj: this.drawFarCity(), depth: 0.15 });
    this.drawSearchlights();
    this.layers.push({ obj: this.drawMidCity(), depth: 0.35 });
    this.drawNeonSigns();
    this.drawDrone();
    this.drawRooftop();
    this.drawHero();
    this.drawRain();
    this.drawLetterbox();
    this.scheduleLightning();

    this.t = 0;
  }

  // ---------- 텍스처 ----------
  makeTextures() {
    if (this.textures.exists('hero')) return;
    const g = this.make.graphics({ add: false });
    HERO.forEach((row, y) => {
      [...row.padEnd(16, '.')].forEach((ch, x) => {
        if (HERO_COLORS[ch] !== undefined) {
          g.fillStyle(HERO_COLORS[ch], 1);
          g.fillRect(x, y, 1, 1);
        }
      });
    });
    g.generateTexture('hero', 16, HERO.length);
    g.clear();

    // 대각선 빗줄기 (회전 없이 도트로)
    g.fillStyle(0xb8d4ff, 1); g.fillRect(2, 0, 1, 2); g.fillRect(1, 2, 1, 2); g.fillRect(0, 4, 1, 1);
    g.generateTexture('drop', 3, 5);
    g.clear();
    g.fillStyle(0xb8d4ff, 1); g.fillRect(0, 0, 1, 2);
    g.generateTexture('dropFar', 1, 2);
    g.clear();
    g.fillStyle(0xffffff, 1); g.fillRect(0, 0, 1, 1);
    g.generateTexture('px', 1, 1);
    g.clear();
    g.fillStyle(0xffffff, 1); g.fillRect(0, 0, 2, 2);
    g.generateTexture('px2', 2, 2);
    g.destroy();
  }

  // 픽셀 글자 찍기
  pixelText(g, text, x, y, color, vertical = false) {
    [...text].forEach((ch, i) => {
      const glyph = FONT[ch];
      if (!glyph) return;
      const ox = vertical ? x : x + i * 4;
      const oy = vertical ? y + i * 6 : y;
      g.fillStyle(color, 1);
      glyph.forEach((row, gy) => {
        [...row].forEach((bit, gx) => { if (bit === '1') g.fillRect(ox + gx, oy + gy, 1, 1); });
      });
    });
  }

  // ---------- 하늘 ----------
  drawSky() {
    const g = this.add.graphics().setDepth(0);
    // 띠 모양 그라데이션 + 경계 디더링
    const bands = [0x07061a, 0x0e0a26, 0x170d31, 0x241038, 0x34123f, 0x4a1643, 0x641c47, 0x7a2348];
    const bandH = 16;
    bands.forEach((c, i) => {
      g.fillStyle(c, 1);
      g.fillRect(-8, i * bandH - 8, W + 16, bandH + (i === bands.length - 1 ? 80 : 0));
      if (i > 0) {
        g.fillStyle(c, 1);
        for (let x = -8; x < W + 8; x += 2) {
          g.fillRect(x + ((i % 2) ? 1 : 0), i * bandH - 9, 1, 1);
          g.fillRect(x, i * bandH - 11, 1, 1);
        }
      }
    });
    // 별
    for (let i = 0; i < 40; i++) {
      g.fillStyle(0xffffff, this.rng.realInRange(0.2, 0.6));
      g.fillRect(this.rng.between(0, W), this.rng.between(0, 50), 1, 1);
    }
    // 달 + 띠 후광
    const mx = 238; const my = 40;
    g.fillStyle(0xff7aa8, 0.08); g.fillCircle(mx, my, 34);
    g.fillStyle(0xff7aa8, 0.1); g.fillCircle(mx, my, 26);
    g.fillStyle(0xffd9e6, 1); g.fillCircle(mx, my, 17);
    g.fillStyle(0xf4b8cf, 1); g.fillRect(mx - 6, my - 4, 4, 3); g.fillRect(mx + 4, my + 5, 5, 3); g.fillRect(mx - 2, my + 9, 3, 2);
    // 구름 띠 (달을 가로지름)
    g.fillStyle(0x2a0f33, 0.85);
    g.fillRect(170, 46, 120, 3); g.fillRect(186, 49, 90, 2); g.fillRect(150, 24, 70, 2);
    return g;
  }

  // ---------- 먼 도시 ----------
  drawFarCity() {
    const g = this.add.graphics().setDepth(1);
    let x = -10;
    while (x < W + 10) {
      const bw = this.rng.between(10, 26);
      const bh = this.rng.between(30, 78);
      const top = 128 - bh;
      g.fillStyle(0x1c1236, 1); g.fillRect(x, top, bw, bh + 60);
      if (this.rng.frac() < 0.3) g.fillRect(x + Math.floor(bw / 2), top - 8, 1, 8);
      for (let wy = top + 3; wy < 150; wy += 4) {
        for (let wx = x + 2; wx < x + bw - 2; wx += 3) {
          if (this.rng.frac() < 0.12) {
            g.fillStyle(this.rng.pick([0x6a4c9c, 0x8a5aa8, 0x5a7ac0]), 0.8);
            g.fillRect(wx, wy, 1, 1);
          }
        }
      }
      x += bw + this.rng.between(0, 3);
    }
    // 대기 안개
    g.fillStyle(0x7a2348, 0.25); g.fillRect(-10, 118, W + 20, 40);
    return g;
  }

  // 하늘을 훑는 서치라이트
  drawSearchlights() {
    this.beams = [];
    [[60, 0.4, 0.13], [205, -0.35, 0.1]].forEach(([bx, ang, a], i) => {
      const beam = this.add.graphics().setDepth(1.5).setBlendMode(Phaser.BlendModes.ADD);
      beam.fillStyle(0xbfd0ff, a);
      beam.fillTriangle(0, 0, -9, -170, 9, -170);
      beam.setPosition(bx, 130);
      beam.rotation = ang;
      this.tweens.add({ targets: beam, rotation: -ang, duration: 6000 + i * 1700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.beams.push(beam);
    });
  }

  // ---------- 중간 도시 ----------
  drawMidCity() {
    const g = this.add.graphics().setDepth(2);
    const blocks = [
      [-6, 70, 40], [36, 92, 28], [66, 58, 34], [104, 86, 22], [128, 64, 30],
      [210, 54, 38], [250, 82, 24], [276, 66, 50],
    ];
    this.midBlocks = blocks;
    blocks.forEach(([x, top, w]) => {
      g.fillStyle(0x0e0b1e, 1); g.fillRect(x, top, w, 200);
      g.fillStyle(0x1a1430, 1); g.fillRect(x, top, w, 1); // 옥상 테두리
      g.fillStyle(0x080612, 1); g.fillRect(x + w - 2, top, 2, 200); // 그림자 면
      for (let wy = top + 4; wy < 160; wy += 5) {
        for (let wx = x + 2; wx < x + w - 3; wx += 4) {
          const r = this.rng.frac();
          if (r < 0.07) g.fillStyle(PAL.amber, 0.7);
          else if (r < 0.1) g.fillStyle(PAL.cyan, 0.55);
          else if (r < 0.12) g.fillStyle(PAL.pink, 0.55);
          else g.fillStyle(0x15112a, 1);
          g.fillRect(wx, wy, 2, 2);
        }
      }
    });
    // 건물 사이를 잇는 전선
    g.fillStyle(0x05040c, 1);
    for (let x = 34; x < 70; x++) g.fillRect(x, 96 + Math.round(Math.sin((x - 34) / 36 * Math.PI) * 5), 1, 1);
    for (let x = 236; x < 278; x++) g.fillRect(x, 70 + Math.round(Math.sin((x - 236) / 42 * Math.PI) * 6), 1, 1);
    return g;
  }

  // ---------- 네온 간판 ----------
  drawNeonSigns() {
    this.signs = [];
    const sign = (x, y, w, h, text, color, vertical, flickerRate) => {
      const glow = this.add.graphics().setDepth(2.5).setBlendMode(Phaser.BlendModes.ADD);
      glow.fillStyle(color, 0.12); glow.fillRect(x - 3, y - 3, w + 6, h + 6);
      glow.fillStyle(color, 0.08); glow.fillRect(x - 6, y - 6, w + 12, h + 12);
      const g = this.add.graphics().setDepth(3);
      g.fillStyle(0x0a0816, 1); g.fillRect(x, y, w, h);
      g.lineStyle(1, color, 1); g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      this.pixelText(g, text, x + 2, y + 2, color, vertical);
      this.signs.push({ g, glow, rate: flickerRate });
    };
    sign(70, 64, 7, 32, 'HOTEL', PAL.pink, true, 0.004);
    sign(213, 60, 19, 9, 'BAR', PAL.cyan, false, 0.002);
    sign(130, 70, 11, 9, '24', PAL.amber, false, 0.01);
    sign(281, 72, 7, 26, 'NEO', PAL.violet, true, 0.003);

    // 대형 홀로그램 광고판 (스캔라인)
    const bx = 150; const by = 86; const bw = 26; const bh = 16;
    const holo = this.add.graphics().setDepth(3).setBlendMode(Phaser.BlendModes.ADD);
    this.holo = { g: holo, x: bx, y: by, w: bw, h: bh };
  }

  drawHolo(t) {
    const { g, x, y, w, h } = this.holo;
    g.clear();
    if (Math.sin(t * 0.7) > 0.93) return; // 가끔 꺼짐
    g.fillStyle(PAL.cyan, 0.1); g.fillRect(x - 2, y - 2, w + 4, h + 4);
    const scan = Math.floor(t * 18) % h;
    for (let yy = 0; yy < h; yy += 2) {
      g.fillStyle(PAL.cyan, yy === scan || yy === scan - 1 ? 0.7 : 0.22);
      g.fillRect(x, y + yy, w, 1);
    }
    // 홀로그램 속 회전하는 마름모
    const cx = x + w / 2; const cy = y + h / 2;
    const r = 5 * Math.abs(Math.cos(t * 1.5));
    g.fillStyle(PAL.pink, 0.8);
    g.fillRect(Math.round(cx - r), cy - 1, Math.max(1, Math.round(r * 2)), 2);
    g.fillRect(cx - 1, cy - 5, 2, 10);
  }

  // ---------- 감시 드론 ----------
  drawDrone() {
    this.droneBeam = this.add.graphics().setDepth(4).setBlendMode(Phaser.BlendModes.ADD);
    this.drone = this.add.graphics().setDepth(4.5);
    const d = this.drone;
    d.fillStyle(0x05040c, 1);
    d.fillRect(-5, -1, 10, 3); d.fillRect(-3, -3, 6, 2);
    d.fillRect(-8, -2, 3, 1); d.fillRect(5, -2, 3, 1);
    d.fillStyle(0x2b2f45, 1); d.fillRect(-4, 0, 8, 1);
    this.droneEye = this.add.rectangle(0, 0, 2, 1, 0xff2a4a).setDepth(4.6);
    this.droneBase = { x: 104, y: 44 };
  }

  updateDrone(t) {
    const x = Math.round(this.droneBase.x + Math.sin(t * 0.35) * 26);
    const y = Math.round(this.droneBase.y + Math.sin(t * 1.7) * 2);
    this.drone.setPosition(x, y);
    this.droneEye.setPosition(x, y + 2);
    this.droneEye.setAlpha(Math.sin(t * 6) > 0 ? 1 : 0.3);
    // 아래로 흔들리는 탐조등
    const g = this.droneBeam;
    g.clear();
    const sweep = Math.sin(t * 0.6) * 30;
    g.fillStyle(0xffe6b0, 0.09);
    g.fillTriangle(x, y + 2, x + sweep - 16, ROOF_Y + 2, x + sweep + 16, ROOF_Y + 2);
    g.fillStyle(0xffe6b0, 0.07);
    g.fillRect(Math.round(x + sweep - 16), ROOF_Y, 32, 2);
  }

  // ---------- 옥상(전경) ----------
  drawRooftop() {
    const g = this.add.graphics().setDepth(6);
    // 옥상 바닥 (왼쪽 0~230), 오른쪽은 낭떠러지
    const edge = 230;
    g.fillStyle(0x0c0b16, 1); g.fillRect(0, ROOF_Y, edge, H - ROOF_Y);
    g.fillStyle(0x2a2a40, 1); g.fillRect(0, ROOF_Y, edge, 1);
    g.fillStyle(0x16152a, 1); g.fillRect(0, ROOF_Y + 1, edge, 2);
    // 난간 끝 벽면
    g.fillStyle(0x08070f, 1); g.fillRect(edge, ROOF_Y - 2, 4, H);
    g.fillStyle(0x34344f, 1); g.fillRect(edge, ROOF_Y - 2, 4, 1);
    // 바닥 타일 줄눈
    g.fillStyle(0x121122, 1);
    for (let x = 6; x < edge; x += 14) g.fillRect(x, ROOF_Y + 4, 1, H);
    for (let y = ROOF_Y + 10; y < H; y += 9) g.fillRect(0, y, edge, 1);

    // 낭떠러지 아래 도시 불빛(깊이감)
    g.fillStyle(0x07060e, 1); g.fillRect(edge + 4, ROOF_Y + 6, W, H);
    for (let i = 0; i < 40; i++) {
      g.fillStyle(this.rng.pick([PAL.amber, PAL.pink, PAL.cyan]), this.rng.realInRange(0.2, 0.6));
      g.fillRect(this.rng.between(edge + 8, W), this.rng.between(ROOF_Y + 10, H), 1, 1);
    }

    // 물탱크
    g.fillStyle(0x05040c, 1);
    g.fillRect(14, 104, 2, 36); g.fillRect(40, 104, 2, 36); g.fillRect(14, 120, 28, 1);
    g.fillStyle(0x1b1a2e, 1); g.fillRect(10, 82, 36, 24);
    g.fillStyle(0x27263f, 1); g.fillRect(10, 82, 36, 2); g.fillRect(10, 92, 36, 1);
    g.fillStyle(0x0f0e1c, 1); g.fillRect(40, 84, 6, 22);
    g.fillStyle(0x2f2e4a, 1); g.fillRect(8, 79, 40, 3);
    // 안테나 + 깜빡이는 경고등
    g.fillStyle(0x05040c, 1); g.fillRect(64, 70, 1, 70); g.fillRect(60, 84, 9, 1); g.fillRect(61, 96, 7, 1);
    g.fillRect(62, 108, 5, 1);
    this.antennaLight = this.add.rectangle(64, 69, 3, 2, 0xff2a4a).setOrigin(0.5, 1).setDepth(6.1);
    this.antennaGlow = this.add.circle(64, 68, 5, 0xff2a4a, 0.25).setDepth(6).setBlendMode(Phaser.BlendModes.ADD);

    // 실외기 + 팬
    g.fillStyle(0x1d1c31, 1); g.fillRect(84, 124, 26, 16);
    g.fillStyle(0x2c2b47, 1); g.fillRect(84, 124, 26, 1);
    g.fillStyle(0x0a0914, 1); g.fillCircle(97, 132, 6);
    this.fan = this.add.graphics().setDepth(6.2).setPosition(97, 132);
    this.fan.fillStyle(0x3a3956, 1); this.fan.fillRect(-5, -1, 10, 2); this.fan.fillRect(-1, -5, 2, 10);

    // 환풍구 증기
    g.fillStyle(0x1d1c31, 1); g.fillRect(124, 130, 8, 10);
    g.fillStyle(0x2c2b47, 1); g.fillRect(122, 128, 12, 2);
    this.add.particles(128, 126, 'px2', {
      speedY: { min: -14, max: -8 }, speedX: { min: -10, max: -4 },
      lifespan: 2400, frequency: 140, alpha: { start: 0.25, end: 0 },
      scale: { start: 1, end: 3 }, tint: 0x9a8ab8,
    }).setDepth(6.3);

    // 물웅덩이 + 네온 반사
    this.puddles = this.add.graphics().setDepth(6.4);
    this.puddleDefs = [
      { x: 30, y: 150, w: 40, color: PAL.pink },
      { x: 140, y: 162, w: 52, color: PAL.cyan },
      { x: 80, y: 172, w: 30, color: PAL.amber },
    ];

    // 난간 (철제)
    const rail = this.add.graphics().setDepth(7);
    rail.fillStyle(0x05040c, 1);
    rail.fillRect(0, ROOF_Y - 12, 196, 1);
    for (let x = 4; x < 196; x += 12) rail.fillRect(x, ROOF_Y - 12, 1, 12);
    rail.fillStyle(0x2c2c48, 1); rail.fillRect(0, ROOF_Y - 13, 196, 1);
  }

  updatePuddles(t) {
    const g = this.puddles;
    g.clear();
    this.puddleDefs.forEach((p, i) => {
      g.fillStyle(0x1a1830, 1); g.fillRect(p.x, p.y, p.w, 3);
      g.fillRect(p.x + 3, p.y - 1, p.w - 6, 1); g.fillRect(p.x + 3, p.y + 3, p.w - 6, 1);
      // 일렁이는 반사광
      for (let k = 0; k < 4; k++) {
        const off = Math.round(Math.sin(t * 2 + k * 1.7 + i) * 3);
        g.fillStyle(p.color, 0.35 + 0.25 * Math.sin(t * 3 + k));
        g.fillRect(p.x + 4 + k * Math.floor(p.w / 5) + off, p.y + (k % 2), 4, 1);
      }
    });
  }

  // ---------- 주인공 ----------
  drawHero() {
    this.heroX = 214; // 발 위치 x (난간 끝 너머 옥상 가장자리)
    this.hero = this.add.image(this.heroX, ROOF_Y, 'hero').setOrigin(0.5, 1).setDepth(8);
    this.heroFx = this.add.graphics().setDepth(8.5);
    this.armGlow = this.add.circle(0, 0, 4, PAL.glow, 0.3).setDepth(8.6).setBlendMode(Phaser.BlendModes.ADD);
  }

  updateHero(t) {
    // 숨쉬기: 1px 들썩임
    const breathe = Math.floor(t * 1.4) % 2;
    const left = Math.round(this.heroX - 8);
    const top = ROOF_Y - HERO.length;

    const g = this.heroFx;
    g.clear();
    // 머플러 꼬리 (바람에 왼쪽으로 펄럭임)
    const nx = left + 3; const ny = top + 7 - (breathe ? 1 : 0);
    for (let i = 0; i < 14; i++) {
      const wave = Math.sin(t * 7 - i * 0.55) * (i * 0.22);
      const x = nx - i;
      const y = Math.round(ny + wave + i * 0.18);
      g.fillStyle(i % 4 < 2 ? PAL.scarf : PAL.scarfDark, 1);
      g.fillRect(x, y, 1, i < 10 ? 2 : 1);
    }
    // 코트 자락 펄럭임
    const flap = Math.round(Math.sin(t * 5) * 1.2);
    g.fillStyle(PAL.coat, 1);
    g.fillRect(left + 2 - Math.max(0, flap), top + 15, 2 + Math.max(0, flap), 2);
    g.fillStyle(PAL.outline, 1);
    g.fillRect(left + 1 - Math.max(0, flap), top + 15, 1, 2);
    // 등 뒤 핑크 림라이트 (네온 역광)
    HERO.forEach((row, y) => {
      const first = row.search(/[^.]/);
      if (first >= 0 && y > 0 && y < HERO.length - 2) {
        g.fillStyle(PAL.pink, y < 8 ? 0.5 : 0.7);
        g.fillRect(left + first + 1, top + y, 1, 1);
      }
    });

    // 의수에서 늘어뜨린 체인 + 갈고리
    const ax = left + 12; const ay = top + 14;
    const sway = Math.sin(t * 1.8) * 2.5;
    let px = ax; let py = ay;
    for (let i = 1; i <= 12; i++) {
      const x = Math.round(ax + Math.sin(i / 12 * Math.PI) * sway + i * 0.15);
      const y = ay + i;
      g.fillStyle(i % 2 ? 0x9fb2c8 : 0x5f6f86, 1);
      g.fillRect(x, y, 1, 1);
      px = x; py = y;
    }
    g.fillStyle(0xcfe0f0, 1);
    g.fillRect(px - 1, py + 1, 3, 1); g.fillRect(px - 2, py, 1, 2); g.fillRect(px + 2, py, 1, 2);
    // 의수 빛 맥동
    this.armGlow.setPosition(left + 12, top + 12);
    this.armGlow.setAlpha(0.18 + 0.14 * Math.sin(t * 3));
  }

  // ---------- 비 ----------
  drawRain() {
    const common = { x: { min: -40, max: W + 60 }, y: -6, quantity: 2 };
    this.add.particles(0, 0, 'dropFar', {
      ...common, speedY: { min: 140, max: 180 }, speedX: -50, lifespan: 1300,
      frequency: 20, alpha: 0.22, tint: 0x9a8acf,
    }).setDepth(1.8);
    this.add.particles(0, 0, 'drop', {
      ...common, speedY: { min: 260, max: 320 }, speedX: -120, lifespan: 800,
      frequency: 14, alpha: { min: 0.3, max: 0.6 },
    }).setDepth(9);

    // 옥상 바닥 빗방울 튀김
    this.splash = this.add.particles(0, 0, 'px', {
      speedY: { min: -30, max: -12 }, speedX: { min: -15, max: 15 },
      gravityY: 160, lifespan: 220, alpha: { start: 0.6, end: 0 }, tint: 0xb8d4ff, emitting: false,
    }).setDepth(7.5);
    this.time.addEvent({
      delay: 45, loop: true,
      callback: () => this.splash.explode(2, this.rng.between(0, 228), this.rng.between(ROOF_Y + 1, H)),
    });
  }

  drawLetterbox() {
    this.add.rectangle(0, 0, W, 12, 0x000000).setOrigin(0).setDepth(50);
    this.add.rectangle(0, H - 12, W, 12, 0x000000).setOrigin(0).setDepth(50);
    this.flash = this.add.rectangle(0, 0, W, H, 0xd8e2ff, 0).setOrigin(0).setDepth(40).setBlendMode(Phaser.BlendModes.ADD);
  }

  scheduleLightning() {
    this.time.delayedCall(this.rng.between(4000, 9000), () => {
      this.flash.setAlpha(0.45);
      this.tweens.chain({
        targets: this.flash,
        tweens: [
          { alpha: 0, duration: 70 },
          { alpha: 0.3, duration: 40 },
          { alpha: 0, duration: 500 },
        ],
      });
      this.scheduleLightning();
    });
  }

  update(time, delta) {
    this.t += delta / 1000;
    const t = this.t;

    // 마우스에 따라 배경이 1~3px 움직이는 은은한 패럴랙스
    const p = this.input.activePointer;
    const mx = (p.x / W - 0.5) * 2;
    const my = (p.y / H - 0.5) * 2;
    this.layers.forEach(({ obj, depth }) => obj.setPosition(Math.round(-mx * depth * 8), Math.round(-my * depth * 4)));

    this.signs.forEach((s) => {
      if (Math.random() < s.rate) {
        s.g.setAlpha(0.3); s.glow.setAlpha(0);
        this.time.delayedCall(Phaser.Math.Between(40, 140), () => { s.g.setAlpha(1); s.glow.setAlpha(1); });
      }
    });

    this.drawHolo(t);
    this.updateDrone(t);
    this.updatePuddles(t);
    this.updateHero(t);

    this.fan.rotation = Math.floor(t * 12) * (Math.PI / 4); // 뚝뚝 끊기는 도트식 회전
    const blink = Math.floor(t * 1.2) % 2 === 0;
    this.antennaLight.setAlpha(blink ? 1 : 0.15);
    this.antennaGlow.setAlpha(blink ? 0.3 : 0);
  }
}

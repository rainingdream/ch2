import Phaser from 'phaser';
import { buildCharacters } from '../sprites.js';
import GameAudio from '../audio.js';

// 노을 지는 언덕 마을 — 16px 격자, 320x144 저해상도 도트 장면
export const W = 320;
export const H = 144;
const WORLD_W = 640;
const GROUND = 120; // 잔디 윗면

const GRANNY_LINES = [
  '어서 오렴. 오늘은 바람이 참 좋구나.',
  '저 풍차는 우리 영감이 젊을 때 세운 거란다.',
  '벚꽃 질 때가 제일 예뻐. 천천히 쉬다 가렴.',
];

export default class VillageScene extends Phaser.Scene {
  constructor() {
    super('Village');
  }

  create() {
    this.rng = new Phaser.Math.RandomDataGenerator(['ch2-village']);
    // 브라우저 정책상 첫 입력이 있어야 소리가 난다
    this.audio = window.__audio || (window.__audio = new GameAudio());
    const startAudio = () => {
      if (this.audio.started) return;
      this.audio.start();
      document.getElementById('sound').textContent = '소리 켜짐 (M)';
    };
    this.input.keyboard.on('keydown', startAudio);
    this.input.on('pointerdown', startAudio);
    buildCharacters(this);
    makeParticleTextures(this);
    this.physics.world.setBounds(0, 0, WORLD_W, H);

    this.drawSky();
    this.drawMountains();
    this.makeClouds();
    this.drawHills();
    this.drawProps();
    this.drawGround();
    this.spawnCritters();
    this.spawnPlayer();
    this.frontGrass = this.add.graphics().setDepth(50);
    this.addParticles();
    this.setupCamera();
    this.setupInput();
    this.setupUI();
    this.scheduleBirds();

    this.t = 0;
  }

  // ---------- 하늘 ----------
  drawSky() {
    const g = this.add.graphics().setScrollFactor(0).setDepth(-100);
    const bands = [0xd89bbf, 0xe0a6c4, 0xe8b2c9, 0xefbfcd, 0xf4cbd1, 0xf8d7d4, 0xfae2d8, 0xfbeadc];
    const bh = 13;
    bands.forEach((c, i) => {
      g.fillStyle(c, 1);
      g.fillRect(0, i * bh, W, i === bands.length - 1 ? H : bh);
      if (i === 0) return;
      // 띠 경계 디더링
      for (let x = 0; x < W; x += 2) g.fillRect(x + ((i % 2) ? 1 : 0), i * bh - 1, 1, 1);
      g.fillStyle(bands[i - 1], 1);
      for (let x = 0; x < W; x += 2) g.fillRect(x + ((i % 2) ? 0 : 1), i * bh, 1, 1);
    });
    // 낮게 걸린 해의 번짐
    g.fillStyle(0xfff3e4, 0.25); g.fillCircle(252, 74, 30);
    g.fillStyle(0xfff6ec, 0.4); g.fillCircle(252, 74, 18);
    g.fillStyle(0xfffaf2, 0.9); g.fillCircle(252, 74, 9);
  }

  drawMountains() {
    const g = this.add.graphics().setScrollFactor(0.12, 0).setDepth(-90);
    const base = 114;
    const peaks = [[10, 58, 46], [88, 40, 62], [160, 60, 44], [226, 34, 70], [312, 52, 56], [380, 44, 50]];
    peaks.forEach(([x, py, hw]) => {
      g.fillStyle(0xb48ebf, 1); g.fillTriangle(x - hw, base, x, py, x + hw, base);
      g.fillStyle(0xcfaad2, 1); g.fillTriangle(x - hw, base, x, py, x - Math.round(hw * 0.2), base);
      g.fillStyle(0x9c78ac, 1); g.fillTriangle(x, py, x + hw, base, x + Math.round(hw * 0.5), base);
      g.fillStyle(0xe6cde2, 1); g.fillRect(x - 2, py + 1, 2, 2); g.fillRect(x - 4, py + 3, 3, 1);
      // 능선 결
      g.fillStyle(0xbf9cc8, 1);
      for (let k = 1; k < 4; k++) g.fillRect(x - Math.round(hw * 0.12 * k) - 1, py + 8 * k, 2, 1);
    });
    // 아래로 갈수록 짙어지는 대기 안개 (디더링)
    for (let y = 84; y < 118; y++) {
      const k = (y - 84) / 34;
      g.fillStyle(0xf4cbd1, 0.1 + k * 0.4);
      g.fillRect(-10, y, 420, 1);
    }
  }

  // 3단 명암으로 뭉친 구름
  makeCloud(key, w, h, count) {
    if (this.textures.exists(key)) return;
    const g = this.make.graphics({ add: false });
    const blobs = [];
    for (let i = 0; i < count; i++) {
      const r = this.rng.between(Math.floor(h * 0.25), Math.floor(h * 0.45));
      const cx = this.rng.between(r + 2, w - r - 2);
      const cy = this.rng.between(Math.floor(h * 0.45), h - r - 2);
      blobs.push([cx, cy, r]);
    }
    blobs.sort((a, b) => a[1] - b[1]);
    g.fillStyle(0xd9a6c2, 1); blobs.forEach(([x, y, r]) => g.fillCircle(x + 2, y + 2, r));
    g.fillStyle(0xf3d2da, 1); blobs.forEach(([x, y, r]) => g.fillCircle(x, y, r));
    g.fillStyle(0xfff4ef, 1); blobs.forEach(([x, y, r]) => g.fillCircle(x - 2, y - 2, Math.floor(r * 0.62)));
    g.fillStyle(0xffffff, 1); blobs.forEach(([x, y, r]) => g.fillRect(x - Math.floor(r * 0.5), y - Math.floor(r * 0.6), 2, 1));
    g.generateTexture(key, w, h);
    g.destroy();
  }

  makeClouds() {
    this.makeCloud('cloudA', 110, 46, 9);
    this.makeCloud('cloudB', 80, 34, 7);
    this.makeCloud('cloudC', 150, 56, 12);
    this.makeCloud('cloudD', 60, 26, 5);
    this.clouds = [
      ['cloudC', 10, 16, 3.2], ['cloudA', 150, 6, 4.5], ['cloudB', 260, 30, 5.5], ['cloudD', 340, 12, 6.5], ['cloudA', 420, 36, 3.8],
    ].map(([key, x, y, speed]) => ({ img: this.add.image(x, y, key).setOrigin(0).setScrollFactor(0.2, 0).setDepth(-85), x, speed }));
  }

  drawHills() {
    // 먼 언덕(분홍빛 보라)
    const g1 = this.add.graphics().setScrollFactor(0.4, 0).setDepth(-80);
    for (let x = 0; x < 500; x++) {
      const y = Math.round(98 + 6 * Math.sin(x / 37) + 4 * Math.sin(x / 13 + 1));
      g1.fillStyle(0xa983ab, 1); g1.fillRect(x, y, 1, H - y);
      g1.fillStyle(0xc39dc2, 1); g1.fillRect(x, y, 1, 1);
    }
    for (let i = 0; i < 26; i++) {
      const x = this.rng.between(0, 500);
      const y = Math.round(98 + 6 * Math.sin(x / 37) + 4 * Math.sin(x / 13 + 1));
      g1.fillStyle(0x93719b, 1); g1.fillCircle(x, y - 2, this.rng.between(2, 4));
      g1.fillStyle(0xb38fb6, 1); g1.fillRect(x - 1, y - 4, 1, 1);
    }
    // 가까운 언덕(세이지 그린)
    const g2 = this.add.graphics().setScrollFactor(0.7, 0).setDepth(-70);
    for (let x = 0; x < 600; x++) {
      const y = Math.round(108 + 5 * Math.sin(x / 29 + 2) + 3 * Math.sin(x / 11));
      g2.fillStyle(0x7f9c7a, 1); g2.fillRect(x, y, 1, H - y);
      g2.fillStyle(0x9dbb8c, 1); g2.fillRect(x, y, 1, 1);
    }
    for (let i = 0; i < 18; i++) {
      const x = this.rng.between(0, 600);
      const y = Math.round(108 + 5 * Math.sin(x / 29 + 2) + 3 * Math.sin(x / 11));
      const r = this.rng.between(3, 6);
      g2.fillStyle(0x5f7d62, 1); g2.fillCircle(x + 1, y - r + 1, r);
      g2.fillStyle(0x7c9c74, 1); g2.fillCircle(x, y - r, r);
      g2.fillStyle(0xa0c08a, 1); g2.fillCircle(x - 1, y - r - 1, Math.max(1, r - 3));
      g2.fillStyle(0x4f5f4a, 1); g2.fillRect(x, y - 1, 1, 2);
    }
  }

  // ---------- 소품 ----------
  drawProps() {
    const g = this.add.graphics().setDepth(-20);
    this.drawFence(g, 0, 40);
    this.drawWindmill(g, 70);
    this.drawFence(g, 92, 160);
    this.drawSignpost(g, 196);
    this.drawHay(g);
    this.drawCottage(g, 360);
    this.drawFence(g, 458, 530);
    this.drawTree(g, 576);
    this.drawFence(g, 610, 640);
  }

  drawFence(g, x0, x1) {
    g.fillStyle(0x6a4430, 1); g.fillRect(x0, GROUND - 9, x1 - x0, 1); g.fillRect(x0, GROUND - 4, x1 - x0, 1);
    g.fillStyle(0x9a6a48, 1); g.fillRect(x0, GROUND - 10, x1 - x0, 1); g.fillRect(x0, GROUND - 5, x1 - x0, 1);
    for (let x = x0 + 2; x < x1; x += 12) {
      g.fillStyle(0x3b2433, 1); g.fillRect(x - 1, GROUND - 13, 4, 13);
      g.fillStyle(0x8a5a3e, 1); g.fillRect(x, GROUND - 12, 2, 12);
      g.fillStyle(0xb88a62, 1); g.fillRect(x, GROUND - 12, 1, 1);
    }
  }

  drawWindmill(g, cx) {
    const top = 62;
    g.fillStyle(0x3b2433, 1);
    g.fillPoints([{ x: cx - 13, y: GROUND }, { x: cx - 8, y: top - 1 }, { x: cx + 8, y: top - 1 }, { x: cx + 13, y: GROUND }], true);
    g.fillStyle(0x9b6b4c, 1);
    g.fillPoints([{ x: cx - 12, y: GROUND }, { x: cx - 7, y: top }, { x: cx + 7, y: top }, { x: cx + 12, y: GROUND }], true);
    g.fillStyle(0xbd8b63, 1);
    g.fillPoints([{ x: cx - 12, y: GROUND }, { x: cx - 7, y: top }, { x: cx - 3, y: top }, { x: cx - 7, y: GROUND }], true);
    g.fillStyle(0x7a5038, 1);
    g.fillPoints([{ x: cx + 4, y: top }, { x: cx + 7, y: top }, { x: cx + 12, y: GROUND }, { x: cx + 7, y: GROUND }], true);
    g.fillStyle(0x7a5038, 1);
    for (let y = top + 6; y < GROUND; y += 7) {
      const hw = 7 + Math.round((y - top) / (GROUND - top) * 5);
      g.fillRect(cx - hw, y, hw * 2, 1);
    }
    g.fillStyle(0x3b2433, 1); g.fillRect(cx - 4, GROUND - 13, 8, 13);
    g.fillStyle(0x6a4430, 1); g.fillRect(cx - 3, GROUND - 12, 6, 12);
    g.fillStyle(0xffd88a, 1); g.fillRect(cx - 2, 80, 4, 5);
    g.fillStyle(0x3b2433, 1); g.fillRect(cx, 80, 1, 5);
    // 지붕
    g.fillStyle(0x3b2433, 1); g.fillTriangle(cx - 10, top + 1, cx, top - 11, cx + 10, top + 1);
    g.fillStyle(0x9c5062, 1); g.fillTriangle(cx - 9, top, cx, top - 10, cx + 9, top);
    g.fillStyle(0xbb6c7c, 1); g.fillTriangle(cx - 9, top, cx, top - 10, cx - 2, top);
    // 날개 (회전)
    this.windmillBlades = this.add.graphics().setDepth(-19).setPosition(cx, top - 3);
    const b = this.windmillBlades;
    for (let k = 0; k < 4; k++) {
      b.save();
      b.rotateCanvas(k * Math.PI / 2);
      b.fillStyle(0x3b2433, 1); b.fillRect(-1, -27, 3, 27);
      b.fillStyle(0x8a5a3e, 1); b.fillRect(0, -26, 1, 26);
      b.fillStyle(0xf1e3d0, 1); b.fillRect(2, -25, 5, 17);
      b.fillStyle(0xd8c2aa, 1); b.fillRect(2, -20, 5, 1); b.fillRect(2, -14, 5, 1); b.fillRect(4, -25, 1, 17);
      b.restore();
    }
    b.fillStyle(0x3b2433, 1); b.fillRect(-2, -2, 4, 4);
  }

  drawSignpost(g, x) {
    g.fillStyle(0x3b2433, 1); g.fillRect(x - 1, GROUND - 20, 4, 20); g.fillRect(x - 10, GROUND - 21, 22, 8);
    g.fillStyle(0x8a5a3e, 1); g.fillRect(x, GROUND - 19, 2, 19);
    g.fillStyle(0xc0946a, 1); g.fillRect(x - 9, GROUND - 20, 20, 6);
    g.fillStyle(0x9a6a48, 1); g.fillRect(x - 9, GROUND - 15, 20, 1);
    g.fillStyle(0x3b2433, 1); g.fillRect(x - 6, GROUND - 18, 10, 1); g.fillRect(x + 4, GROUND - 19, 1, 3); g.fillRect(x + 5, GROUND - 18, 1, 1);
  }

  hayBale(g, x, y) {
    g.fillStyle(0x3b2433, 1); g.fillRect(x - 1, y - 1, 22, 14);
    g.fillStyle(0xdcb45c, 1); g.fillRect(x, y, 20, 12);
    g.fillStyle(0xf0d283, 1); g.fillRect(x, y, 20, 1); g.fillRect(x + 2, y + 3, 3, 1); g.fillRect(x + 11, y + 5, 2, 1);
    g.fillStyle(0xa8822f, 1); g.fillRect(x, y + 11, 20, 1); g.fillRect(x + 6, y, 1, 12); g.fillRect(x + 14, y, 1, 12);
    g.fillStyle(0xc49a44, 1); g.fillRect(x + 8, y + 8, 2, 1); g.fillRect(x + 16, y + 3, 2, 1);
  }

  drawHay(g) {
    this.hayBale(g, 236, GROUND - 12);
    this.hayBale(g, 258, GROUND - 12);
    this.hayBale(g, 247, GROUND - 24);
    // 위에 올라설 수 있는 발판
    this.platforms = this.physics.add.staticGroup();
    [[257, GROUND - 12, 42], [257, GROUND - 24, 20]].forEach(([cx, y, w]) => {
      const z = this.add.zone(cx, y + 2, w, 4);
      this.physics.add.existing(z, true);
      z.body.checkCollision.down = false; z.body.checkCollision.left = false; z.body.checkCollision.right = false;
      this.platforms.add(z);
    });
  }

  drawCottage(g, x) {
    const wallTop = 92;
    // 굴뚝 (지붕 뒤)
    g.fillStyle(0x3b2433, 1); g.fillRect(x + 49, 65, 9, 20);
    g.fillStyle(0x9a5e54, 1); g.fillRect(x + 50, 66, 7, 19);
    g.fillStyle(0x7a4444, 1); g.fillRect(x + 50, 70, 7, 1); g.fillRect(x + 50, 75, 7, 1); g.fillRect(x + 53, 66, 1, 4);
    g.fillStyle(0x6a3a3a, 1); g.fillRect(x + 49, 65, 9, 2);
    // 벽
    g.fillStyle(0x3b2433, 1); g.fillRect(x - 1, wallTop - 1, 66, GROUND - wallTop + 1);
    g.fillStyle(0xecdcc6, 1); g.fillRect(x, wallTop, 64, GROUND - wallTop);
    g.fillStyle(0xd6c0a8, 1); g.fillRect(x + 56, wallTop, 8, GROUND - wallTop);
    g.fillStyle(0x7a4f3a, 1);
    [0, 20, 44, 62].forEach((bx) => g.fillRect(x + bx, wallTop, 2, GROUND - wallTop));
    g.fillRect(x, wallTop + 12, 64, 2);
    // 창문 (따뜻한 불빛)
    [[x + 6, 99], [x + 47, 99]].forEach(([wx, wy]) => {
      g.fillStyle(0x7a4f3a, 1); g.fillRect(wx - 1, wy - 1, 12, 11);
      g.fillStyle(0xffd27a, 1); g.fillRect(wx, wy, 10, 9);
      g.fillStyle(0xfff0c0, 1); g.fillRect(wx + 1, wy + 1, 3, 2);
      g.fillStyle(0x7a4f3a, 1); g.fillRect(wx + 4, wy, 2, 9); g.fillRect(wx, wy + 4, 10, 1);
      g.fillStyle(0x6a3a3a, 1); g.fillRect(wx - 1, wy + 10, 12, 2);
      g.fillStyle(0xf49ac0, 1); g.fillRect(wx, wy + 9, 1, 1); g.fillRect(wx + 4, wy + 9, 1, 1); g.fillRect(wx + 8, wy + 9, 1, 1);
      g.fillStyle(0x6ab565, 1); g.fillRect(wx + 2, wy + 9, 1, 1); g.fillRect(wx + 6, wy + 9, 1, 1);
    });
    // 문
    g.fillStyle(0x3b2433, 1); g.fillRect(x + 25, 103, 14, GROUND - 103);
    g.fillStyle(0x8a5a3e, 1); g.fillRect(x + 26, 104, 12, GROUND - 104);
    g.fillStyle(0xa8724c, 1); g.fillRect(x + 26, 104, 1, GROUND - 104); g.fillRect(x + 31, 104, 1, GROUND - 104);
    g.fillStyle(0xf2b54a, 1); g.fillRect(x + 35, 112, 1, 1);
    // 지붕
    const rx0 = x - 7; const rx1 = x + 71; const peak = 64; const mid = (rx0 + rx1) / 2;
    g.fillStyle(0x3b2433, 1); g.fillTriangle(rx0 - 1, wallTop + 2, mid, peak - 1, rx1 + 1, wallTop + 2);
    g.fillStyle(0x9c5062, 1); g.fillTriangle(rx0, wallTop + 1, mid, peak, rx1, wallTop + 1);
    g.fillStyle(0xb86a78, 1); g.fillTriangle(rx0, wallTop + 1, mid, peak, mid, wallTop + 1);
    g.fillStyle(0x7e3e52, 1);
    for (let y = peak + 5; y <= wallTop; y += 5) {
      const hw = Math.round((y - peak) / (wallTop + 1 - peak) * (mid - rx0));
      g.fillRect(Math.round(mid - hw), y, hw * 2, 1);
    }
    g.fillStyle(0x6a3446, 1); g.fillRect(rx0 - 1, wallTop + 1, rx1 - rx0 + 2, 2);
    g.fillStyle(0xd07f8e, 1); g.fillRect(mid - 1, peak, 2, 1);
    this.chimney = { x: x + 53, y: 63 };
  }

  drawTree(g, cx) {
    g.fillStyle(0x3b2433, 1);
    g.fillPoints([{ x: cx - 8, y: GROUND }, { x: cx - 4, y: 78 }, { x: cx + 4, y: 78 }, { x: cx + 8, y: GROUND }], true);
    g.fillStyle(0x6b4038, 1);
    g.fillPoints([{ x: cx - 7, y: GROUND }, { x: cx - 3, y: 78 }, { x: cx + 3, y: 78 }, { x: cx + 7, y: GROUND }], true);
    g.fillStyle(0x8a5a48, 1); g.fillRect(cx - 3, 82, 2, GROUND - 82);
    g.fillStyle(0x52302c, 1); g.fillRect(cx + 3, 86, 1, GROUND - 86); g.fillRect(cx - 9, GROUND - 2, 4, 2); g.fillRect(cx + 6, GROUND - 2, 4, 2);
    g.lineStyle(3, 0x3b2433, 1); g.lineBetween(cx - 1, 86, cx - 20, 68); g.lineBetween(cx + 1, 82, cx + 18, 64);
    g.lineStyle(1, 0x6b4038, 1); g.lineBetween(cx - 1, 86, cx - 20, 68); g.lineBetween(cx + 1, 82, cx + 18, 64);
    const clusters = [[cx - 22, 62, 13], [cx, 50, 18], [cx + 20, 58, 14], [cx - 10, 72, 11], [cx + 14, 72, 11], [cx - 32, 72, 8], [cx + 32, 70, 8], [cx - 4, 64, 12]];
    g.fillStyle(0x3b2433, 1); clusters.forEach(([x, y, r]) => g.fillCircle(x + 1, y + 2, r + 1));
    g.fillStyle(0xc87596, 1); clusters.forEach(([x, y, r]) => g.fillCircle(x + 1, y + 2, r));
    g.fillStyle(0xe89bb7, 1); clusters.forEach(([x, y, r]) => g.fillCircle(x, y, r - 1));
    g.fillStyle(0xf9c8d6, 1); clusters.forEach(([x, y, r]) => g.fillCircle(x - 3, y - 3, Math.floor(r * 0.55)));
    for (let i = 0; i < 40; i++) {
      const [x, y, r] = this.rng.pick(clusters);
      g.fillStyle(this.rng.pick([0xffe6ee, 0xc87596, 0xfbd8e2]), 1);
      g.fillRect(x + this.rng.between(-r + 2, r - 2), y + this.rng.between(-r + 2, r - 2), 1, 1);
    }
    this.treeBox = { x: cx - 40, y: 40, w: 80, h: 40 };
  }

  // ---------- 땅 ----------
  drawGround() {
    if (!this.textures.exists('tile')) {
      const g = this.make.graphics({ add: false });
      g.fillStyle(0x4b3343, 1); g.fillRect(0, 7, 16, 19);
      g.fillStyle(0x5f4456, 1); g.fillRect(3, 13, 3, 2); g.fillRect(10, 19, 2, 2); g.fillRect(6, 23, 3, 1);
      g.fillStyle(0x72546a, 1); g.fillRect(3, 13, 1, 1); g.fillRect(10, 19, 1, 1);
      g.fillStyle(0x352330, 1); g.fillRect(12, 11, 2, 1); g.fillRect(1, 20, 2, 1); g.fillRect(7, 16, 1, 1);
      g.fillStyle(0x4f9a5e, 1); g.fillRect(0, 2, 16, 6);
      g.fillStyle(0x3b7a52, 1); g.fillRect(0, 7, 16, 1); g.fillRect(2, 8, 1, 2); g.fillRect(7, 8, 1, 1); g.fillRect(12, 8, 1, 3);
      g.fillStyle(0x7cc46a, 1); g.fillRect(0, 2, 16, 1);
      [1, 4, 6, 9, 13, 15].forEach((x) => g.fillRect(x, 1, 1, 1));
      [4, 13].forEach((x) => g.fillRect(x, 0, 1, 1));
      g.fillStyle(0x6ab565, 1); g.fillRect(3, 4, 1, 1); g.fillRect(10, 3, 2, 1); g.fillRect(14, 5, 1, 1);
      g.generateTexture('tile', 16, 26);
      g.destroy();
    }
    this.add.tileSprite(0, GROUND - 2, WORLD_W, 26, 'tile').setOrigin(0).setDepth(-10);

    // 바닥 꽃과 돌
    const f = this.add.graphics().setDepth(-9);
    for (let i = 0; i < 70; i++) {
      const x = this.rng.between(0, WORLD_W);
      const c = this.rng.pick([0xffffff, 0xf7d36a, 0xf49ac0, 0xc9a6f0]);
      f.fillStyle(0x3b7a52, 1); f.fillRect(x, GROUND - 1, 1, 2);
      f.fillStyle(c, 1); f.fillRect(x, GROUND - 2, 1, 1);
      if (this.rng.frac() < 0.4) f.fillRect(x - 1, GROUND - 2, 1, 1);
    }
    for (let i = 0; i < 8; i++) {
      const x = this.rng.between(0, WORLD_W);
      f.fillStyle(0x3b2433, 1); f.fillRect(x - 1, GROUND - 3, 7, 4);
      f.fillStyle(0x9a8aa0, 1); f.fillRect(x, GROUND - 2, 5, 3);
      f.fillStyle(0xc2b4c6, 1); f.fillRect(x, GROUND - 2, 3, 1);
    }

    this.ground = this.add.zone(WORLD_W / 2, GROUND + 10, WORLD_W, 20);
    this.physics.add.existing(this.ground, true);

    // 앞쪽에서 흔들릴 풀잎 데이터
    this.blades = [];
    for (let x = 0; x < WORLD_W; x += 3) {
      if (this.rng.frac() < 0.55) this.blades.push({ x: x + this.rng.between(0, 2), h: this.rng.between(2, 6), ph: this.rng.frac() * 6 });
    }
  }

  drawFrontGrass(t) {
    const g = this.frontGrass;
    g.clear();
    const view = this.cameras.main.worldView;
    for (const b of this.blades) {
      if (b.x < view.x - 4 || b.x > view.right + 4) continue;
      const sway = Math.round(Math.sin(t * 2.2 + b.x * 0.12 + b.ph) * 0.9);
      const base = GROUND + 4;
      g.fillStyle(0x3b7a52, 1); g.fillRect(b.x, base - b.h + 2, 1, b.h - 1);
      g.fillStyle(0x7cc46a, 1); g.fillRect(b.x + (b.h > 3 ? sway : 0), base - b.h + 1, 1, 2);
    }
  }

  // ---------- 생물 ----------
  spawnCritters() {
    this.granny = this.add.sprite(452, GROUND + 1, 'granny').setOrigin(0.5, 1).setDepth(5);
    this.granny.play('granny-sweep');
    this.granny.on('animationupdate', (anim, frame) => {
      if (anim.key === 'granny-sweep' && (frame.textureFrame == 0 || frame.textureFrame == 2)) {
        this.audio.swish(1 - Math.abs(this.player.x - this.granny.x) / 170);
      }
    });
    this.grannyState = { mode: 'sweep', timer: 5, line: 0 };

    this.cat = this.add.sprite(257, GROUND - 23, 'cat').setOrigin(0.5, 1).setDepth(5);
    this.cat.play('cat-idle');

    this.chickens = [
      { x: 296, min: 284, max: 340 },
      { x: 326, min: 290, max: 346 },
    ].map((c) => {
      const s = this.add.sprite(c.x, GROUND + 1, 'chicken').setOrigin(0.5, 1).setDepth(6);
      s.play('chick-stand');
      return { s, min: c.min, max: c.max, mode: 'stand', timer: this.rng.realInRange(0.5, 2), dir: -1 };
    });

    this.butterflies = [
      ['bfly-pink', 150, 108], ['bfly-yellow', 330, 104], ['bfly-pink', 520, 100],
    ].map(([key, x, y], i) => {
      const s = this.add.sprite(x, y, key).setDepth(7);
      s.play({ key, startFrame: i % 2 });
      return { s, x, y, ph: i * 2.1 };
    });
  }

  spawnPlayer() {
    this.player = this.physics.add.sprite(140, GROUND - 12, 'hero').setDepth(10);
    this.player.body.setSize(6, 20).setOffset(5, 4);
    this.player.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, this.ground);
    this.physics.add.collider(this.player, this.platforms);
    this.player.play('hero-idle');
    this.player.on('animationupdate', (anim, frame) => {
      if ((anim.key === 'hero-walk' || anim.key === 'hero-run') && (frame.textureFrame == 3 || frame.textureFrame == 5)) {
        this.audio.footstep(anim.key === 'hero-run');
      }
    });
    this.idleTime = 0;
    this.stretched = false;
    this.wasAir = false;
  }

  addParticles() {
    // 벚꽃잎
    const tb = this.treeBox;
    this.add.particles(0, 0, 'petal', {
      x: { min: tb.x, max: tb.x + tb.w }, y: { min: tb.y, max: tb.y + tb.h },
      speedX: { min: -22, max: -8 }, speedY: { min: 6, max: 14 },
      lifespan: 6000, frequency: 280, alpha: { start: 1, end: 0.6 },
    }).setDepth(40);
    // 굴뚝 연기
    this.add.particles(this.chimney.x, this.chimney.y, 'smoke', {
      speedY: { min: -10, max: -6 }, speedX: { min: -6, max: -2 },
      lifespan: 3200, frequency: 320, scale: { start: 1, end: 3 }, alpha: { start: 0.55, end: 0 },
    }).setDepth(-21);
    // 착지 먼지
    this.dust = this.add.particles(0, 0, 'dust', {
      speedX: { min: -18, max: 18 }, speedY: { min: -8, max: -2 },
      lifespan: 350, alpha: { start: 0.8, end: 0 }, emitting: false,
    }).setDepth(11);
  }

  // ---------- 카메라 / 입력 / UI ----------
  setupCamera() {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_W, H);
    cam.startFollow(this.player, true, 0.1, 0.1);
    cam.setRoundPixels(true);
  }

  setupInput() {
    this.keys = this.input.keyboard.addKeys('A,D,W,LEFT,RIGHT,UP,SPACE,SHIFT,E,M');
    this.keys.M.on('down', () => {
      this.audio.start();
      const muted = this.audio.toggleMute();
      document.getElementById('sound').textContent = muted ? '소리 꺼짐 (M)' : '소리 켜짐 (M)';
    });
  }

  setupUI() {
    this.ui = {
      bubble: document.getElementById('bubble'),
      prompt: document.getElementById('prompt'),
    };
    this.bubbleTarget = null;
    this.bubbleTimer = 0;
    this.events.once('shutdown', () => { this.ui.bubble.style.display = 'none'; this.ui.prompt.style.display = 'none'; });
  }

  toScreen(wx, wy) {
    const rect = this.game.canvas.getBoundingClientRect();
    const z = rect.width / W;
    const view = this.cameras.main.worldView;
    return [rect.left + (wx - view.x) * z, rect.top + (wy - view.y) * z];
  }

  // 한 글자씩 찍히는 대사 + 타자음 (pitch 0이면 소리 없음)
  say(target, text, seconds, pitch) {
    this.ui.bubble.textContent = '';
    this.ui.bubble.style.display = 'block';
    this.bubbleTarget = target;
    this.bubbleTimer = seconds;
    this.typing = { text, i: 0, acc: 0, pitch };
  }

  scheduleBirds() {
    this.time.delayedCall(this.rng.between(3000, 7000), () => {
      const n = this.rng.between(3, 5);
      const baseY = this.rng.between(18, 40);
      const cam = this.cameras.main;
      [0, 900, 2200, 3600].forEach((ms) => this.time.delayedCall(ms, () => this.audio.chirp(0.8)));
      for (let i = 0; i < n; i++) {
        const b = this.add.sprite(cam.scrollX * 0.5 + W + 10 + i * 9, baseY + (i % 2) * 5 + i * 2, 'bird')
          .setScrollFactor(0.5, 0).setDepth(-60);
        b.play({ key: 'bird-fly', startFrame: i % 2 });
        this.tweens.add({ targets: b, x: b.x - W - 60, duration: 9000 + i * 300, onComplete: () => b.destroy() });
        this.tweens.add({ targets: b, y: b.y - 4, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
      this.scheduleBirds();
    });
  }

  // ---------- 업데이트 ----------
  setAnim(key) {
    if (this.player.anims.currentAnim?.key !== key || !this.player.anims.isPlaying) this.player.play(key);
  }

  updatePlayer(dt) {
    const k = this.keys;
    const b = this.player.body;
    const dir = ((k.D.isDown || k.RIGHT.isDown) ? 1 : 0) - ((k.A.isDown || k.LEFT.isDown) ? 1 : 0);
    const run = k.SHIFT.isDown;
    const onGround = b.blocked.down || b.touching.down;
    const JD = Phaser.Input.Keyboard.JustDown;
    const jump = JD(k.SPACE) || JD(k.W) || JD(k.UP);

    b.setVelocityX(dir * (run ? 105 : 60));
    if (jump && onGround) { b.setVelocityY(-215); this.audio.jump(); }
    if (dir) this.player.setFlipX(dir < 0);

    if (this.wasAir && onGround) { this.dust.explode(6, this.player.x, this.player.body.bottom); this.audio.land(); }
    this.wasAir = !onGround;
    if (run && dir && onGround && Math.random() < 0.15) this.dust.explode(1, this.player.x - dir * 4, this.player.body.bottom);

    if (dir || jump || !onGround) { this.idleTime = 0; this.stretched = false; }

    if (!onGround) this.setAnim('hero-jump');
    else if (dir) this.setAnim(run ? 'hero-run' : 'hero-walk');
    else {
      // 대기 모션: 숨쉬기/깜빡임 -> 5초 뒤 기지개 -> 12초 뒤 앉아서 쉬기
      this.idleTime += dt;
      const cur = this.player.anims.currentAnim?.key;
      if (this.idleTime > 12) this.setAnim('hero-sit');
      else if (this.idleTime > 5 && !this.stretched) { this.stretched = true; this.player.play('hero-stretch'); }
      else if (!(cur === 'hero-stretch' && this.player.anims.isPlaying)) this.setAnim('hero-idle');
    }
  }

  updateGranny(dt) {
    const s = this.grannyState;
    const near = Math.abs(this.player.x - this.granny.x) < 30;
    if (near) {
      if (s.mode !== 'rest') { s.mode = 'rest'; this.granny.play('granny-rest'); }
      this.granny.setFlipX(this.player.x < this.granny.x);
      s.timer = 3;
      return;
    }
    s.timer -= dt;
    if (s.timer <= 0) {
      s.mode = s.mode === 'sweep' ? 'rest' : 'sweep';
      s.timer = s.mode === 'sweep' ? this.rng.realInRange(4, 7) : this.rng.realInRange(2, 3.5);
      this.granny.play(s.mode === 'sweep' ? 'granny-sweep' : 'granny-rest');
      this.granny.setFlipX(false);
    }
  }

  updateChickens(dt) {
    for (const c of this.chickens) {
      const s = c.s;
      const dist = this.player.x - s.x;
      if (Math.abs(dist) < 18 && Math.abs(this.player.body.velocity.x) > 80 && c.mode !== 'flee') {
        c.mode = 'flee'; c.dir = dist > 0 ? -1 : 1; c.timer = 0.8; s.play('chick-walk'); s.anims.timeScale = 2;
        this.audio.cluck(true);
      }
      c.timer -= dt;
      if (c.mode === 'walk' || c.mode === 'flee') {
        s.x += c.dir * (c.mode === 'flee' ? 45 : 14) * dt;
        if (s.x < c.min || s.x > c.max) { s.x = Phaser.Math.Clamp(s.x, c.min, c.max); c.timer = 0; }
        s.setFlipX(c.dir > 0);
      }
      if (c.mode === 'peck' && !s.anims.isPlaying) c.timer = Math.min(c.timer, 0);
      if (c.timer <= 0) {
        s.anims.timeScale = 1;
        const r = this.rng.frac();
        if (r < 0.4) { c.mode = 'walk'; c.dir = this.rng.pick([-1, 1]); c.timer = this.rng.realInRange(0.8, 2); s.play('chick-walk'); }
        else if (r < 0.8) {
          c.mode = 'peck'; c.timer = 1.2; s.play('chick-peck');
          if (this.rng.frac() < 0.35 && Math.abs(this.player.x - s.x) < 200) this.audio.cluck(false);
        }
        else { c.mode = 'stand'; c.timer = this.rng.realInRange(0.6, 1.5); s.play('chick-stand'); }
      }
    }
  }

  updateInteract() {
    const px = this.player.x;
    let target = null;
    if (Math.abs(px - this.granny.x) < 30) target = 'granny';
    else if (Math.abs(px - this.cat.x) < 22) target = 'cat';

    const prompt = this.ui.prompt;
    if (target && !this.bubbleTarget) {
      const obj = target === 'granny' ? this.granny : this.cat;
      const [sx, sy] = this.toScreen(obj.x, obj.y - obj.height - 3);
      prompt.style.display = 'block';
      prompt.style.left = `${sx}px`; prompt.style.top = `${sy}px`;
    } else prompt.style.display = 'none';

    if (target && Phaser.Input.Keyboard.JustDown(this.keys.E)) {
      if (target === 'granny') {
        this.say(this.granny, GRANNY_LINES[this.grannyState.line % GRANNY_LINES.length], 2.2, 300);
        this.grannyState.line++;
      } else {
        this.cat.play('cat-happy');
        this.cat.once('animationcomplete', () => this.cat.play('cat-idle'));
        this.say(this.cat, '냐아~', 1.2, 0);
        this.audio.meow();
      }
    }
  }

  updateBubble(dt) {
    if (!this.bubbleTarget) return;
    const ty = this.typing;
    if (ty && ty.i < ty.text.length) {
      ty.acc += dt;
      while (ty.acc > 0.045 && ty.i < ty.text.length) {
        ty.acc -= 0.045;
        const ch = ty.text[ty.i++];
        if (ty.pitch && ch !== ' ' && ty.i % 2) this.audio.blip(ty.pitch);
      }
      this.ui.bubble.textContent = ty.text.slice(0, ty.i);
    } else this.bubbleTimer -= dt;
    const o = this.bubbleTarget;
    const [sx, sy] = this.toScreen(o.x, o.y - o.height - 4);
    this.ui.bubble.style.left = `${sx}px`;
    this.ui.bubble.style.top = `${sy}px`;
    if (this.bubbleTimer <= 0) { this.ui.bubble.style.display = 'none'; this.bubbleTarget = null; }
  }

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    this.t += dt;
    const t = this.t;

    this.updatePlayer(dt);
    this.updateGranny(dt);
    this.updateChickens(dt);
    this.updateInteract();
    this.updateBubble(dt);

    this.clouds.forEach((c) => {
      c.x -= c.speed * dt;
      const span = W + 260;
      const x = ((c.x % span) + span) % span - 160;
      c.img.x = Math.round(x);
    });
    this.butterflies.forEach((b) => {
      b.s.x = Math.round(b.x + Math.sin(t * 0.6 + b.ph) * 24);
      b.s.y = Math.round(b.y + Math.sin(t * 1.9 + b.ph) * 6);
    });
    this.windmillBlades.rotation = Math.floor(t * 6) / 6 * 0.6;
    this.drawFrontGrass(t);
  }
}

// 작은 파티클 텍스처
export function makeParticleTextures(scene) {
  if (scene.textures.exists('petal')) return;
  const g = scene.make.graphics({ add: false });
  g.fillStyle(0xf9c8d6, 1); g.fillRect(0, 0, 2, 1); g.fillStyle(0xe89bb7, 1); g.fillRect(1, 1, 1, 1);
  g.generateTexture('petal', 2, 2); g.clear();
  g.fillStyle(0xe9dbe6, 1); g.fillRect(0, 0, 2, 2);
  g.generateTexture('smoke', 2, 2); g.clear();
  g.fillStyle(0xd8c0a8, 1); g.fillRect(0, 0, 1, 1);
  g.generateTexture('dust', 1, 1);
  g.destroy();
}

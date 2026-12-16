import Phaser from 'phaser';
import { buildCharacters } from '../sprites.js';
import { paintScene, PARALLAX } from '../paint.js';
import GameAudio from '../audio.js';

// 노을 언덕 마을 — 640x288, 붓질 도트 배경(패럴랙스) + 외곽선은 캐릭터에만
export const W = 640;
export const H = 288;
const WORLD_W = 1280;
const GROUND = 252;
const STYLE_KEYS = ['dusk', 'golden', 'blue'];

const PROPS = [
  ['fence', 20, 260], ['bush', 70, 22, 501], ['bush', 300, 16, 511],
  ['house', 560], ['bush', 700, 18, 531],
  ['fence', 740, 900], ['tree', 1010, 601], ['bush', 1110, 20, 521], ['fence', 1150, 1280],
];

const GRANNY_LINES = [
  '어서 오렴. 오늘은 바람이 참 좋구나.',
  '저 벚나무는 우리 영감이 젊을 때 심은 거란다.',
  '꽃 질 때가 제일 예뻐. 천천히 쉬다 가렴.',
];

const TINT = { dusk: null, golden: 0xffe6c8, blue: 0x9ea6d8 };
const PETAL = { dusk: [0xf4c6d6, 0xd998b4], golden: [0xe8913f, 0xc8602f], blue: [0xb3a6d8, 0x8a7cb8] };

export default class VillageScene extends Phaser.Scene {
  constructor() {
    super('Village');
  }

  init(data) {
    const q = new URLSearchParams(location.search).get('style');
    this.styleKey = data?.style || (STYLE_KEYS.includes(q) ? q : 'dusk');
  }

  create() {
    this.rng = new Phaser.Math.RandomDataGenerator(['ch2-village']);
    // 소리 켜기/끄기는 main.js에서 브라우저 입력 이벤트로 직접 처리
    this.audio = window.__audio || (window.__audio = new GameAudio());
    buildCharacters(this);
    this.makeParticleTextures();
    this.physics.world.setBounds(0, 0, WORLD_W, H);

    this.paint();
    this.spawnCritters();
    this.spawnPlayer();
    this.addParticles();
    this.setupCamera();
    this.setupInput();
    this.setupUI();
    this.scheduleBirds();

    if (TINT[this.styleKey]) [this.player, this.granny, this.cat, ...this.chickens.map((c) => c.s)].forEach((s) => s.setTint(TINT[this.styleKey]));
    this.t = 0;
  }

  // ---------- 배경 그리기 ----------
  paint() {
    const { S, layers } = paintScene(this.styleKey, { W, H, ground: GROUND, worldW: WORLD_W, props: PROPS });
    this.S = S;
    const style = document.getElementById('style');
    if (style) style.textContent = `${S.name} · 1/2/3 화풍 전환`;

    const add = (name, depth, sf) => {
      if (!layers[name]) return null;
      const key = `${this.styleKey}-${name}`;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, layers[name].toCanvas());
      return this.add.image(0, 0, key).setOrigin(0).setDepth(depth).setScrollFactor(sf, 0);
    };
    add('sky', -100, 0);
    this.cloudImg = add('clouds', -95, PARALLAX.clouds);
    this.tweens.add({ targets: this.cloudImg, x: -180, duration: 140000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    add('far', -90, PARALLAX.far);
    add('near', -85, PARALLAX.near);
    add('hills', -80, PARALLAX.hills);
    add('hills2', -75, PARALLAX.hills2);
    add('props', -20, 1);
    const glow = add('glow', -19, 1);
    if (glow) glow.setAlpha(0.7).setBlendMode(Phaser.BlendModes.ADD);
    add('ground', -10, 1);
    add('front', 50, 1);
    const rays = add('rays', 45, 0);
    if (rays) rays.setAlpha(0.22).setBlendMode(Phaser.BlendModes.ADD);

    this.ground = this.add.zone(WORLD_W / 2, GROUND + 10, WORLD_W, 20);
    this.physics.add.existing(this.ground, true);
  }

  makeParticleTextures() {
    const [a, b] = PETAL[this.styleKey];
    const key = `petal-${this.styleKey}`;
    if (!this.textures.exists(key)) {
      const g = this.make.graphics({ add: false });
      g.fillStyle(a, 1); g.fillRect(0, 0, 2, 1); g.fillStyle(b, 1); g.fillRect(1, 1, 1, 1);
      g.generateTexture(key, 2, 2); g.destroy();
    }
    this.petalKey = key;
    if (this.textures.exists('smoke')) return;
    const g = this.make.graphics({ add: false });
    g.fillStyle(0xe9dbe6, 1); g.fillRect(0, 0, 2, 2);
    g.generateTexture('smoke', 2, 2); g.clear();
    g.fillStyle(0xd8c0a8, 1); g.fillRect(0, 0, 1, 1);
    g.generateTexture('dust', 1, 1);
    g.destroy();
  }

  // ---------- 생물 ----------
  spawnCritters() {
    this.granny = this.add.sprite(692, GROUND + 1, 'granny').setOrigin(0.5, 1).setDepth(5);
    this.granny.play('granny-sweep');
    this.granny.on('animationupdate', (anim, frame) => {
      if (anim.key === 'granny-sweep' && (frame.textureFrame == 0 || frame.textureFrame == 2)) {
        this.audio.swish(1 - Math.abs(this.player.x - this.granny.x) / 170);
      }
    });
    this.grannyState = { mode: 'sweep', timer: 5, line: 0 };

    this.cat = this.add.sprite(546, GROUND + 1, 'cat').setOrigin(0.5, 1).setDepth(5);
    this.cat.play('cat-idle');

    this.chickens = [
      { x: 400, min: 330, max: 520 },
      { x: 470, min: 340, max: 530 },
    ].map((c) => {
      const s = this.add.sprite(c.x, GROUND + 1, 'chicken').setOrigin(0.5, 1).setDepth(6);
      s.play('chick-stand');
      return { s, min: c.min, max: c.max, mode: 'stand', timer: this.rng.realInRange(0.5, 2), dir: -1 };
    });

    const bflyKeys = this.styleKey === 'blue' ? [] : [['bfly-pink', 300, 226], ['bfly-yellow', 860, 220], ['bfly-pink', 1100, 214]];
    this.butterflies = bflyKeys.map(([key, x, y], i) => {
      const s = this.add.sprite(x, y, key).setDepth(7);
      s.play({ key, startFrame: i % 2 });
      return { s, x, y, ph: i * 2.1 };
    });

    if (this.styleKey === 'blue') {
      for (let i = 0; i < 24; i++) {
        const f = this.add.rectangle(this.rng.between(20, WORLD_W - 20), this.rng.between(170, 245), 1, 1, 0xf6f19a).setDepth(25);
        const halo = this.add.circle(f.x, f.y, 3, 0xf6f19a, 0.25).setDepth(24).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: [f, halo], alpha: 0.1, duration: this.rng.between(600, 1400), yoyo: true, repeat: -1 });
        this.tweens.add({ targets: [f, halo], x: f.x + this.rng.between(-20, 20), y: f.y + this.rng.between(-10, 10), duration: this.rng.between(3000, 5000), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
    }
  }

  spawnPlayer() {
    this.player = this.physics.add.sprite(180, GROUND - 12, 'hero').setDepth(10);
    this.player.body.setSize(6, 20).setOffset(5, 4);
    this.player.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, this.ground);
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
    // 꽃잎 (나무 수관에서)
    this.add.particles(0, 0, this.petalKey, {
      x: { min: 960, max: 1070 }, y: { min: 130, max: 190 },
      speedX: { min: -24, max: -10 }, speedY: { min: 6, max: 14 },
      lifespan: 9000, frequency: 200,
    }).setDepth(40);
    // 굴뚝 연기
    this.add.particles(626, 170, 'smoke', {
      speedY: { min: -10, max: -6 }, speedX: { min: -6, max: -2 },
      lifespan: 3600, frequency: 300, scale: { start: 1, end: 3 }, alpha: { start: 0.45, end: 0 },
      tint: this.styleKey === 'blue' ? 0x8a8fb8 : 0xffffff,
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
    cam.startFollow(this.player, true, 0.08, 0.08);
    cam.setRoundPixels(true);
    cam.fadeIn(400, 20, 12, 20);
  }

  setupInput() {
    this.keys = this.input.keyboard.addKeys('A,D,W,LEFT,RIGHT,UP,SPACE,SHIFT,E');
    this.input.keyboard.on('keydown', (e) => {
      const idx = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
      if (idx < 0 || STYLE_KEYS[idx] === this.styleKey) return;
      try { history.replaceState(null, '', `?style=${STYLE_KEYS[idx]}`); } catch (err) { /* 미리보기 창 등에서는 무시 */ }
      this.scene.restart({ style: STYLE_KEYS[idx] });
    });
  }

  setupUI() {
    this.ui = {
      bubble: document.getElementById('bubble'),
      prompt: document.getElementById('prompt'),
    };
    this.bubbleTarget = null;
    this.bubbleTimer = 0;
    this.typing = null;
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
      const baseY = this.rng.between(30, 90);
      const cam = this.cameras.main;
      if (this.styleKey !== 'blue') [0, 900, 2200, 3600].forEach((ms) => this.time.delayedCall(ms, () => this.audio.chirp(0.8)));
      for (let i = 0; i < n; i++) {
        const b = this.add.sprite(cam.scrollX * 0.5 + W + 10 + i * 9, baseY + (i % 2) * 5 + i * 2, 'bird')
          .setScrollFactor(0.5, 0).setDepth(-60);
        if (TINT[this.styleKey]) b.setTint(TINT[this.styleKey]);
        b.play({ key: 'bird-fly', startFrame: i % 2 });
        this.tweens.add({ targets: b, x: b.x - W - 60, duration: 12000 + i * 300, onComplete: () => b.destroy() });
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
    const jumps = [JD(k.SPACE), JD(k.W), JD(k.UP)];
    const jump = jumps.some(Boolean);

    b.setVelocityX(dir * (run ? 105 : 60));
    if (jump && onGround) { b.setVelocityY(-215); this.audio.jump(); }
    if (dir) this.player.setFlipX(dir < 0);

    if (this.wasAir && onGround) { this.dust.explode(6, this.player.x, b.bottom); this.audio.land(); }
    this.wasAir = !onGround;
    if (run && dir && onGround && Math.random() < 0.15) this.dust.explode(1, this.player.x - dir * 4, b.bottom);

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
        } else { c.mode = 'stand'; c.timer = this.rng.realInRange(0.6, 1.5); s.play('chick-stand'); }
      }
    }
  }

  updateInteract() {
    const px = this.player.x;
    let target = null;
    if (Math.abs(px - this.granny.x) < 30) target = 'granny';
    else if (Math.abs(px - this.cat.x) < 22) target = 'cat';

    const pressE = Phaser.Input.Keyboard.JustDown(this.keys.E);
    const prompt = this.ui.prompt;
    if (target && !this.bubbleTarget) {
      const obj = target === 'granny' ? this.granny : this.cat;
      const [sx, sy] = this.toScreen(obj.x, obj.y - obj.height - 3);
      prompt.style.display = 'block';
      prompt.style.left = `${sx}px`; prompt.style.top = `${sy}px`;
    } else prompt.style.display = 'none';

    if (target && pressE) {
      if (target === 'granny') {
        this.say(this.granny, GRANNY_LINES[this.grannyState.line % GRANNY_LINES.length], 2.2, 300);
        this.grannyState.line++;
      } else {
        this.cat.play('cat-happy');
        this.cat.off('animationcomplete');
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

    this.butterflies.forEach((b) => {
      b.s.x = Math.round(b.x + Math.sin(t * 0.6 + b.ph) * 24);
      b.s.y = Math.round(b.y + Math.sin(t * 1.9 + b.ph) * 6);
    });
  }
}

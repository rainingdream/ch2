import Phaser from 'phaser';
import 'galmuri/dist/galmuri.css';
import { paintScene } from './paint.js';
import { buildCharacters } from './sprites.js';

// 화풍 시안 비교 페이지: lab.html?style=dusk | golden | blue  (숫자키 1/2/3으로 전환)
const W = 640;
const H = 288;
const GROUND = 252;
const KEYS = ['dusk', 'golden', 'blue'];

class StyleLab extends Phaser.Scene {
  constructor() { super('StyleLab'); }

  init(data) {
    const q = new URLSearchParams(location.search).get('style');
    this.styleKey = data.style || (KEYS.includes(q) ? q : 'dusk');
  }

  create() {
    buildCharacters(this);
    const { S, layers } = paintScene(this.styleKey, W, H, GROUND);
    document.getElementById('label').textContent = `${S.name}   (1/2/3 키로 전환)`;

    const order = ['sky', 'clouds', 'far', 'near', 'hills', 'hills2', 'props', 'glow', 'ground'];
    order.forEach((name, i) => {
      if (!layers[name]) return;
      const key = `${this.styleKey}-${name}`;
      if (this.textures.exists(key)) this.textures.remove(key);
      this.textures.addCanvas(key, layers[name].toCanvas());
      const img = this.add.image(0, 0, key).setOrigin(0).setDepth(i);
      if (name === 'glow') img.setAlpha(0.7).setBlendMode(Phaser.BlendModes.ADD);
      if (name === 'clouds') this.tweens.add({ targets: img, x: -40, duration: 60000, yoyo: true, repeat: -1 });
    });

    // 캐릭터 (외곽선은 캐릭터에만)
    const hero = this.add.sprite(232, GROUND + 1, 'hero').setOrigin(0.5, 1).setDepth(20).play('hero-idle');
    const granny = this.add.sprite(420, GROUND + 1, 'granny').setOrigin(0.5, 1).setDepth(20).play('granny-sweep');
    const cat = this.add.sprite(470, GROUND + 1, 'cat').setOrigin(0.5, 1).setDepth(20).setFlipX(false).play('cat-idle');
    const chick = this.add.sprite(160, GROUND + 1, 'chicken').setOrigin(0.5, 1).setDepth(20).play('chick-peck');
    this.time.addEvent({ delay: 1600, loop: true, callback: () => chick.play('chick-peck') });
    if (this.styleKey === 'blue') [hero, granny, cat, chick].forEach((s) => s.setTint(0x9aa2d6));
    if (this.styleKey === 'golden') [hero, granny, cat, chick].forEach((s) => s.setTint(0xffe2c0));

    ['front', 'rays'].forEach((name, i) => {
      if (!layers[name]) return;
      const key = `${this.styleKey}-${name}`;
      if (this.textures.exists(key)) this.textures.remove(key);
      this.textures.addCanvas(key, layers[name].toCanvas());
      const img = this.add.image(0, 0, key).setOrigin(0).setDepth(30 + i);
      if (name === 'rays') img.setAlpha(0.22).setBlendMode(Phaser.BlendModes.ADD);
    });

    if (this.styleKey === 'blue') this.addFireflies();
    if (this.styleKey !== 'blue') this.addPetals(S);

    this.input.keyboard.on('keydown', (e) => {
      const idx = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
      if (idx >= 0 && KEYS[idx] !== this.styleKey) {
        history.replaceState(null, '', `?style=${KEYS[idx]}`);
        this.scene.restart({ style: KEYS[idx] });
      }
    });
  }

  addFireflies() {
    for (let i = 0; i < 14; i++) {
      const f = this.add.rectangle(Phaser.Math.Between(20, 620), Phaser.Math.Between(170, 245), 1, 1, 0xf6f19a).setDepth(25);
      const halo = this.add.circle(f.x, f.y, 3, 0xf6f19a, 0.25).setDepth(24).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: [f, halo], alpha: 0.1, duration: Phaser.Math.Between(600, 1400), yoyo: true, repeat: -1 });
      this.tweens.add({ targets: [f, halo], x: f.x + Phaser.Math.Between(-20, 20), y: f.y + Phaser.Math.Between(-10, 10), duration: Phaser.Math.Between(3000, 5000), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
  }

  addPetals() {
    if (!this.textures.exists('labPetal')) {
      const g = this.make.graphics({ add: false });
      g.fillStyle(this.styleKey === 'golden' ? 0xe08a40 : 0xf4c6d6, 1); g.fillRect(0, 0, 2, 1); g.fillRect(1, 1, 1, 1);
      g.generateTexture('labPetal', 2, 2); g.destroy();
    }
    this.add.particles(0, 0, 'labPetal', {
      x: { min: 470, max: 570 }, y: { min: 130, max: 170 },
      speedX: { min: -24, max: -10 }, speedY: { min: 6, max: 14 }, lifespan: 9000, frequency: 220,
    }).setDepth(26);
  }
}

const zoomFor = () => Math.max(1, Math.floor(Math.min(window.innerWidth / W, window.innerHeight / H)));
const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: W, height: H, zoom: zoomFor(),
  backgroundColor: '#1b1420', pixelArt: true, roundPixels: true,
  scale: { mode: Phaser.Scale.NONE, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [StyleLab],
});
window.addEventListener('resize', () => game.scale.setZoom(zoomFor()));
window.__game = game;

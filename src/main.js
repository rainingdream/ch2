import Phaser from 'phaser';
import 'galmuri/dist/galmuri.css';
import VillageScene, { W, H } from './scenes/VillageScene.js';

// 픽셀이 고르게 보이도록 창 크기에 맞는 정수 배율로만 확대
const zoomFor = () => Math.max(1, Math.floor(Math.min(window.innerWidth / W, window.innerHeight / H)));

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  zoom: zoomFor(),
  backgroundColor: '#2a1b26',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.NONE, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { y: 600 }, debug: false } },
  scene: [VillageScene],
});

window.addEventListener('resize', () => game.scale.setZoom(zoomFor()));
window.__game = game;

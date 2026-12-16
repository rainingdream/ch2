import Phaser from 'phaser';
import NeonRooftopScene from './scenes/NeonRooftopScene.js';

// 320x180 저해상도로 그리고 화면에 맞춰 정수배 느낌으로 확대 (도트 감성)
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 320,
  height: 180,
  backgroundColor: '#05040c',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [NeonRooftopScene],
});

window.__game = game;

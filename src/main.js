import Phaser from 'phaser';
import 'galmuri/dist/galmuri.css';
import VillageScene, { W, H } from './scenes/VillageScene.js';
import GameAudio from './audio.js';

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

// 소리: 브라우저 자동재생 정책 때문에 실제 키/클릭 이벤트 안에서 바로 켜야 한다.
// (Phaser 입력은 다음 프레임에 처리돼서 브라우저가 사용자 입력으로 인정하지 않을 수 있음)
const audio = (window.__audio = new GameAudio());
const label = document.getElementById('sound');
const showLabel = () => { label.textContent = audio.muted ? '소리 꺼짐 (M)' : '소리 켜짐 (M)'; };
const unlock = () => {
  audio.start();
  if (audio.ctx && !audio.muted && audio.ctx.state !== 'running') audio.ctx.resume();
  if (audio.started) showLabel();
};
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') {
    if (e.repeat) return;
    if (!audio.started) unlock();
    else { audio.toggleMute(); showLabel(); }
    return;
  }
  unlock();
});
window.addEventListener('pointerdown', unlock);
window.addEventListener('touchstart', unlock);
window.__game = game;

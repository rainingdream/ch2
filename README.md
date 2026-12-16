# ch2 - Neon Rooftop

Phaser 3로 만든 도트 컷신 한 장면. 비 내리는 밤, 네온 도시 옥상 끝에 선 체인 의수의 주인공.

## 실행 (Codespaces)

```bash
npm install
npm run dev
```

포트 5173이 포워딩되면 브라우저로 열면 된다. 마우스를 움직이면 배경이 살짝 패럴랙스로 움직인다.

## 구조

- `src/main.js` - 게임 설정 (320x180 저해상도, pixelArt)
- `src/scenes/NeonRooftopScene.js` - 장면 전체 (하늘, 도시, 네온 간판, 드론, 옥상, 주인공, 비, 번개)

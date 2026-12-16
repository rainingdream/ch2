---
name: pixel-forge
description: ch2 Phaser 게임용 도트 스프라이트를 글자 격자로 직접 찍어 만들고, 품질 검사와 미리보기를 거쳐 Phaser 스프라이트시트로 내보낸다. 캐릭터, 소품, 애니메이션을 새로 그리거나 다듬을 때 쓴다.
---

# pixel-forge

절제되고 개성 있는 도트를 만들기 위한 스킬. 화면 없이 Codespaces에서 돌고, 네트워크와 유료 API를 쓰지 않는다.
필요한 것: python3, Pillow, numpy.

## 화풍 원칙 (짧게)

1. 실루엣이 먼저다. 큰 덩어리 하나(후드, 코트, 모자 등)를 과장하고 다리·팔은 가늘게. 1배 크기에서도 누군지 읽혀야 한다.
2. 몸의 대부분은 어둡고 단순한 명암 3~4단계로 누르고, 쨍한 포인트 색은 한두 군데(눈, 등불, 무기)에만. 포인트 면적은 5% 안팎.
3. 외곽선은 거의 쓰지 않는다. 형태는 명도 차이로 나눈다. 빛 받는 쪽에 1px 밝은 테두리를 조금만.
4. 그림자 쪽은 남보라로, 빛 쪽은 복숭아·노랑으로 색조를 돌린다. 같은 색의 명도만 바꾸지 않는다.
5. 캐릭터 하나는 12색 이내, 팔레트는 `palettes/forge32.hex` 안에서만.
6. 흑백으로 바꿔도 형태가 읽혀야 한다.
7. 애니메이션은 프레임 수보다 자세. 대기 4~6장, 걷기 4~6장이면 충분하다. 망토, 목도리, 머리카락은 몸보다 한 박자 늦게 움직인다.
8. 다른 게임의 캐릭터나 그림을 따라 그리지 않는다. 원칙만 쓰고 디자인은 늘 새로 만든다.

자세한 규칙은 필요할 때만 `rules.md`에서 해당 절만 읽는다.

## 작업 순서

1. 크기를 정한다. 주인공·NPC 32x32, 작은 생물 16x16, 큰 보스 48~64.
2. `art/<이름>.sprite.json`을 쓴다. 한 픽셀이 한 글자인 격자다.
   - `legend`: 글자 -> 팔레트 색(#rrggbb). `.`은 투명.
   - `base`: 기본 프레임 (height 줄, 각 줄 width 글자).
   - `parts`: 갈아 끼울 부품 격자 (`.`은 지움, `_`는 그대로 둠).
   - `frames`: 프레임마다 base에 적용할 ops 목록.
     - `{"shift":[x,y,w,h],"by":[dx,dy]}` 영역 옮기기 (숨쉬기, 흔들림)
     - `{"paste":"부품","at":[x,y]}` 부품 덮어쓰기 (다리 자세, 목도리)
     - `{"set":[[x,y,"글자"],...]}` 몇 픽셀 바꾸기 (눈 깜빡임)
   - `anims`: 이름 -> 프레임 이름 목록, frameRate, repeat.
   - 그리는 순서: 실루엣 -> 명암 덩어리 -> 포인트 색 -> 세부. 예시는 `art/lantern-keeper.sprite.json`.
3. 시트 만들기: `python .claude/skills/pixel-forge/tools/grid2sheet.py art/X.sprite.json -o public/assets/sprites`
4. 검사: `python .claude/skills/pixel-forge/tools/qc.py public/assets/sprites/X.png public/assets/sprites/X.json`
   - 모든 프레임 80점 이상, 외톨이·겹선·베개명암 0, 색 12 이하, 외곽선 60% 이하, 포인트 15% 이하, 명도대비 0.45 이상, 애니 무게중심 이동 2.5px 이하.
   - 요약만 읽고, 조언 줄에 나온 것부터 고친다.
5. 미리보기: `python .claude/skills/pixel-forge/tools/preview.py <png> <json> -o /tmp/preview.png`
   - 확대, 흑백, 실루엣, 실제 게임 배경 위 모습을 한 장으로 본다. 최종 확인 때 한 번만 연다.
6. Phaser에서 쓰기: `<name>.json`의 frameWidth/frameHeight로 `load.spritesheet`, anims 항목으로 `anims.create`.
   - 게임 설정은 `pixelArt: true`, `roundPixels: true`. 도트 스프라이트는 회전하지 않고, 확대는 정수 배율만.

## 토큰 아끼기

- 이 파일만으로 작업한다. `rules.md`는 막힐 때 해당 절만 본다.
- 검사 결과는 숫자 요약만 보고, 미리보기 이미지는 마지막에 한 번만 본다.
- 프레임은 통째로 다시 쓰지 말고 parts와 ops로 차이만 적는다.

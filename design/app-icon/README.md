# 앱 아이콘 원본: 가격표 단 달

2027-01-01에 예랑님이 고른 로고예요. 노란 초승달에 보라색 가격표가 달려 있어요. 달은 꿈이고, 가격표는 그 꿈을 사고판다는 뜻이에요. 바탕에는 별을 넣지 않고, 아래쪽 분홍빛을 줄인 차분한 남보라색이에요(예랑님이 A·B·C 가운데 B를 고름).

- `app-icon-2048.png`: 원본 그림.
- `scene.js`: 3D 장면(three.js). 맨 아래 `V`에 시안들이 있고, 지금 쓰는 것은 `tagB`예요. `tagA`는 아래쪽에 분홍빛이 도는 바탕, `tagC`는 달 뒤의 빛도 뺀 가장 단순한 바탕.
- `render.mjs`: 장면을 그림으로 저장해요.
- `apply.mjs`: 원본을 1024px로 줄이고 투명 채널을 빼서 앱 아이콘 파일(`ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`)로 저장해요.

## 다시 그리기

맥에 Chrome이 있어야 해요.

```bash
cd design/app-icon && npm install && node render.mjs tagB && cp out/tagB.png app-icon-2048.png
```

그다음 저장소 맨 위에서:

```bash
node design/app-icon/apply.mjs
```

아이콘이 바뀌면 앱을 다시 빌드해야 반영돼요(`.github/workflows/ios.yml`).

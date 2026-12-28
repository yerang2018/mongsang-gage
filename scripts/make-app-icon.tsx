// 아이폰 앱 아이콘과 시작 화면 그림을 만들어요 (먹보라 바탕에 초승달, 사이트의 달 표시와 같은 모양).
// 실행: npx tsx --tsconfig tsconfig.scripts.json scripts/make-app-icon.tsx
// 만든 뒤 아이콘의 투명 채널을 꼭 빼야 해요(애플이 거절함). 맥에서: sips로 jpeg로 바꿨다가 다시 png로 저장
import fs from "node:fs/promises";
import { ImageResponse } from "next/og";

const INK = "#403154";
const ASSETS = "ios/App/App/Assets.xcassets";

// src/app/moon-mark.tsx의 초승달과 작은 별. 아이콘에서는 선 대신 면으로 채워 작게 봐도 또렷하게
function Moon({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M18.4 14.4A7.6 7.6 0 0 1 9.6 5.6 7.7 7.7 0 1 0 18.4 14.4Z" fill={color} />
      <path d="M18 3.5v4M16 5.5h4" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

async function png(node: React.ReactElement, size: number, file: string) {
  const res = new ImageResponse(node, { width: size, height: size });
  await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
  console.log("저장:", file);
}

async function main() {
  // 아이콘: 애플이 모서리를 알아서 둥글게 잘라요. 투명한 곳이 있으면 거절되니 바탕을 꽉 채워요
  await png(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: INK }}>
      <Moon size={640} color="#fdf6d8" />
    </div>,
    1024,
    `${ASSETS}/AppIcon.appiconset/AppIcon-512@2x.png`,
  );
  // 시작 화면: 사이트와 같은 흰 바탕에 먹보라 달
  const splash = (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff" }}>
      <Moon size={420} color={INK} />
    </div>
  );
  for (const name of ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"]) await png(splash, 2732, `${ASSETS}/Splash.imageset/${name}`);
}
main();

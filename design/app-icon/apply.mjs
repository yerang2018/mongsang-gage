// 그린 그림(app-icon-2048.png)을 앱 아이콘 파일로 바꿔요: 1024px로 줄이고 투명 채널을 빼요(애플이 투명한 아이콘을 거절함).
// 실행(저장소 맨 위에서): node design/app-icon/apply.mjs
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = fileURLToPath(new URL("./", import.meta.url));
const out = fileURLToPath(new URL("../../ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png", import.meta.url));

await sharp(here + "app-icon-2048.png").resize(1024, 1024).flatten({ background: "#1a1058" }).removeAlpha().png().toFile(out);
const meta = await sharp(out).metadata();
console.log("저장:", out, `${meta.width}x${meta.height}`, "투명 채널:", meta.hasAlpha ? "있음(안 됨)" : "없음");

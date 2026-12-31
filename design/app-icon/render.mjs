// 앱 아이콘을 3D로 그려요. 준비: 이 폴더에서 npm install (three, playwright-core). 맥에 Chrome이 있어야 해요.
// 실행: node render.mjs tagA  → out/tagA.png (2048px). 시안 이름은 scene.js 맨 아래 V에 있어요.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const here = fileURLToPath(new URL("./", import.meta.url));
const only = process.argv.slice(2);
const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png" };

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1100, height: 1100 } });
page.on("console", (m) => console.log("[page]", m.text()));
page.on("pageerror", (e) => console.log("[err]", e.message));
// 이 폴더의 파일만 가짜 주소(app.local)로 내줘요. 브라우저가 scene.js와 three를 모듈로 읽을 수 있게 하려는 것
await page.route("http://app.local/**", (route) => {
  const file = path.join(here, decodeURIComponent(new URL(route.request().url()).pathname));
  if (!file.startsWith(here) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: "not found" });
  return route.fulfill({ status: 200, contentType: types[path.extname(file)] || "application/octet-stream", body: fs.readFileSync(file) });
});
await page.goto("http://app.local/scene.html");
await page.waitForFunction("window.READY === true", null, { timeout: 30000 });

fs.mkdirSync(here + "out", { recursive: true });
const keys = (await page.evaluate("window.KEYS")).filter((k) => !only.length || only.includes(k));
for (const key of keys) {
  const url = await page.evaluate((k) => window.renderIcon(k), key);
  fs.writeFileSync(`${here}out/${key}.png`, Buffer.from(url.split(",")[1], "base64"));
  console.log("저장:", `out/${key}.png`);
}
await browser.close();

// 인트로를 그려요. 쓰는 법은 README.md에 있어요.
//   node render.mjs still 0.6,1.3   그 시각의 그림 (out/still-*.png)
//   node render.mjs video           1초에 60장씩 전부 (out/part-*.mkv, 16비트 원본)
//   node render.mjs pack            앱에 넣을 영상(Intro.mp4)과 시작 화면 그림(Splash)으로 묶기
import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import { spawn, execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url"; import { chromium } from "playwright-core";
const here = fileURLToPath(new URL("./", import.meta.url)), [mode = "still", arg = "2.2", sz = "1320x2868"] = process.argv.slice(2), [W, H] = sz.split("x").map(Number);
const types = { ".html": "text/html", ".js": "text/javascript", ".ttf": "font/ttf" }; fs.mkdirSync(here + "out", { recursive: true });

if (mode === "pack") {
  const app = process.env.APP_DIR || path.join(here, "../../ios/App/App"), out = here + "out/", T = { loop0: 4.2, loop: 3.2 }; // intro.js의 T와 같은 값
  const parts = fs.readdirSync(out).filter((f) => /^part-\d+\.mkv$/.test(f)).sort((a, b) => parseInt(a.slice(5)) - parseInt(b.slice(5)));
  const ff = (...a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a], { stdio: "inherit" });
  const inputs = parts.flatMap((f) => ["-i", out + f]), all = parts.map((_, i) => `[${i}:v]`).join("");
  ff(...inputs, "-filter_complex",
    `${all}concat=n=${parts.length}:v=1,split[a][b];[b]trim=start_frame=${Math.round(T.loop0 * 60)}:end_frame=${Math.round((T.loop0 + T.loop) * 60)},setpts=PTS-STARTPTS[c];[a][c]concat=n=2:v=1,` +
    "scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p10le[v]",
    "-map", "[v]", "-r", "60", "-an", "-c:v", "libx265", "-preset", process.env.PRESET || "slow", "-crf", process.env.CRF || "19", "-tag:v", "hvc1",
    // 색은 sRGB 그대로라고 적어 둬요. 그래야 시작 화면 그림과 영상 첫 장면의 색이 똑같아요
    "-x265-params", "log-level=error:aq-mode=3:keyint=120:colorprim=bt709:transfer=iec61966-2-1:colormatrix=bt709:range=limited",
    "-color_primaries", "bt709", "-color_trc", "iec61966-2-1", "-colorspace", "bt709", "-color_range", "tv", "-movflags", "+faststart", path.join(app, "Intro.mp4"));
  ff("-i", out + parts[0], "-frames:v", "1", "-pix_fmt", "rgb24", path.join(app, "Assets.xcassets/Splash.imageset/splash.png"));
  for (const f of ["Intro.mp4", "Assets.xcassets/Splash.imageset/splash.png"]) console.log("저장:", f, (fs.statSync(path.join(app, f)).size / 1024).toFixed(0) + "KB");
  // LaunchIntro.swift의 Film.starX, starY에 넣을 값: 2.2초부터 0.2초마다 별의 자리
  const stars = parts.flatMap((f) => JSON.parse(fs.readFileSync(out + f.replace("part", "stars").replace(".mkv", ".json")))), at = [];
  for (let i = Math.round(2.2 * 60); i < stars.length; i += 12) at.push(stars[i]); at.push(stars[Math.round(T.loop0 * 60)]); // 끝은 되풀이의 처음과 같음
  for (const k of [0, 1]) console.log("starX starY".split(" ")[k], at.map((p) => p[k].toFixed(4)).join(", "));
  process.exit(0);
}
let sink = null;
const server = http.createServer((req, res) => {
  if (req.method === "POST") { const c = []; req.on("data", (d) => c.push(d)); req.on("end", async () => { await sink(Buffer.concat(c)); res.end("ok"); }); return; }
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname), f = path.join(here, p); if (p.startsWith("/node_modules") && !fs.existsSync(f)) f = path.join(here, "..", p);
  if (!fs.existsSync(f)) { res.statusCode = 404; return res.end(); } res.setHeader("content-type", types[path.extname(f)] || "application/octet-stream"); res.end(fs.readFileSync(f));
}); await new Promise((r) => server.listen(0, "127.0.0.1", r)); const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 800, height: 800 } });
page.on("console", (m) => { if (!/GPU stall|GL Driver/.test(m.text())) console.log("[page]", m.text()); }); page.on("pageerror", (e) => console.log("[err]", e.message));
await page.goto(base + "/intro.html"); await page.waitForFunction("window.READY===true", null, { timeout: 60000 }); await page.evaluate(([w, h]) => window.intro.init(w, h), [W, H]);
const raw = ["-f", "rawvideo", "-pix_fmt", "rgb48le", "-s", `${W}x${H}`];
if (mode === "still") for (const t of arg.split(",")) {
  const f = `${here}out/still-${t}.png`; sink = (b) => { execFileSync("ffmpeg", ["-v", "error", "-y", ...raw, "-i", "-", "-frames:v", "1", "-pix_fmt", "rgb24", f], { input: b }); };
  const t0 = Date.now(), i = await page.evaluate(([t, u]) => window.intro.send(t, 4, u), [+t, base + "/f"]); console.log(f, Date.now() - t0, "ms", JSON.stringify(i));
} else {
  const fps = 60, end = +arg || 7.4, n = Math.round(end * fps), [a, b, tag] = (process.env.RANGE || `0-${n}-0`).split("-").map(Number), stars = [];
  const ff = spawn("ffmpeg", ["-v", "error", "-y", ...raw, "-r", String(fps), "-i", "-", "-c:v", "ffv1", "-pix_fmt", "gbrp16le", `${here}out/part-${tag}.mkv`], { stdio: ["pipe", "inherit", "inherit"] });
  sink = (buf) => new Promise((r) => (ff.stdin.write(buf) ? r() : ff.stdin.once("drain", r)));
  const t0 = Date.now();
  for (let i = a; i < b; i++) { const t = i / fps; stars.push((await page.evaluate(([t, s, u]) => window.intro.send(t, s, u), [t, t < 0.08 ? 1 : t < 1.5 ? 12 : t < 2.2 ? 6 : 2, base + "/f"])).star); if ((i - a) % 20 === 0) console.log(i, "/", b, ((Date.now() - t0) / 1000).toFixed(0) + "s"); }
  ff.stdin.end(); await new Promise((r) => ff.on("close", r)); fs.writeFileSync(`${here}out/stars-${tag}.json`, JSON.stringify(stars));
}
await browser.close(); server.close();

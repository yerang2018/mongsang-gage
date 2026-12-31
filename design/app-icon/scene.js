// 몽상가게 앱 아이콘의 3D 장면이에요 (three.js). render.mjs가 이 파일을 브라우저에서 열어 그림으로 저장해요.
// 맨 아래 V에 시안들이 있어요. 지금 앱 아이콘은 tagB(가격표 단 달, 별 없는 차분한 바탕)예요.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const SIZE = 1024;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(2);
renderer.setSize(SIZE, SIZE);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const pmrem = new THREE.PMREMGenerator(renderer);

// ---------- 빛(환경) ----------
function makeEnv(base, lights) {
  const w = 1024, h = 512, d = new Uint16Array(w * h * 4), H = THREE.DataUtils.toHalfFloat;
  const L = lights.map(([dir, sigma, col, I]) => { const v = new THREE.Vector3(...dir).normalize(); return [v.x, v.y, v.z, 1 / (sigma * sigma), col[0] * I, col[1] * I, col[2] * I]; });
  for (let y = 0; y < h; y++) {
    const phi = ((y + 0.5) / h - 0.5) * Math.PI, cp = Math.cos(phi), sp = Math.sin(phi);
    for (let x = 0; x < w; x++) {
      const th = ((x + 0.5) / w - 0.5) * Math.PI * 2, dx = cp * Math.cos(th), dz = cp * Math.sin(th);
      let r = base[0], g = base[1], b = base[2];
      for (const l of L) { const k = Math.exp((dx * l[0] + sp * l[1] + dz * l[2] - 1) * l[3]); r += k * l[4]; g += k * l[5]; b += k * l[6]; }
      const o = (y * w + x) * 4; d[o] = H(r); d[o + 1] = H(g); d[o + 2] = H(b); d[o + 3] = H(1);
    }
  }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace;
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const env = pmrem.fromEquirectangular(t).texture; t.dispose(); return env;
}
const W = [1, 0.97, 0.92], CY = [0.25, 0.8, 1], PK = [1, 0.3, 0.72], VI = [0.5, 0.3, 1], GD = [1, 0.72, 0.3], RS = [1, 0.75, 0.9];
const RIG = {
  color: [[0.012, 0.008, 0.03], [
    [[-0.55, 0.8, 0.6], 0.2, W, 9], [[0.95, 0.3, 0.45], 0.42, CY, 5], [[0.4, -0.75, 0.55], 0.46, PK, 5.5],
    [[-0.95, -0.2, 0.35], 0.46, VI, 5], [[0.2, 0.65, -0.75], 0.3, RS, 5], [[-0.25, -0.95, 0.15], 0.34, GD, 3], [[0.5, 0.85, 0.3], 0.3, [0.4, 1, 0.8], 2]]],
  soft: [[0.03, 0.025, 0.06], [
    [[-0.5, 0.8, 0.7], 0.36, W, 3.2], [[0.9, 0.2, 0.5], 0.55, [0.6, 0.75, 1], 1.1], [[0.3, -0.8, 0.5], 0.55, [1, 0.5, 0.8], 1.1],
    [[-0.9, -0.2, 0.3], 0.55, [0.6, 0.45, 1], 1], [[0.1, 0.6, -0.8], 0.32, RS, 2.4]]],
  warm: [[0.02, 0.016, 0.02], [
    [[-0.55, 0.8, 0.6], 0.24, [1, 0.95, 0.85], 9], [[0.95, 0.3, 0.45], 0.45, [1, 0.9, 0.8], 2.6], [[0.4, -0.75, 0.55], 0.46, [1, 0.62, 0.5], 2.2],
    [[-0.95, -0.2, 0.35], 0.46, [0.75, 0.55, 1], 1.6], [[0.2, 0.65, -0.75], 0.3, [1, 0.9, 0.75], 5], [[-0.25, -0.95, 0.15], 0.4, GD, 3]]],
};

// ---------- 바탕 ----------
function canvasTex(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function blob(g, x, y, r, c, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(0.5, `rgba(${c},${a * 0.42})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
function rng(seed) { let t = seed >>> 0; return () => { t += 0x6d2b79f5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
function makeBg([c0, c1, c2], blobs = [], o = {}) {
  return canvasTex(2048, 2048, (g) => {
    g.scale(2, 2); const w = 1024, h = 1024;
    let gr;
    if (o.linear) { gr = g.createLinearGradient(0, 0, 0, h); for (const [p, c] of o.linear) gr.addColorStop(p, c); }
    else { gr = g.createRadialGradient(w * 0.5, h * 0.46, 0, w * 0.5, h * 0.5, w * 0.8); gr.addColorStop(0, c0); gr.addColorStop(0.55, c1); gr.addColorStop(1, c2); }
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "lighter";
    for (const [x, y, r, c, a] of blobs) blob(g, x * w, y * h, r * w, c, a);
    if (o.stars) {
      const rnd = rng(o.stars);
      for (let i = 0; i < 90; i++) {
        const x = rnd() * w, y = rnd() * h * 0.78, r = 0.9 + rnd() * rnd() * 3.4, al = 0.3 + rnd() * 0.6;
        if (Math.hypot(x - w / 2, y - h / 2) < w * 0.24) continue;
        g.fillStyle = `rgba(255,255,255,${al})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        if (r > 2.7) blob(g, x, y, r * 8, "210,200,255", 0.3);
      }
    }
    if (o.mist) {
      g.globalCompositeOperation = "source-over";
      const bank = (y, blur, col, list) => { g.filter = `blur(${blur}px)`; g.fillStyle = col; for (const [x, dy, r] of list) { g.beginPath(); g.arc(x * w, (y + dy) * h, r * w, 0, 7); g.fill(); } g.fillRect(-50, (y + 0.06) * h, w + 100, h); g.filter = "none"; };
      bank(0.9, 30, o.mist[0], [[0.05, 0, 0.14], [0.27, -0.03, 0.17], [0.52, 0.02, 0.15], [0.76, -0.035, 0.18], [0.98, 0.01, 0.13]]);
      bank(0.97, 18, o.mist[1], [[0.14, 0, 0.12], [0.4, -0.02, 0.14], [0.64, 0.015, 0.12], [0.88, -0.02, 0.15]]);
    }
  });
}
const BG = {
  night: [["#2b1a6b", "#150b3c", "#070313"], [[0.36, 0.56, 0.42, "150,90,255", 0.28], [0.68, 0.42, 0.4, "255,90,190", 0.2]]],
  deep: [["#1d1350", "#0e082a", "#04020b"], [[0.5, 0.5, 0.45, "120,90,255", 0.22]]],
  plum: [["#3a1c5c", "#1a0c34", "#08040f"], [[0.4, 0.58, 0.42, "255,170,90", 0.14], [0.66, 0.42, 0.4, "200,110,255", 0.2]]],
  aurora: [["#1b1a5e", "#0f0b38", "#050311"], [[0.3, 0.62, 0.4, "70,200,255", 0.2], [0.7, 0.4, 0.42, "255,80,190", 0.24], [0.5, 0.5, 0.3, "140,90,255", 0.2]]],
};

// ---------- 모양 ----------
function crescentGeo(Ro, Ri, ex, ey, zScale = 1, segU = 420, segV = 80) {
  const E = Math.hypot(ex, ey), al = Math.atan2(ey, ex), ga = Math.acos((Ro * Ro + E * E - Ri * Ri) / (2 * Ro * E));
  const pos = new Float32Array((segU + 1) * segV * 3), idx = [];
  for (let i = 0; i <= segU; i++) {
    const phi = al + ga + (i / segU) * (2 * Math.PI - 2 * ga), ux = Math.cos(phi), uy = Math.sin(phi);
    const eu = ex * ux + ey * uy, t = Math.min(Ro, eu + Math.sqrt(Math.max(0, Ri * Ri - E * E + eu * eu))), c = (Ro + t) / 2, rm = (Ro - Ri + E) / 2, r = rm * Math.pow((Ro - t) / 2 / rm, 0.72);
    for (let j = 0; j < segV; j++) { const psi = (j / segV) * Math.PI * 2, cr = Math.cos(psi) * r, o = (i * segV + j) * 3; pos[o] = (c + cr) * ux; pos[o + 1] = (c + cr) * uy; pos[o + 2] = Math.sin(psi) * r * zScale; }
  }
  for (let i = 0; i < segU; i++) for (let j = 0; j < segV; j++) { const j2 = (j + 1) % segV, a = i * segV + j, b = (i + 1) * segV + j, c = (i + 1) * segV + j2, d = i * segV + j2; idx.push(a, b, d, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function starGeo(size, h = 0.34, p = 0.56, nU = 240, nS = 28) {
  const pos = [], idx = [], ring = (side, k) => 1 + side * (nS * nU) + (k - 1) * nU; // 0: 가운데 앞, 뒤는 마지막
  pos.push(0, 0, h * size);
  for (const side of [0, 1]) for (let k = 1; k <= nS; k++) for (let i = 0; i < nU; i++) {
    const phi = (i / nU) * Math.PI * 2, c = Math.cos(phi), sn = Math.sin(phi), rho = Math.pow(Math.pow(Math.abs(c), p) + Math.pow(Math.abs(sn), p), -1 / p), t = k / nS;
    pos.push(t * rho * c * size, t * rho * sn * size, (side ? -1 : 1) * h * (1 - Math.pow(t, 1.3)) * size);
  }
  const back = pos.length / 3; pos.push(0, 0, -h * size);
  for (let i = 0; i < nU; i++) { const j = (i + 1) % nU; idx.push(0, ring(0, 1) + i, ring(0, 1) + j); idx.push(back, ring(1, 1) + j, ring(1, 1) + i); }
  for (let k = 1; k < nS; k++) for (let i = 0; i < nU; i++) {
    const j = (i + 1) % nU, a0 = ring(0, k) + i, b0 = ring(0, k) + j, c0 = ring(0, k + 1) + j, d0 = ring(0, k + 1) + i; idx.push(a0, d0, b0, b0, d0, c0);
    const a1 = ring(1, k) + i, b1 = ring(1, k) + j, c1 = ring(1, k + 1) + j, d1 = ring(1, k + 1) + i; idx.push(a1, b1, d1, b1, c1, d1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------- 질감 ----------
const P = (o) => new THREE.MeshPhysicalMaterial(o);
const MAT = {
  holo: (c = 0xffffff, o = {}) => P({ color: c, metalness: 1, roughness: 0.12, iridescence: 1, iridescenceIOR: 2.1, iridescenceThicknessRange: [120, 420], envMapIntensity: 1.15, ...o }),
  candy: (c, o = {}) => P({ color: c, metalness: 0, roughness: 0.36, clearcoat: 0.9, clearcoatRoughness: 0.16, envMapIntensity: 0.9, ...o }),
  jelly: (c, o = {}) => P({ color: 0xffffff, metalness: 0, roughness: 0.08, transmission: 1, thickness: 0.9, ior: 1.4, attenuationColor: new THREE.Color(c), attenuationDistance: 0.9, emissive: new THREE.Color(c), emissiveIntensity: 0.3, clearcoat: 1, clearcoatRoughness: 0.03, iridescence: 0.4, envMapIntensity: 1.6, ...o }),
  metal: (c, o = {}) => P({ color: c, metalness: 1, roughness: 0.2, envMapIntensity: 1.2, ...o }),
  pearl: (c = 0xefe6ff, o = {}) => P({ color: c, metalness: 0.25, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.1, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [220, 460], envMapIntensity: 1, ...o }),
  glow: (c, i = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.3, metalness: 0.2 }),
};

// ---------- 장면: 꿈(달)을 사고파는 표현 ----------
const C_GEO = () => crescentGeo(1.0, 0.77, 0.3, 0.07);
const YEL = () => MAT.candy(0xffcb3a), VIO = () => MAT.candy(0x9a6bff), WHT = () => MAT.candy(0xfff4e6, { roughness: 0.45, clearcoat: 0.5 });
const HOLO = () => MAT.holo(0xe6e0ff), STAR = () => MAT.glow(0xfff3cf, 1.1);
BG.dream = [["#000", "#000", "#000"], [[0.5, 1.08, 0.6, "255,110,200", 0.26], [0.42, 0.52, 0.46, "130,90,255", 0.2]]];
const SKY = { stars: 7, linear: [[0, "#06031c"], [0.42, "#1a1058"], [0.8, "#38208a"], [1, "#5c3299"]] };
const LIN = [[0, "#06031c"], [0.42, "#1a1058"], [0.8, "#38208a"], [1, "#5c3299"]];
BG.none = [["#000", "#000", "#000"], []];
BG.soft = [["#000", "#000", "#000"], [[0.5, 1.1, 0.6, "255,110,200", 0.14]]];
const SKIES = {
  dream: SKY,
  clean: { linear: LIN },
  calm: { linear: [[0, "#0b0626"], [0.5, "#1c1260"], [1, "#3a2190"]] },
  deep: { linear: [[0, "#0d0830"], [1, "#221468"]] },
};
const D = Math.PI / 180;
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const ext = (shape, depth, bevel = 0.04) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 8, curveSegments: 48 }); g.center(); return g; };
const moonMesh = (s = 1, rz = 0) => { const m = new THREE.Mesh(C_GEO(), YEL()); m.scale.setScalar(s); m.rotation.z = rz; return m; };
// 가격표 모양 (위 모서리가 잘리고 구멍이 있음). 구멍 가운데는 (0, h/2 - c*0.85)
function tagShape(w, h, c, r, hole) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - c); s.lineTo(x - c, y); s.lineTo(-x + c, y); s.lineTo(-x, y - c); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const p = new THREE.Path(); p.absarc(0, y - c * 0.85, hole, 0, Math.PI * 2, true); s.holes.push(p); return s;
}
const V = {
  // 1. 달에 가격표가 달려 있다
  tag: { rig: "soft", build(g) {
    const m = moonMesh(1, 0.12); g.add(m);
    const hp = new THREE.Vector3(0.952 * Math.cos(68 * D), 0.952 * Math.sin(68 * D), 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), 0.12);
    const loop = mesh(new THREE.TorusGeometry(0.2, 0.024, 16, 72), WHT(), hp.x, hp.y - 0.1, 0.12); loop.rotation.y = 0.95; g.add(loop);
    const w = 0.82, h = 1.16, c = 0.2, tag = new THREE.Group(); tag.position.set(hp.x + 0.02, hp.y - 0.3, 0.14); tag.rotation.z = -0.2; tag.scale.setScalar(0.86);
    tag.add(mesh(ext(tagShape(w, h, c, 0.1, 0.075), 0.05, 0.035), VIO(), 0, -(h / 2 - c * 0.85), 0));
    tag.add(mesh(starGeo(0.21, 0.28), STAR(), 0, -0.6, 0.08)); g.add(tag);
    return { moon: m, sky: [[[1.46, 1.38, 0.3], 0.15], [[-1.5, 1.3, 0.3], 0.1]] };
  } },
  tagA: { rig: "soft", sky: "clean", noStars: true, build: (g) => V.tag.build(g) },
  tagB: { rig: "soft", sky: "calm", blobs: "soft", noStars: true, glow: 0.3, build: (g) => V.tag.build(g) },
  tagC: { rig: "soft", sky: "deep", blobs: "none", noStars: true, noGlow: true, build: (g) => V.tag.build(g) },
  // 2. 달을 파는 가게 (차양)
  shop: { rig: "soft", build(g) {
    g.add(mesh(new RoundedBoxGeometry(3.06, 0.3, 0.62, 6, 0.12), VIO(), 0, 1.3, 0));
    const U = (w, h) => { const s = new THREE.Shape(), x = w / 2; s.moveTo(-x, h / 2); s.lineTo(x, h / 2); s.lineTo(x, -h / 2 + x); s.absarc(0, -h / 2 + x, x, 0, -Math.PI, true); s.lineTo(-x, h / 2); return s; };
    for (let i = 0; i < 5; i++) { const p = mesh(ext(U(0.52, 0.72), 0.3, 0.04), i % 2 ? WHT() : VIO(), (i - 2) * 0.6, 0.86, 0.16); p.rotation.x = 0.22; g.add(p); }
    const m = moonMesh(0.98, 0.25); m.position.set(-0.03, -0.56, 0); g.add(m);
    return { moon: m, sparks: [[[0.34, -0.5, 0.3], 0.26]] };
  } },
  // 3. 달을 담은 쇼핑백
  bag: { rig: "soft", build(g) {
    g.add(mesh(new RoundedBoxGeometry(1.95, 1.7, 0.8, 6, 0.1), VIO(), 0, -0.62, 0));
    for (const z of [0.33, -0.33]) g.add(mesh(new THREE.TorusGeometry(0.4, 0.045, 16, 72, Math.PI), WHT(), 0, 0.2, z));
    const m = moonMesh(0.95, 0.5); m.position.set(0.06, 0.9, 0); g.add(m);
    g.add(mesh(starGeo(0.3, 0.22), STAR(), 0, -0.66, 0.42));
    return { moon: m, sky: [[[1.46, 1.3, 0.3], 0.15], [[-1.5, 0.9, 0.3], 0.1]] };
  } },
  // 4. 달과 구슬을 맞바꾼다
  swap: { rig: "color", light: 0.8, build(g) {
    const R = 1.1;
    const arrow = (a0, a1) => { const t = mesh(new THREE.TorusGeometry(R, 0.095, 20, 120, (a1 - a0) * D), WHT()); t.rotation.z = a0 * D; g.add(t); const a = (a1 + 5) * D, hd = mesh(new THREE.ConeGeometry(0.24, 0.4, 48), WHT(), R * Math.cos(a), R * Math.sin(a), 0); hd.rotation.z = a; g.add(hd); };
    arrow(-6, 84); arrow(174, 264);
    const m = moonMesh(0.62, 0.2); m.position.set(R * Math.cos(138 * D), R * Math.sin(138 * D), 0); g.add(m);
    g.add(mesh(new THREE.SphereGeometry(0.44, 96, 64), HOLO(), R * Math.cos(-42 * D), R * Math.sin(-42 * D), 0));
    return { moon: m, haloSize: 3, sparks: [[[0, 0, 0.2], 0.2]] };
  } },
  // 5. 달이 품은 동전 (꿈값)
  coin: { rig: "color", light: 0.8, build(g) {
    const m = moonMesh(1, 0.12); g.add(m);
    const coin = new THREE.Group(), hm = HOLO(); coin.position.set(0.42, 0.08, 0.1); coin.rotation.set(0.05, -0.42, 0.1);
    const disc = mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.12, 120), hm); disc.rotation.x = Math.PI / 2; coin.add(disc);
    for (const z of [0.06, -0.06]) coin.add(mesh(new THREE.TorusGeometry(0.5, 0.055, 24, 120), hm, 0, 0, z));
    coin.add(mesh(starGeo(0.3, 0.2), STAR(), 0, 0, 0.07)); g.add(coin);
    return { moon: m, sky: [[[1.46, 1.38, 0.3], 0.15], [[-1.5, 1.3, 0.3], 0.1]] };
  } },
  // 6. 꿈값표 (달이 그려진 가격표)
  price: { rig: "soft", fit: 3.1, build(g) {
    const w = 1.8, h = 2.5, c = 0.5, hy = h / 2 - c * 0.85, tag = new THREE.Group(); tag.rotation.z = -0.3;
    tag.add(mesh(ext(tagShape(w, h, c, 0.22, 0.17), 0.14, 0.07), VIO()));
    tag.add(mesh(new THREE.TorusGeometry(0.21, 0.045, 20, 72), WHT(), 0, hy, 0.14));
    const ring = mesh(new THREE.TorusGeometry(0.42, 0.05, 20, 96), WHT(), 0, hy + 0.4, 0); ring.rotation.y = 1.0; tag.add(ring);
    const m = moonMesh(0.66, 0.5); m.scale.z = 0.4; m.position.set(-0.02, -0.34, 0.2); tag.add(m);
    tag.add(mesh(starGeo(0.2, 0.3), STAR(), 0.2, -0.3, 0.26)); g.add(tag);
    return { moon: m, haloSize: 3.4, sky: [[[1.46, 0.6, 0.3], 0.15], [[-1.4, -1.0, 0.3], 0.11]] };
  } },
};
const envCache = {}, bgCache = {};
window.KEYS = Object.keys(V);
window.renderIcon = (key) => {
  const v = V[key], scene = new THREE.Scene();
  scene.environment = envCache[v.rig] ||= makeEnv(...RIG[v.rig]);
  scene.background = bgCache[v.sky || "dream"] ||= makeBg(...(BG[v.blobs || "dream"]), SKIES[v.sky || "dream"]);
  renderer.toneMappingExposure = 1;
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60); cam.position.set(0, 0, 9); cam.lookAt(0, 0, 0);
  const g = new THREE.Group(), x = v.build(g) || {};
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  g.rotation.set(...(v.rot || [0.05, -0.2, 0]));
  g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g, true), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  const k = (v.fit || 3.0) / Math.max(s.x, s.y), outer = new THREE.Group(); outer.add(g); outer.scale.setScalar(k); outer.position.copy(c).multiplyScalar(-k); scene.add(outer);
  outer.updateMatrixWorld(true);
  const glowTex = (window.GT ||= canvasTex(256, 256, (q) => { const gr = q.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); q.fillStyle = gr; q.fillRect(0, 0, 256, 256); }));
  const halo = (px, py, pz, size, color, op) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.position.set(px, py, pz); scene.add(m); };
  if (x.moon && !v.noGlow) { const p = x.moon.getWorldPosition(new THREE.Vector3()); halo(p.x, p.y, -1.4, x.haloSize || 4.6, 0xffc86a, v.glow ?? 0.4); }
  const spark = (p, size) => { const st = new THREE.Mesh(starGeo(size), STAR()); st.position.copy(p); st.rotation.z = 0.2; scene.add(st); halo(p.x, p.y, p.z - 0.3, size * 4.2, 0xfff0c8, 0.36); };
  for (const [p, size] of x.sparks || []) spark(g.localToWorld(new THREE.Vector3(...p)), size * k);
  for (const [p, size] of (v.noStars ? [] : x.sky || [])) spark(new THREE.Vector3(...p), size);
  const lk = v.light ?? 1;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a2a90, 0.22 * lk));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5 * lk); sun.position.set(-3, 5, 6); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5, near: 1, far: 20 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 9; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(sun);
  const rim1 = new THREE.PointLight(0xff5fc0, 22 * lk); rim1.position.set(3.5, -1.5, 2.5); scene.add(rim1);
  const rim2 = new THREE.PointLight(0x4fd0ff, 18 * lk); rim2.position.set(-3.5, -2, 2.5); scene.add(rim2);
  renderer.render(scene, cam);
  return renderer.domElement.toDataURL("image/png");
};
window.READY = true;

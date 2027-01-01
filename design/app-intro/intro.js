// 몽상가게 앱 인트로의 3D 장면이에요 (three.js). render.mjs가 이 파일을 브라우저에서 열어 한 장씩 그려요.
// 달·가격표·별·빛·바탕은 앱 아이콘(design/app-icon/scene.js의 tagB)과 똑같은 모양과 색이에요.
//
// 이야기: 별 하나가 떨어진다 → 지나간 자리에 초승달이 그려진다 → 달 끝에 가격표가 걸려 흔들린다
//        → 별이 가격표에 내려앉아 빛난다 → "몽상가게" 이름이 떠오른다 → (불러오는 동안) 살랑살랑 흔들린다
import * as THREE from "three";

// ---------- 시간표 (초) ----------
export const T = {
  fall: 0.1, // 별이 떨어지기 시작
  tipL: 0.44, // 초승달 아래 끝에 닿음 → 달이 그려지기 시작
  tipU: 1.02, // 초승달 위 끝에 닿음 → 가격표가 걸림
  land: 1.42, // 별이 가격표에 내려앉음
  word: 1.36, // 이름이 떠오르기 시작
  loop0: 4.2, loop: 3.2, // 이 뒤로는 3.2초마다 똑같이 되풀이
};
const D = Math.PI / 180;

// ---------- 계산 도우미 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (x) => x * x * (3 - 2 * x);
const outCubic = (x) => 1 - Math.pow(1 - x, 3);
const outExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const outBack = (x, s = 1.7) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
/** 줄어드는 흔들림: 시작 값 1, 0으로 가라앉음 */
const ring = (t, freq, decay) => (t < 0 ? 1 : Math.exp(-decay * t) * Math.cos(2 * Math.PI * freq * t));
/** 톡 건드린 흔들림: 0에서 시작해 튀었다가 가라앉음 */
const kick = (t, freq, decay) => (t < 0 ? 0 : Math.exp(-decay * t) * Math.sin(2 * Math.PI * freq * t));
/** 점들을 지나는 매끄러운 늘어나는 곡선 (PCHIP). 별의 빠르기가 툭 끊기지 않게 */
function pchip(xs, ys) {
  const n = xs.length, h = [], d = [], m = Array(n);
  for (let i = 0; i < n - 1; i++) { h.push(xs[i + 1] - xs[i]); d.push((ys[i + 1] - ys[i]) / h[i]); }
  m[0] = d[0]; m[n - 1] = d[n - 2] * 0.35;
  for (let i = 1; i < n - 1; i++) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = d[i - 1] * d[i] <= 0 ? 0 : (a + b) / (a / d[i - 1] + b / d[i]); }
  return (x) => {
    if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const t = (x - xs[i]) / h[i], t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1];
  };
}

// ---------- 그리는 기계 ----------
let W = 1320, H = 2868;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.NoToneMapping; // 톤 맞추기는 맨 끝 합치기 단계에서 직접 해요
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.autoClear = false;
document.body.appendChild(renderer.domElement);
const pmrem = new THREE.PMREMGenerator(renderer);

// ---------- 빛(환경): 아이콘의 soft ----------
function makeEnv(base, lights) {
  const w = 1024, h = 512, d = new Uint16Array(w * h * 4), HF = THREE.DataUtils.toHalfFloat;
  const L = lights.map(([dir, sigma, col, I]) => { const v = new THREE.Vector3(...dir).normalize(); return [v.x, v.y, v.z, 1 / (sigma * sigma), col[0] * I, col[1] * I, col[2] * I]; });
  for (let y = 0; y < h; y++) {
    const phi = ((y + 0.5) / h - 0.5) * Math.PI, cp = Math.cos(phi), sp = Math.sin(phi);
    for (let x = 0; x < w; x++) {
      const th = ((x + 0.5) / w - 0.5) * Math.PI * 2, dx = cp * Math.cos(th), dz = cp * Math.sin(th);
      let r = base[0], g = base[1], b = base[2];
      for (const l of L) { const k = Math.exp((dx * l[0] + sp * l[1] + dz * l[2] - 1) * l[3]); r += k * l[4]; g += k * l[5]; b += k * l[6]; }
      const o = (y * w + x) * 4; d[o] = HF(r); d[o + 1] = HF(g); d[o + 2] = HF(b); d[o + 3] = HF(1);
    }
  }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace;
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const env = pmrem.fromEquirectangular(t).texture; t.dispose(); return env;
}
const ENV = makeEnv([0.03, 0.025, 0.06], [
  [[-0.5, 0.8, 0.7], 0.36, [1, 0.97, 0.92], 3.2], [[0.9, 0.2, 0.5], 0.55, [0.6, 0.75, 1], 1.1], [[0.3, -0.8, 0.5], 0.55, [1, 0.5, 0.8], 1.1],
  [[-0.9, -0.2, 0.3], 0.55, [0.6, 0.45, 1], 1], [[0.1, 0.6, -0.8], 0.32, [1, 0.75, 0.9], 2.4]]);

// ---------- 모양 ----------
// 초승달: 위 끝(s=0) → 왼쪽 → 아래 끝(s=1). head보다 앞쪽(s < head)은 아직 안 그려진 부분이라 접어 둬요
const CR = { Ro: 1.0, Ri: 0.77, ex: 0.3, ey: 0.07 };
{ const E = Math.hypot(CR.ex, CR.ey); Object.assign(CR, { E, al: Math.atan2(CR.ey, CR.ex), ga: Math.acos((CR.Ro ** 2 + E * E - CR.Ri ** 2) / (2 * CR.Ro * E)) }); }
function crescentAt(s) {
  const { Ro, Ri, ex, ey, E, al, ga } = CR, phi = al + ga + clamp(s) * (2 * Math.PI - 2 * ga), ux = Math.cos(phi), uy = Math.sin(phi);
  const eu = ex * ux + ey * uy, t = Math.min(Ro, eu + Math.sqrt(Math.max(0, Ri * Ri - E * E + eu * eu))), rm = (Ro - Ri + E) / 2;
  return { ux, uy, c: (Ro + t) / 2, r: rm * Math.pow((Ro - t) / 2 / rm, 0.72) };
}
const SEG_U = 360, SEG_V = 72;
const moonGeo = new THREE.BufferGeometry();
{
  const idx = [];
  for (let i = 0; i < SEG_U; i++) for (let j = 0; j < SEG_V; j++) { const j2 = (j + 1) % SEG_V, a = i * SEG_V + j, b = (i + 1) * SEG_V + j, c = (i + 1) * SEG_V + j2, d = i * SEG_V + j2; idx.push(a, b, d, b, c, d); }
  moonGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array((SEG_U + 1) * SEG_V * 3), 3)); moonGeo.setIndex(idx);
}
const TIP = 0.3, TIP_END = -0.3; // 붓끝 길이. head가 TIP_END까지 가면 완성된 초승달
let moonHead = null;
function growMoon(head) {
  if (head === moonHead) return; moonHead = head;
  const pos = moonGeo.attributes.position.array;
  for (let i = 0; i <= SEG_U; i++) {
    // 그려진 만큼만 점을 촘촘히 나눠 써요 (머리 끝이 둥글게 나오도록)
    const s = mix(Math.max(0, head), 1, i / SEG_U), q = crescentAt(s);
    let r = q.r;
    if (head > TIP_END) { const d = clamp((s - head) / TIP); r *= Math.pow(1 - (1 - d) * (1 - d), 0.8); } // 그려지는 끝은 붓끝처럼 뾰족하게
    for (let j = 0; j < SEG_V; j++) { const psi = (j / SEG_V) * Math.PI * 2, cr = Math.cos(psi) * r, o = (i * SEG_V + j) * 3; pos[o] = (q.c + cr) * q.ux; pos[o + 1] = (q.c + cr) * q.uy; pos[o + 2] = Math.sin(psi) * r; }
  }
  moonGeo.attributes.position.needsUpdate = true; moonGeo.computeVertexNormals(); moonGeo.computeBoundingSphere();
}
function starGeo(size, h = 0.34, p = 0.56, nU = 240, nS = 28) {
  const pos = [], idx = [], ringI = (side, k) => 1 + side * (nS * nU) + (k - 1) * nU;
  pos.push(0, 0, h * size);
  for (const side of [0, 1]) for (let k = 1; k <= nS; k++) for (let i = 0; i < nU; i++) {
    const phi = (i / nU) * Math.PI * 2, c = Math.cos(phi), sn = Math.sin(phi), rho = Math.pow(Math.pow(Math.abs(c), p) + Math.pow(Math.abs(sn), p), -1 / p), t = k / nS;
    pos.push(t * rho * c * size, t * rho * sn * size, (side ? -1 : 1) * h * (1 - Math.pow(t, 1.3)) * size);
  }
  const back = pos.length / 3; pos.push(0, 0, -h * size);
  for (let i = 0; i < nU; i++) { const j = (i + 1) % nU; idx.push(0, ringI(0, 1) + i, ringI(0, 1) + j); idx.push(back, ringI(1, 1) + j, ringI(1, 1) + i); }
  for (let k = 1; k < nS; k++) for (let i = 0; i < nU; i++) {
    const j = (i + 1) % nU, a0 = ringI(0, k) + i, b0 = ringI(0, k) + j, c0 = ringI(0, k + 1) + j, d0 = ringI(0, k + 1) + i; idx.push(a0, d0, b0, b0, d0, c0);
    const a1 = ringI(1, k) + i, b1 = ringI(1, k) + j, c1 = ringI(1, k + 1) + j, d1 = ringI(1, k + 1) + i; idx.push(a1, b1, d1, b1, c1, d1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const ext = (shape, depth, bevel = 0.04) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 8, curveSegments: 48 }); g.center(); return g; };
function tagShape(w, h, c, r, hole) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - c); s.lineTo(x - c, y); s.lineTo(-x + c, y); s.lineTo(-x, y - c); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const p = new THREE.Path(); p.absarc(0, y - c * 0.85, hole, 0, Math.PI * 2, true); s.holes.push(p); return s;
}
const candy = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0, roughness: 0.36, clearcoat: 0.9, clearcoatRoughness: 0.16, envMapIntensity: 0.9, ...o });
const starMat = new THREE.MeshStandardMaterial({ color: 0xfff3cf, emissive: 0xfff3cf, emissiveIntensity: 1.1, roughness: 0.3, metalness: 0.2 });

// ---------- 물체 장면 (달, 고리, 가격표, 별) ----------
const scene = new THREE.Scene(); scene.environment = ENV;
const outer = new THREE.Group(), g = new THREE.Group(); outer.add(g); scene.add(outer);
const moon = new THREE.Mesh(moonGeo, candy(0xffcb3a)); moon.rotation.z = 0.12; g.add(moon);
const hang = new THREE.Group(); g.add(hang); // 고리와 가격표. 기준점은 달에 걸린 자리
const loop = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.024, 20, 96), candy(0xfff4e6, { roughness: 0.45, clearcoat: 0.5 })); loop.position.set(0, -0.1, 0.12); loop.rotation.y = 0.95; hang.add(loop);
const tag = new THREE.Group(); tag.position.set(0.02, -0.3, 0.14); tag.rotation.z = -0.2; tag.scale.setScalar(0.86); hang.add(tag);
{ const w = 0.82, h = 1.16, c = 0.2, m = new THREE.Mesh(ext(tagShape(w, h, c, 0.1, 0.075), 0.05, 0.035), candy(0x9a6bff)); m.position.y = -(h / 2 - c * 0.85); tag.add(m); }
const star = new THREE.Mesh(starGeo(0.21, 0.28), starMat); // 날아다니다가 가격표에 붙는 별
const STAR_SEAT = new THREE.Vector3(0, -0.6, 0.08);
scene.add(star);
const hookAt = (deg) => new THREE.Vector3(0.952 * Math.cos(deg * D), 0.952 * Math.sin(deg * D), 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), 0.12);
const HOOK = 68;
scene.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });

// 아이콘과 같은 크기·자리로 맞추기 (마지막 자세에서 한 번만 잼)
const ROT = [0.05, -0.2, 0];
growMoon(TIP_END); hang.position.copy(hookAt(HOOK)); tag.add(star); star.position.copy(STAR_SEAT); g.rotation.set(...ROT); outer.updateMatrixWorld(true);
const box = new THREE.Box3().setFromObject(g, true), center = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
const K = 3.0 / Math.max(size.x, size.y);
outer.scale.setScalar(K); outer.position.copy(center).multiplyScalar(-K);
scene.add(star); star.position.set(0, 0, 0);

scene.add(new THREE.HemisphereLight(0xffffff, 0x3a2a90, 0.22));
const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(-3, 5, 6); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5, near: 1, far: 20 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 9; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(sun);
const rim1 = new THREE.PointLight(0xff5fc0, 22); rim1.position.set(3.5, -1.5, 2.5); scene.add(rim1);
const rim2 = new THREE.PointLight(0x4fd0ff, 18); rim2.position.set(-3.5, -2, 2.5); scene.add(rim2);
const starLight = new THREE.PointLight(0xffe6b0, 0, 4, 2); scene.add(starLight); // 날아가는 별이 둘레를 비추는 빛

// ---------- 빛 번짐 장면 (뒤쪽 달무리 / 앞쪽 별빛) ----------
function canvasTex(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const glowMat = (color, falloff) => new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  uniforms: { c: { value: new THREE.Color(color) }, a: { value: 1 }, p: { value: falloff } },
  vertexShader: "varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: "uniform vec3 c; uniform float a,p; varying vec2 v; void main(){ float d=clamp(1.-length(v),0.,1.); gl_FragColor=vec4(c*a*pow(d,p)*smoothstep(0.,.25,d+.02),0.); }",
});
const quad = new THREE.PlaneGeometry(1, 1);
const back = new THREE.Scene(), front = new THREE.Scene();
// 달무리 (아이콘과 같은 색. 값은 sRGB로 적어 두고 바탕에 sRGB로 더해요). 가장자리가 보이지 않게 아주 넓게 퍼뜨려요
const moonHalo = new THREE.Mesh(quad, new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  uniforms: { a: { value: 0 } }, vertexShader: "varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: "uniform float a; varying vec2 v; void main(){ float d=clamp(1.-length(v),0.,1.); gl_FragColor=vec4(vec3(1.,.784,.416)*a*(.62*pow(d,5.)+.38*pow(d,2.2)),0.); }",
})); moonHalo.scale.setScalar(8.4); back.add(moonHalo);
const starGlow = new THREE.Mesh(quad, glowMat(0xffdf9e, 4.2)); front.add(starGlow);
const starCore = new THREE.Mesh(quad, glowMat(0xfff6e0, 5)); front.add(starCore);
// 내려앉는 순간 열십자로 번쩍하는 빛
const flare = [0, 1].map((i) => { const m = new THREE.Mesh(quad, glowMat(0xffeec8, 2.2)); m.rotation.z = i * Math.PI / 2; front.add(m); return m; });
// 별 꼬리: 지나온 자리를 따라 가늘어지는 띠
const TRAIL = 90, trailGeo = new THREE.BufferGeometry();
{
  trailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRAIL * 2 * 3), 3)); trailGeo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(TRAIL * 2 * 2), 2));
  const idx = []; for (let i = 0; i < TRAIL - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); trailGeo.setIndex(idx);
  for (let i = 0; i < TRAIL; i++) trailGeo.attributes.uv.array.set([i / (TRAIL - 1), -1, i / (TRAIL - 1), 1], i * 4);
}
const trailMat = new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  uniforms: { a: { value: 1 } },
  vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  // v.x: 0=별 쪽, 1=꼬리 끝. 가운데는 밝은 크림색, 끝으로 갈수록 보랏빛
  fragmentShader: "uniform float a; varying vec2 v; void main(){ float k=pow(1.-v.x,1.7), e=exp(-v.y*v.y*5.), core=exp(-v.y*v.y*60.); vec3 c=mix(vec3(1.,.72,.34),vec3(.42,.24,1.),smoothstep(0.,.75,v.x)); gl_FragColor=vec4((c*e*.55+vec3(1.,.93,.78)*core*.9)*k*a,0.); }",
});
const trail = new THREE.Mesh(trailGeo, trailMat); trail.frustumCulled = false; front.add(trail);
// 내려앉을 때 톡 튀는 작은 별들
const SPARKS = [[28, 1.0, 0.085], [75, 0.82, 0.05], [118, 1.08, 0.07], [176, 0.9, 0.055], [232, 1.02, 0.08], [292, 0.86, 0.05], [338, 0.78, 0.045]].map(([deg, dist, s]) => {
  const m = new THREE.Mesh(starGeo(1, 0.2, 0.56, 96, 8), new THREE.MeshBasicMaterial({ color: 0xffedc4, transparent: true, depthTest: false })); front.add(m); return { m, deg, dist, s };
});

// ---------- 별이 나는 길 (g 안쪽 좌표) ----------
const rotZ = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const path = []; let LA, LB;
{
  const bez = (p0, p1, p2, p3, n) => { for (let i = path.length ? 1 : 0; i <= n; i++) { const t = i / n, u = 1 - t; path.push([0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k])); } };
  const len = () => { let l = 0; for (let i = 1; i < path.length; i++) l += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); return l; };
  const onMoon = (s) => { const q = crescentAt(s); return rotZ(q.c * q.ux, q.c * q.uy, 0.12); };
  const dir = (a, b) => { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); return [d[0] / l, d[1] / l]; };
  const low = onMoon(1), dl = dir(onMoon(1), onMoon(0.985)), up = onMoon(0), du = dir(onMoon(0.015), onMoon(0));
  bez([0.62, 4.6], [1.5, 2.9], [low[0] - dl[0] * 1.3, low[1] - dl[1] * 1.3], low, 200); LA = len();
  for (let i = 1; i <= 600; i++) path.push(onMoon(1 - i / 600)); LB = len();
  // 달 끝을 지나 시계 방향으로 작게 돌아 가격표 자리로
  const seat = [hookAt(HOOK).x - 0.085, hookAt(HOOK).y - 0.81];
  bez(up, [up[0] + du[0] * 0.75, up[1] + du[1] * 0.75], [seat[0] + 0.95, seat[1] - 0.42], seat, 240);
}
const cum = [0]; for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
const TOTAL = cum[cum.length - 1];
function pathAt(l) { l = clamp(l, 0, TOTAL); let a = 0, b = cum.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (cum[m] <= l) a = m; else b = m; } const k = (l - cum[a]) / Math.max(1e-6, cum[b] - cum[a]); return new THREE.Vector3(mix(path[a][0], path[b][0], k), mix(path[a][1], path[b][1], k), mix(0.04, 0.34, smooth(clamp((l - LB) / 0.7)))); }
// z는 달을 그리는 동안 달 한가운데에 붙어 있다가, 가격표로 갈 때 앞으로 나와요
const travel = pchip([T.fall, T.tipL, T.tipU, T.land], [0, LA, LB, TOTAL]);

// ---------- 글자 "몽상가게" (송명체) ----------
const INK = "#fff1dc", words = new THREE.Scene(), glyphs = [];
const fontReady = (async () => {
  const f = new FontFace("SongMyung", "url(/fonts/SongMyung-subset.ttf)"); await f.load(); document.fonts.add(f);
})();
const WORD = { text: "몽상가게", size: 0.118, gap: 0.012, y: 0.665 }; // 화면 너비·높이에 대한 비율
function makeWord() {
  const px = Math.round(WORD.size * W), pad = Math.round(px * 0.6), c0 = document.createElement("canvas").getContext("2d"); c0.font = `${px}px SongMyung`;
  const adv = [...WORD.text].map((ch) => c0.measureText(ch).width), gap = WORD.gap * W, total = adv.reduce((a, b) => a + b, 0) + gap * (adv.length - 1);
  let x = -total / 2;
  [...WORD.text].forEach((ch, i) => {
    const w = Math.ceil(adv[i]) + pad * 2, h = px + pad * 2, make = (blur) => canvasTex(w, h, (q) => { q.font = `${px}px SongMyung`; q.textBaseline = "alphabetic"; q.fillStyle = INK; if (blur) q.filter = `blur(${blur}px)`; q.fillText(ch, pad, pad + px * 0.86); });
    const set = [0, px * 0.05, px * 0.13].map((b) => { const tex = make(b); tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; const m = new THREE.Mesh(quad, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })); m.scale.set(w, h, 1); words.add(m); return m; });
    glyphs.push({ set, x: x + adv[i] / 2 }); x += adv[i] + gap;
  });
}

// ---------- 합치기 ----------
const VIEW = 4.95; // 화면 너비에 들어오는 길이 (아이콘은 4.16)
const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60), ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
let rtObj, rtBack, rtFront, rtWord, rtAcc, rtOut;
const fsq = (frag, uniforms, blend) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, transparent: !!blend, ...(blend ? { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } : { blending: THREE.NoBlending }), vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }", fragmentShader: frag })); const s = new THREE.Scene(); s.add(m); return s; };
const U = { obj: { value: null }, bk: { value: null }, fr: { value: null }, wd: { value: null }, weight: { value: 1 }, sky: { value: 1 }, c0: { value: new THREE.Color("#0b0626").convertLinearToSRGB() }, c1: { value: new THREE.Color("#1c1260").convertLinearToSRGB() }, c2: { value: new THREE.Color("#3a2190").convertLinearToSRGB() }, aspect: { value: H / W } };
const combine = fsq(`
  uniform sampler2D obj,bk,fr,wd; uniform float weight,sky,aspect; uniform vec3 c0,c1,c2; varying vec2 v;
  vec3 toLin(vec3 c){ return mix(c/12.92, pow((c+.055)/1.055, vec3(2.4)), step(.04045,c)); }
  vec3 neutral(vec3 color){ const float S=.8-.04; const float DS=.15; float x=min(color.r,min(color.g,color.b)); float o=x<.08?x-6.25*x*x:.04; color-=o; float p=max(color.r,max(color.g,color.b)); if(p<S) return color; float d=1.-S; float np=1.-d*d/(p+d-S); color*=np/p; float q=1.-1./(DS*(p-np)+1.); return mix(color,vec3(np),q); }
  float blob(vec2 p, vec2 c, float r){ float d=clamp(1.-length(p-c)/r,0.,1.); return d<.5? mix(0.,.42,d/.5) : mix(.42,1.,(d-.5)/.5); }
  void main(){
    float y=1.-v.y; vec3 s = y<.5 ? mix(c0,c1,y/.5) : mix(c1,c2,(y-.5)/.5);           // 아이콘과 같은 세로 색 (sRGB에서 섞음)
    vec2 p=vec2(v.x,(y-.5)*aspect);
    s += vec3(1.,.431,.784)*.14*sky*smoothstep(0.,1.,blob(p, vec2(.5,.5*aspect+.12), .95));      // 아래쪽 분홍 기운
    vec3 hl=texture2D(bk,v).rgb;
    vec4 o=texture2D(obj,v); vec3 c=toLin(s+hl); // 달무리도 아이콘처럼 sRGB에서 더해요
    vec3 m = o.a>1e-4 ? neutral(o.rgb/o.a)*o.a : vec3(0.);
    c = c*(1.-o.a)+m;
    vec4 w=texture2D(wd,v); c = c*(1.-w.a)+w.rgb;
    c += texture2D(fr,v).rgb;
    gl_FragColor=vec4(c*weight,1.);
  }`, U, true);
const UO = { acc: { value: null } };
const output = fsq(`uniform sampler2D acc; varying vec2 v; void main(){ vec3 c=clamp(texture2D(acc,v).rgb,0.,1.); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c,1.); }`, UO);

function setup(w, h) {
  W = w; H = h; renderer.setSize(w, h);
  const rt = (o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace, ...o });
  rtObj = rt({ samples: 4 }); rtBack = rt({ depthBuffer: false }); rtFront = rt({ samples: 4, depthBuffer: false }); rtWord = rt({ depthBuffer: false });
  rtAcc = rt({ type: THREE.FloatType, depthBuffer: false }); rtOut = rt({ type: THREE.FloatType, depthBuffer: false });
  U.obj.value = rtObj.texture; U.bk.value = rtBack.texture; U.fr.value = rtFront.texture; U.wd.value = rtWord.texture; U.aspect.value = h / w; UO.acc.value = rtAcc.texture;
  cam.aspect = w / h; cam.fov = 2 * Math.atan((VIEW * h) / w / 2 / 9) / D; cam.position.set(0, 0, 9); cam.lookAt(0, 0, 0);
  Object.assign(ortho, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 }); ortho.updateProjectionMatrix();
  makeWord();
}

// ---------- 그 순간의 자세 ----------
export const info = {}; // 별 자리(화면 비율)를 밖에서 읽을 수 있게
function starWorld(t) { // 시각 t에 별이 있는 자리 (세상 좌표). 내려앉을 때는 흔들리는 가격표 위 자리로 이어 붙여요
  const p = g.localToWorld(pathAt(travel(t)));
  const k = smooth(prog(t, T.land - 0.24, T.land));
  return k > 0 ? p.lerp(tag.localToWorld(STAR_SEAT.clone()), k) : p;
}
function pose(t) {
  const idle = smooth(prog(t, 1.9, 3.2)), w = (2 * Math.PI) / T.loop, th = t - T.tipU, tl = t - T.land;
  // 로고 전체: 그려지는 동안 옆에서 앞으로 돌아 나오고, 가격표가 걸릴 때 살짝 기우뚱, 이름이 뜰 때 위로 비켜요
  const turn = 1 - outCubic(prog(t, T.tipL - 0.1, 1.5));
  g.rotation.set(ROT[0] - 0.25 * turn, ROT[1] - 0.62 * turn + 0.035 * idle * Math.sin(w * t), ROT[2] + 0.14 * turn - 0.055 * kick(th - 0.1, 1.5, 4.2));
  const s = 1 - 0.1 * turn + 0.03 * kick(tl, 2.2, 7); outer.scale.setScalar(K * s); outer.position.copy(center).multiplyScalar(-K * s);
  outer.position.y += 0.03 * idle * Math.sin(w * t);
  const lift = smooth(prog(t, 1.18, 1.86));
  cam.setViewOffset(W, H, 0, mix(0.02, 0.075, lift) * H, W, H); // 카메라는 그대로 두고 화면만 밀어서, 로고 모양은 아이콘과 똑같이

  // 달: 별이 지나간 만큼
  const head = t < T.tipL ? 1 : 1 - clamp((travel(t) - LA) / (LB - LA)) * 1.0;
  growMoon(t >= T.tipU ? TIP_END * outCubic(prog(t, T.tipU, T.tipU + 0.3)) : head); moon.visible = head < 0.999;

  // 고리와 가격표: 달 끝에서 톡 나타나 안쪽으로 미끄러지며 흔들려요
  hang.visible = th > 0;
  if (hang.visible) {
    const slide = outCubic(prog(th, 0, 0.34)), pop = Math.max(0.001, outBack(prog(th, 0, 0.3), 1.5));
    hang.position.copy(hookAt(mix(50.5, HOOK, slide)));
    hang.scale.setScalar(pop);
    hang.rotation.z = 0.62 * ring(th, 1.35, 3.1) * prog(th, 0, 0.05) + 0.028 * idle * Math.sin(w * t + 0.6);
    tag.rotation.set(0, -2.7 * Math.exp(-5.2 * th) * Math.cos(2 * Math.PI * 0.55 * th) + 0.1 * kick(tl, 1.6, 4) + 0.06 * idle * Math.sin(w * t + 1.5), -0.2 + 0.3 * kick(th - 0.06, 1.7, 3.4) + 0.02 * idle * Math.sin(w * t + 0.2));
    tag.position.z = 0.14 - 0.07 * Math.max(0, kick(tl, 2.5, 9)); // 별이 내려앉으며 살짝 눌림
  }
  outer.updateMatrixWorld(true);

  // 별
  const landed = tl >= 0; star.visible = t >= T.fall; star.castShadow = tl > 0.25;
  if (star.visible) {
    const p = starWorld(t); star.position.copy(p);
    const q = new THREE.Quaternion(); tag.getWorldQuaternion(q);
    const fly = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.25, -0.3, -6.5 * (t - T.land))), k = smooth(prog(t, T.land - 0.16, T.land));
    star.quaternion.copy(fly).slerp(q, landed ? 1 : k);
    const base = K * s * 0.86, popS = landed ? 1 + 0.75 * Math.exp(-7 * tl) * Math.cos(2 * Math.PI * 2.1 * tl) : mix(0.85, 1.75, smooth(prog(t, T.tipU, T.land)));
    star.scale.setScalar(base * popS * (1 + 0.035 * idle * Math.sin(2 * w * t)));
    starMat.emissiveIntensity = 1.1 + (landed ? 2.2 * Math.exp(-5 * tl) : 2.2);
  }
  const shine = !star.visible ? 0 : landed ? Math.exp(-4.5 * tl) : 1, flash = landed ? Math.exp(-6.5 * tl) * (1 - Math.exp(-60 * tl - 1.2)) : 0;
  starLight.position.copy(star.position); starLight.position.z += 0.9; starLight.intensity = star.visible ? 5 * (1 - smooth(prog(t, T.tipU, T.land - 0.12))) : 0;
  for (const m of [starGlow, starCore, ...flare]) { m.position.copy(star.position); m.visible = star.visible; }
  starGlow.scale.setScalar(2.3 + 2.4 * flash); starGlow.material.uniforms.a.value = 0.6 * shine + 0.6 * flash + 0.07 * idle * (1 + 0.5 * Math.sin(2 * w * t)) * (landed ? 1 : 0);
  starCore.scale.setScalar(0.75 + 0.8 * flash); starCore.material.uniforms.a.value = 0.8 * shine + 0.5 * flash;
  flare.forEach((m, i) => { m.scale.set((i ? 3.2 : 4.4) * (0.35 + 0.65 * (1 - Math.exp(-14 * Math.max(0, tl)))), 0.085, 1); m.material.uniforms.a.value = 1.5 * flash; });
  // 꼬리
  const tail = clamp((t - T.fall) / 0.05) * (1 - smooth(prog(t, T.land - 0.05, T.land + 0.16)));
  trail.visible = star.visible && tail > 0;
  if (trail.visible) {
    const a = trailGeo.attributes.position.array, span = mix(0.3, 0.17, prog(t, T.tipL, T.land)), P = [];
    for (let i = 0; i < TRAIL; i++) P.push(starWorld(Math.max(T.fall - 0.06, t - (i / (TRAIL - 1)) * span)));
    for (let i = 0; i < TRAIL; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[Math.min(TRAIL - 1, i + 1)]; let nx = -(p1.y - p0.y), ny = p1.x - p0.x; const l = Math.hypot(nx, ny) || 1, wd = 0.15 * (1 - 0.85 * (i / (TRAIL - 1))); nx *= wd / l; ny *= wd / l; a.set([P[i].x - nx, P[i].y - ny, P[i].z, P[i].x + nx, P[i].y + ny, P[i].z], i * 6); }
    trailGeo.attributes.position.needsUpdate = true; trailMat.uniforms.a.value = tail;
  }
  // 작은 별 튀기
  for (const { m, deg, dist, s: sz } of SPARKS) {
    const k = prog(tl, 0, 0.62); m.visible = landed && k < 1; if (!m.visible) continue;
    const e = outExpo(k) * dist; m.position.set(star.position.x + Math.cos(deg * D) * e * 1.15, star.position.y + Math.sin(deg * D) * e - 0.12 * k * k, 0.8);
    m.rotation.z = (deg + 90 * k) * D; m.scale.setScalar(sz * 1.5 * Math.sin(Math.PI * Math.pow(k, 0.45))); m.material.opacity = 1;
  }
  // 달무리와 하늘: 달이 그려지면서 밝아져요
  const lit = smooth(clamp((1 - head) * 1.0)) * 0.8 + 0.2 * smooth(prog(t, T.land, T.land + 0.4));
  moonHalo.position.set(0, 0, -1.4).add(moon.getWorldPosition(new THREE.Vector3()).setZ(0)); moonHalo.material.uniforms.a.value = 0.34 * lit * (1 + 0.1 * idle * Math.sin(w * t)) + 0.16 * flash;
  U.sky.value = 0.45 + 0.55 * lit;

  // 이름
  glyphs.forEach(({ set, x }, i) => {
    const k = prog(t, T.word + i * 0.075, T.word + i * 0.075 + 0.62), e = outExpo(k), y = H / 2 - WORD.y * H - (1 - e) * WORD.size * W * 0.55;
    const blur = 1 - outCubic(k), al = clamp(k * 3.2);
    const wts = blur > 0.5 ? [0, 1 - (blur - 0.5) * 2, (blur - 0.5) * 2] : [1 - blur * 2, blur * 2, 0];
    set.forEach((m, j) => { m.position.set(x, y, 0); m.material.opacity = wts[j] * al; m.visible = k > 0 && wts[j] > 0.001; });
  });
  const sp = star.position.clone().project(cam); info.star = [(sp.x + 1) / 2, (1 - sp.y) / 2];
}

// ---------- 한 장 그리기: 짧은 시간 여러 번 그려 섞어서 움직임 번짐을 만들어요 ----------
const clear = (rt, a = 0) => { renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, a); renderer.clear(); };
export function frame(t, sub = 1, shutter = 0.5 / 60) {
  clear(rtAcc);
  U.weight.value = 1 / sub;
  for (let i = 0; i < sub; i++) {
    pose(sub === 1 ? t : t + ((i + 0.5) / sub - 0.5) * shutter);
    clear(rtObj); renderer.render(scene, cam);
    clear(rtBack); renderer.render(back, cam);
    clear(rtFront); renderer.render(front, cam);
    clear(rtWord); renderer.render(words, ortho);
    renderer.setRenderTarget(rtAcc); renderer.render(combine, flat);
  }
  return { ...info };
}
/** 16비트 색으로 읽어요 (어두운 바탕에 띠가 생기지 않게) */
export function read16() {
  renderer.setRenderTarget(rtOut); renderer.render(output, flat);
  const f = new Float32Array(W * H * 4), out = new Uint16Array(W * H * 3); renderer.readRenderTargetPixels(rtOut, 0, 0, W, H, f);
  for (let y = 0; y < H; y++) { let o = y * W * 3, i = (H - 1 - y) * W * 4; for (let x = 0; x < W; x++, o += 3, i += 4) { out[o] = f[i] * 65535 + 0.5; out[o + 1] = f[i + 1] * 65535 + 0.5; out[o + 2] = f[i + 2] * 65535 + 0.5; } }
  return out;
}
window.intro = { T, frame, async init(w, h) { await fontReady; setup(w, h); }, async send(t, sub, url) { const i = frame(t, sub); await fetch(url, { method: "POST", body: read16() }); return i; } };
window.READY = true;

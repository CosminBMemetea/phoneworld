import * as THREE from "./vendor/three.module.js";

// Phone proportions in scene units (roughly 75 x 155 x 8.5 mm).
const PW = 0.74;
const PH = 1.52;
const PD = 0.084;
const PR = 0.12;
const BEV = 0.024;
const FOV = 26;

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function smooth(a, b, v) { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function easeOut4(t) { return 1 - Math.pow(1 - t, 4); }

function rrShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function rrGeo(w, h, r, seg) {
  const geo = new THREE.ShapeGeometry(rrShape(w, h, r), seg || 24);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  uv.needsUpdate = true;
  return geo;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function studioEnv(renderer) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, "#2a241c");
  sky.addColorStop(0.45, "#0d0b09");
  sky.addColorStop(0.62, "#120e0a");
  sky.addColorStop(1, "#060504");
  g.fillStyle = sky;
  g.fillRect(0, 0, 1024, 512);

  function box(x, y, w, h, color, blur) {
    g.save();
    g.filter = "blur(" + (blur || 6) + "px)";
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
    g.restore();
  }
  // overhead ring light
  box(0, 26, 1024, 46, "rgba(255,243,222,0.85)", 14);
  // key softbox, front right
  box(640, 150, 130, 160, "rgba(255,246,230,1)", 8);
  // front fill strip
  box(860, 120, 26, 250, "rgba(255,250,240,0.9)", 4);
  // warm rim strips behind
  box(220, 110, 40, 280, "rgba(255,214,150,0.95)", 6);
  box(330, 150, 18, 200, "rgba(255,226,180,0.7)", 4);
  // side strips
  box(496, 130, 22, 240, "rgba(255,245,228,0.85)", 4);
  box(0, 140, 16, 220, "rgba(255,240,220,0.7)", 4);
  box(1008, 140, 16, 220, "rgba(255,240,220,0.7)", 4);
  // floor bounce
  const floor = g.createLinearGradient(0, 330, 0, 512);
  floor.addColorStop(0, "rgba(120,88,48,0.35)");
  floor.addColorStop(1, "rgba(20,14,8,0)");
  g.fillStyle = floor;
  g.fillRect(0, 330, 1024, 182);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  pmrem.dispose();
  tex.dispose();
  return env;
}

function backTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1052;
  const g = c.getContext("2d");
  const base = g.createLinearGradient(0, 0, 512, 1052);
  base.addColorStop(0, "#2b2723");
  base.addColorStop(0.5, "#1f1c19");
  base.addColorStop(1, "#2a2520");
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 1052);
  // satin grain
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = "rgba(255,255,255," + (Math.random() * 0.025).toFixed(3) + ")";
    g.fillRect(Math.random() * 512, Math.random() * 1052, 1, 1 + Math.random() * 3);
  }
  // engraved mark
  g.textAlign = "center";
  g.fillStyle = "rgba(216,191,143,0.78)";
  g.font = "400 40px 'Instrument Serif', serif";
  g.fillText("MFI", 256, 870);
  g.font = "500 13px Outfit, sans-serif";
  g.fillStyle = "rgba(216,191,143,0.5)";
  if ("letterSpacing" in g) g.letterSpacing = "6px";
  g.fillText("SMARTZONE · ORADEA", 259, 902);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function spriteTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.25, "rgba(255,240,210,0.55)");
  r.addColorStop(1, "rgba(255,240,210,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function poolTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, "rgba(245,224,180,0.55)");
  r.addColorStop(0.35, "rgba(216,180,120,0.18)");
  r.addColorStop(1, "rgba(216,180,120,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function bucharestNow() {
  const now = new Date();
  const time = new Intl.DateTimeFormat("ro-RO", { timeZone: "Europe/Bucharest", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
  let date = new Intl.DateTimeFormat("ro-RO", { timeZone: "Europe/Bucharest", weekday: "long", day: "numeric", month: "long" }).format(now);
  date = date.charAt(0).toUpperCase() + date.slice(1);
  return { time: time, date: date };
}

function fitText(g, text, max) {
  if (g.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && g.measureText(t + "…").width > max) t = t.slice(0, -1);
  return t + "…";
}

function drawScreen(c, info) {
  const g = c.getContext("2d");
  const W = c.width;
  const H = c.height;
  g.clearRect(0, 0, W, H);
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#17130f");
  bg.addColorStop(0.5, "#0c0a08");
  bg.addColorStop(1, "#1d160e");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  const glow = g.createRadialGradient(W * 0.5, H * 1.02, 0, W * 0.5, H * 1.02, W * 1.1);
  glow.addColorStop(0, "rgba(232,196,128,0.34)");
  glow.addColorStop(1, "rgba(232,196,128,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);

  // silk ribbons
  for (let k = 0; k < 9; k++) {
    const y0 = H * 0.56 + k * 22;
    g.beginPath();
    g.moveTo(-40, y0 + 80);
    g.bezierCurveTo(W * 0.28, y0 - 240 + k * 26, W * 0.62, y0 + 260 - k * 22, W + 40, y0 - 150 + k * 14);
    const grad = g.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, "rgba(216,191,143,0)");
    grad.addColorStop(0.5, "rgba(245,230,196," + (0.06 + k * 0.022).toFixed(3) + ")");
    grad.addColorStop(1, "rgba(216,191,143,0)");
    g.strokeStyle = grad;
    g.lineWidth = 1.5 + k * 0.5;
    g.stroke();
  }

  // dynamic island
  g.fillStyle = "#000";
  roundRect(g, W / 2 - 98, 32, 196, 58, 29);
  g.fill();

  // status bar
  g.fillStyle = "rgba(243,237,226,0.92)";
  g.font = "600 27px Outfit, sans-serif";
  g.textAlign = "left";
  g.fillText(info.time, 58, 74);
  g.strokeStyle = "rgba(243,237,226,0.6)";
  g.lineWidth = 2;
  roundRect(g, W - 112, 52, 50, 24, 7);
  g.stroke();
  g.fillStyle = "rgba(243,237,226,0.92)";
  roundRect(g, W - 108, 56, 42, 16, 4);
  g.fill();
  g.fillRect(W - 59, 60, 4, 8);

  // date + clock
  g.textAlign = "center";
  g.fillStyle = "rgba(243,237,226,0.78)";
  g.font = "500 31px Outfit, sans-serif";
  g.fillText(info.date, W / 2, 232);
  const gold = g.createLinearGradient(0, 270, 0, 480);
  gold.addColorStop(0, "#fbefd3");
  gold.addColorStop(0.55, "#e0c48f");
  gold.addColorStop(1, "#a9874f");
  g.fillStyle = gold;
  g.font = "400 262px 'Instrument Serif', serif";
  g.fillText(info.time, W / 2, 478);
  g.fillStyle = "rgba(243,237,226,0.5)";
  g.font = "500 20px Outfit, sans-serif";
  if ("letterSpacing" in g) g.letterSpacing = "6px";
  g.fillText("ORADEA", W / 2 + 3, 530);
  if ("letterSpacing" in g) g.letterSpacing = "0px";

  function card(y, iconFill, iconText, title, when, body) {
    g.fillStyle = "rgba(44,39,33,0.78)";
    roundRect(g, 34, y, W - 68, 140, 36);
    g.fill();
    g.strokeStyle = "rgba(255,255,255,0.07)";
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = iconFill;
    roundRect(g, 62, y + 32, 76, 76, 20);
    g.fill();
    g.fillStyle = "#14110c";
    g.textAlign = "center";
    g.font = "600 38px Outfit, sans-serif";
    g.fillText(iconText, 100, y + 84);
    g.textAlign = "left";
    g.fillStyle = "rgba(243,237,226,0.95)";
    g.font = "600 25px Outfit, sans-serif";
    g.fillText(title, 162, y + 62);
    g.textAlign = "right";
    g.fillStyle = "rgba(243,237,226,0.45)";
    g.font = "500 21px Outfit, sans-serif";
    if (when) g.fillText(when, W - 64, y + 62);
    g.textAlign = "left";
    g.fillStyle = "rgba(243,237,226,0.78)";
    g.font = "400 25px Outfit, sans-serif";
    g.fillText(fitText(g, body, W - 162 - 60), 162, y + 102);
  }
  card(H - 470, info.open ? "#c4ec3c" : "#d99363", "M", "MFI SmartZone", "acum", info.status);
  card(H - 316, "#d8bf8f", "✦", "Oferta săptămânii", "", "Galaxy S25 Ultra · 3.600 lei");

  // lock screen buttons
  g.fillStyle = "rgba(255,255,255,0.1)";
  g.beginPath(); g.arc(104, H - 118, 42, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(W - 104, H - 118, 42, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "rgba(243,237,226,0.85)";
  g.lineWidth = 3;
  roundRect(g, 94, H - 138, 20, 36, 5); g.stroke();
  roundRect(g, W - 124, H - 132, 40, 28, 6); g.stroke();
  g.beginPath(); g.arc(W - 104, H - 118, 8, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "rgba(255,255,255,0.75)";
  roundRect(g, W / 2 - 92, H - 30, 184, 9, 5);
  g.fill();
}

export function mountHero(canvas, opts) {
  opts = opts || {};
  const narrow = window.matchMedia("(max-width: 860px)").matches;
  const reduced = !!opts.reduced;
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, narrow ? 1.6 : 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 40);
  camera.position.set(0, 0, 5.4);
  scene.environment = studioEnv(renderer);
  scene.environmentIntensity = 1.1;

  scene.add(new THREE.AmbientLight(0xfff2e0, 0.12));
  const key = new THREE.DirectionalLight(0xfff1dc, 2.4);
  key.position.set(3, 3.5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xf3cf8f, 3.2);
  rim.position.set(-3.5, 1.2, -2.5);
  scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0xc8d4ff, 0.9);
  rim2.position.set(3.2, -1.5, -3);
  scene.add(rim2);

  // ---------- materials ----------
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xcfb58b, metalness: 1, roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.12 });
  const metalDark = new THREE.MeshPhysicalMaterial({ color: 0xa58a60, metalness: 1, roughness: 0.3 });
  const backTex = backTexture();
  const backGlass = new THREE.MeshPhysicalMaterial({ map: backTex, roughness: 0.44, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.07 });
  const plateau = new THREE.MeshPhysicalMaterial({ color: 0x2a2622, roughness: 0.16, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 });
  const blackGlass = new THREE.MeshPhysicalMaterial({ color: 0x030304, roughness: 0.05, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.02 });
  const lensCore = new THREE.MeshPhysicalMaterial({ color: 0x0a0b16, roughness: 0.12, metalness: 0.9, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [180, 820] });
  const frontGlass = new THREE.MeshPhysicalMaterial({ color: 0x020202, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03 });
  const reflect = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });

  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = 640;
  screenCanvas.height = 1388;
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false });

  const glintMat = new THREE.ShaderMaterial({
    uniforms: { t: { value: -1 }, a: { value: 0.34 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 vUv; uniform float t; uniform float a; void main(){ float d = (vUv.x * 0.55 + vUv.y) - t; float g = smoothstep(0.18, 0.0, abs(d)); float g2 = smoothstep(0.035, 0.0, abs(d - 0.13)) * 0.7; float v = (g * 0.5 + g2) * a; gl_FragColor = vec4(vec3(1.0, 0.95, 0.86) * v, v); }",
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  // ---------- phone ----------
  const phone = new THREE.Group();
  const bodyGeo = new THREE.ExtrudeGeometry(rrShape(PW - 2 * BEV, PH - 2 * BEV, PR - BEV), {
    depth: PD - 2 * BEV,
    bevelEnabled: true,
    bevelThickness: BEV,
    bevelSize: BEV,
    bevelSegments: narrow ? 6 : 10,
    curveSegments: narrow ? 24 : 40,
  });
  bodyGeo.translate(0, 0, -(PD - 2 * BEV) / 2);
  phone.add(new THREE.Mesh(bodyGeo, metal));

  const gw = PW - 2 * BEV + 0.006;
  const gh = PH - 2 * BEV + 0.006;
  const gr = PR - BEV + 0.003;
  const front = new THREE.Mesh(rrGeo(gw, gh, gr, 32), frontGlass);
  front.position.z = PD / 2 + 0.0006;
  phone.add(front);
  const sw = gw - 0.03;
  const sh = gh - 0.03;
  const screen = new THREE.Mesh(rrGeo(sw, sh, gr - 0.014, 32), screenMat);
  screen.position.z = PD / 2 + 0.0012;
  phone.add(screen);
  const shine = new THREE.Mesh(rrGeo(gw, gh, gr, 32), reflect);
  shine.position.z = PD / 2 + 0.0018;
  phone.add(shine);
  const glintFront = new THREE.Mesh(rrGeo(sw, sh, gr - 0.014, 32), glintMat);
  glintFront.position.z = PD / 2 + 0.0022;
  phone.add(glintFront);

  const back = new THREE.Mesh(rrGeo(gw, gh, gr, 32), backGlass);
  back.position.z = -PD / 2 - 0.0006;
  back.rotation.y = Math.PI;
  phone.add(back);
  const glintBack = new THREE.Mesh(rrGeo(gw, gh, gr, 32), glintMat);
  glintBack.position.z = -PD / 2 - 0.0016;
  glintBack.rotation.y = Math.PI;
  phone.add(glintBack);

  // camera module (on the back, shows top-left when the back faces the viewer)
  const cam = new THREE.Group();
  const PLT = 0.012;
  const plGeo = new THREE.ExtrudeGeometry(rrShape(0.3, 0.3, 0.078), { depth: PLT, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 4, curveSegments: 24 });
  plGeo.translate(0, 0, -PLT - 0.005);
  cam.add(new THREE.Mesh(plGeo, plateau));
  const ringGeo = new THREE.CylinderGeometry(0.058, 0.058, 0.03, 64);
  const glassGeo = new THREE.CylinderGeometry(0.047, 0.047, 0.032, 64);
  const coreGeo = new THREE.CircleGeometry(0.028, 48);
  const lensZ = -PLT - 0.005 - 0.012;
  [[0.064, 0.064], [0.064, -0.064], [-0.062, 0]].forEach(function (p) {
    const ring = new THREE.Mesh(ringGeo, metal);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(p[0], p[1], lensZ);
    cam.add(ring);
    const glass = new THREE.Mesh(glassGeo, blackGlass);
    glass.rotation.x = Math.PI / 2;
    glass.position.set(p[0], p[1], lensZ - 0.002);
    cam.add(glass);
    const core = new THREE.Mesh(coreGeo, lensCore);
    core.rotation.y = Math.PI;
    core.position.set(p[0], p[1], lensZ - 0.0185);
    cam.add(core);
  });
  const flash = new THREE.Mesh(new THREE.CircleGeometry(0.02, 32), new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffe9bf, emissiveIntensity: 0.35, roughness: 0.4 }));
  flash.rotation.y = Math.PI;
  flash.position.set(-0.064, 0.088, -PLT - 0.0106);
  cam.add(flash);
  const sensor = new THREE.Mesh(new THREE.CircleGeometry(0.016, 32), blackGlass);
  sensor.rotation.y = Math.PI;
  sensor.position.set(-0.064, -0.088, -PLT - 0.0106);
  cam.add(sensor);
  cam.position.set(PW / 2 - 0.2, PH / 2 - 0.2, -PD / 2);
  phone.add(cam);

  // side buttons
  function btn(x, y, h) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.012, h, 0.03), metalDark);
    m.position.set(x, y, 0);
    phone.add(m);
  }
  btn(PW / 2 + 0.003, 0.2, 0.2);
  btn(PW / 2 + 0.003, -0.18, 0.09);
  btn(-PW / 2 - 0.003, 0.42, 0.06);
  btn(-PW / 2 - 0.003, 0.26, 0.12);
  btn(-PW / 2 - 0.003, 0.1, 0.12);

  const tilt = new THREE.Group();
  tilt.add(phone);
  const rig = new THREE.Group();
  rig.add(tilt);
  scene.add(rig);

  // halo rings behind the phone, an echo of the vitrine dial
  const halo = new THREE.Group();
  const haloA = new THREE.Mesh(new THREE.RingGeometry(1.06, 1.064, 160), new THREE.MeshBasicMaterial({ color: 0xd8bf8f, transparent: true, opacity: 0.34, toneMapped: false, depthWrite: false }));
  halo.add(haloA);
  const ticks = [];
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const r0 = i % 10 === 0 ? 1.1 : 1.085;
    ticks.push(Math.cos(a) * 1.07, Math.sin(a) * 1.07, 0, Math.cos(a) * r0, Math.sin(a) * r0, 0);
  }
  const tickGeo = new THREE.BufferGeometry();
  tickGeo.setAttribute("position", new THREE.Float32BufferAttribute(ticks, 3));
  halo.add(new THREE.LineSegments(tickGeo, new THREE.LineBasicMaterial({ color: 0xd8bf8f, transparent: true, opacity: 0.26, toneMapped: false, depthWrite: false })));
  const haloB = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.302, 160), new THREE.MeshBasicMaterial({ color: 0xd8bf8f, transparent: true, opacity: 0.12, toneMapped: false, depthWrite: false }));
  halo.add(haloB);
  halo.position.z = -0.7;
  scene.add(halo);

  // light pool on the floor
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: poolTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  pool.rotation.x = -Math.PI / 2;
  scene.add(pool);

  // gold dust
  const N = narrow ? 150 : 340;
  const dust = new Float32Array(N * 3);
  const speed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    dust[i * 3] = (Math.random() - 0.5) * 7;
    dust[i * 3 + 1] = (Math.random() - 0.5) * 4.4;
    dust[i * 3 + 2] = -2.6 + Math.random() * 3.6;
    speed[i] = 0.025 + Math.random() * 0.09;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dust, 3));
  const dustMat = new THREE.PointsMaterial({ size: narrow ? 0.03 : 0.024, map: spriteTexture(), color: 0xf0d9a8, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false });
  const points = new THREE.Points(dustGeo, dustMat);
  scene.add(points);

  // ---------- screen content ----------
  let lastMinute = "";
  function paintScreen(force) {
    const now = bucharestNow();
    if (!force && now.time === lastMinute) return;
    lastMinute = now.time;
    const st = opts.status ? opts.status() : { text: "", open: true };
    drawScreen(screenCanvas, { time: now.time, date: now.date, status: st.text, open: st.open });
    screenTex.needsUpdate = true;
  }
  paintScreen(true);
  if (document.fonts && document.fonts.load) {
    Promise.all([
      document.fonts.load("400 100px 'Instrument Serif'"),
      document.fonts.load("500 30px Outfit"),
      document.fonts.load("600 30px Outfit"),
      document.fonts.load("400 30px Outfit"),
    ]).then(function () {
      paintScreen(true);
      const fresh = backTexture();
      backGlass.map = fresh;
      backGlass.needsUpdate = true;
      backTex.dispose();
    }).catch(function () {});
  }
  const clock = window.setInterval(function () { paintScreen(false); }, 10000);

  // ---------- layout + animation ----------
  let W = 1;
  let H = 1;
  let L = null;
  function layout() {
    const aspect = W / H;
    const vh = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const vw = vh * aspect;
    if (aspect >= 1.05) {
      const s = clamp(vh * 0.62 / PH, 0.7, 1.08);
      return { x: vw * 0.205, y: -0.02, s: s, fx: vw * 0.16, fy: 0, fs: s * 1.1, pool: -PH * s * 0.62, halo: 1.02 * s };
    }
    const s = clamp(Math.min((vh * 0.4) / PH, (vw * 0.5) / PW), 0.4, 0.9);
    const y = vh * 0.5 - vh * 0.1 - (PH * s) / 2 - 0.06;
    return { x: 0, y: y, s: s, fx: 0, fy: y - 0.05, fs: s * 1.06, pool: y - PH * s * 0.62, halo: s * 0.95 };
  }
  function resize() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    L = layout();
  }
  resize();
  window.addEventListener("resize", resize);

  const S = { scroll: 0, sScroll: 0, px: 0, py: 0, sx: 0, sy: 0, introAt: -1, glintAt: 2.2 };
  let running = true;
  let visible = true;
  let raf = 0;
  const t0 = performance.now();
  let prev = t0;

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) kick();
    }).observe(canvas);
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) kick(); });

  const BACK = Math.PI + 0.52;
  const FRONT = Math.PI * 2 - 0.24;

  function frame(now) {
    raf = 0;
    if (!running || !visible || document.hidden) return;
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const t = (now - t0) / 1000;

    S.sScroll += (S.scroll - S.sScroll) * Math.min(1, dt * 7);
    S.sx += (S.px - S.sx) * Math.min(1, dt * 3.5);
    S.sy += (S.py - S.sy) * Math.min(1, dt * 3.5);

    let ip = 1;
    if (!reduced) ip = S.introAt < 0 ? 0 : clamp((t - S.introAt) / 2.9, 0, 1);
    const ie = easeOut4(ip);
    const k = smooth(0.02, 0.62, S.sScroll);
    const calm = 1 - k * 0.7;
    const live = reduced ? 0 : 1;

    const baseY = lerp(L.y, L.fy, k);
    phone.rotation.y = lerp(BACK - Math.PI * 2.5, BACK, ie) + (FRONT - BACK) * k + Math.sin(t * 0.38) * 0.16 * calm * live;
    phone.rotation.x = lerp(0.7, -0.05, ie) + 0.08 * k + Math.sin(t * 0.55) * 0.028 * live;
    phone.rotation.z = lerp(-0.5, 0.07, ie) * (1 - k);
    tilt.rotation.y = S.sx * 0.24 * live;
    tilt.rotation.x = S.sy * 0.14 * live;
    const sc = lerp(0.62, 1, ie) * lerp(L.s, L.fs, k);
    rig.scale.setScalar(sc);
    rig.position.x = lerp(L.x, L.fx, k);
    rig.position.y = lerp(-2.8, baseY, ie) + Math.sin(t * 0.85) * 0.03 * live;

    halo.position.x = rig.position.x;
    halo.position.y = baseY;
    halo.scale.setScalar(L.halo * lerp(0.6, 1, ie) * (1 + k * 0.28));
    halo.rotation.z = t * 0.03 * live - k * 0.6;
    haloA.material.opacity = 0.34 * ie * (1 - k * 0.45);
    haloB.material.opacity = 0.12 * ie;
    pool.position.set(rig.position.x, L.pool, 0);
    pool.material.opacity = ie;

    key.position.x = 3 + S.sx * 2.4;
    key.position.y = 3.5 - S.sy * 1.6;
    camera.position.z = 5.4 - k * 0.35;
    camera.position.x = S.sx * 0.06;
    camera.position.y = -S.sy * 0.04;
    camera.lookAt(0, 0, 0);

    if (live) {
      const arr = dustGeo.attributes.position.array;
      for (let i = 0; i < N; i++) {
        arr[i * 3 + 1] += speed[i] * dt;
        arr[i * 3] += Math.sin(t * 0.35 + i) * 0.0008;
        if (arr[i * 3 + 1] > 2.3) arr[i * 3 + 1] = -2.3;
      }
      dustGeo.attributes.position.needsUpdate = true;
    }
    dustMat.opacity = 0.8 * Math.max(ie, 0.25);

    if (live && t > S.glintAt) {
      const gp = (t - S.glintAt) / 1.5;
      glintMat.uniforms.t.value = lerp(-0.4, 1.9, gp);
      if (gp >= 1) {
        S.glintAt = t + 4.5 + Math.random() * 2;
        glintMat.uniforms.t.value = -1;
      }
    }

    renderer.render(scene, camera);
    if (live || Math.abs(S.scroll - S.sScroll) > 0.0005) kick();
  }
  function kick() {
    if (!raf) {
      prev = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  kick();

  return {
    play: function () {
      if (S.introAt < 0) S.introAt = (performance.now() - t0) / 1000;
      kick();
    },
    setScroll: function (p) { S.scroll = clamp(p, 0, 1); kick(); },
    setPointer: function (x, y) { S.px = x; S.py = y; kick(); },
    refresh: function () { paintScreen(true); kick(); },
    destroy: function () {
      running = false;
      window.clearInterval(clock);
      window.removeEventListener("resize", resize);
      renderer.dispose();
    },
  };
}

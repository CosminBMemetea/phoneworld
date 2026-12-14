import * as THREE from "./vendor/three.module.js";

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
function smooth(t) {
  return t * t * (3 - 2 * t);
}
function roundedRect(w, h, r) {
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
function screenTexture() {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 1280;
  const g = c.getContext("2d");
  const bg = g.createLinearGradient(0, 0, 640, 1280);
  bg.addColorStop(0, "#7ee7f0");
  bg.addColorStop(0.35, "#1f6f86");
  bg.addColorStop(0.7, "#f3d7a1");
  bg.addColorStop(1, "#f7f1e6");
  g.fillStyle = bg;
  g.fillRect(0, 0, 640, 1280);
  g.fillStyle = "rgba(255,255,255,0.18)";
  g.beginPath();
  g.ellipse(180, 220, 220, 90, -0.4, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#102028";
  g.beginPath();
  g.arc(320, 78, 16, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#f7f3ea";
  g.font = "600 22px sans-serif";
  g.fillText("9:41", 48, 86);
  g.font = "600 20px sans-serif";
  g.fillText("MFI SMARTZONE", 48, 280);
  g.font = "400 92px serif";
  g.fillText("Galaxy", 48, 400);
  g.fillText("S25 Ultra", 48, 500);
  g.fillStyle = "#102028";
  roundRect(g, 48, 560, 280, 88, 28);
  g.fill();
  g.fillStyle = "#d6ef3a";
  g.font = "600 42px sans-serif";
  g.fillText("3.600 lei", 72, 616);
  g.fillStyle = "rgba(16,32,40,0.75)";
  g.font = "500 22px sans-serif";
  g.fillText("256GB  ·  baterie 100%  ·  33 cicluri", 48, 710);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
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
  g.fillStyle = "#07080c";
  g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#f4efe4";
  g.fillRect(360, 0, 140, 120);
  g.fillStyle = "#9af6ff";
  g.fillRect(0, 150, 1024, 28);
  g.fillStyle = "#d6ff3e";
  g.globalAlpha = 0.9;
  g.fillRect(0, 360, 1024, 16);
  g.globalAlpha = 0.35;
  g.fillStyle = "#ffffff";
  g.fillRect(0, 430, 1024, 82);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  pmrem.dispose();
  tex.dispose();
  return env;
}

export function mountPhone(canvas) {
  const narrow = window.matchMedia("(max-width: 959px)").matches;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !narrow,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, narrow ? 1.25 : 1.6));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 30);
  scene.environment = studioEnv(renderer);

  scene.add(new THREE.AmbientLight(0x9aa4b8, 0.35));
  const key = new THREE.DirectionalLight(0xfff6ea, 2.4);
  key.position.set(-2.2, 3.2, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9af6ff, 1.8);
  rim.position.set(3.2, 0.4, -1.2);
  scene.add(rim);
  const lime = new THREE.PointLight(0xd6ff3e, 6, 8);
  lime.position.set(-1.2, -1.4, 1.6);
  scene.add(lime);

  const titanium = new THREE.MeshPhysicalMaterial({
    color: 0xd5dde6,
    metalness: 1,
    roughness: 0.22,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
    envMapIntensity: 1.2,
  });
  const glassBackMat = new THREE.MeshPhysicalMaterial({
    color: 0x9eb4c6,
    metalness: 0.25,
    roughness: narrow ? 0.28 : 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.6,
    sheen: 0.4,
    sheenColor: new THREE.Color(0x7ee7f0),
  });
  const frameGeo = new THREE.ExtrudeGeometry(roundedRect(0.78, 1.64, 0.18), {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 12,
  });
  frameGeo.translate(0, 0, -0.035);
  const chassis = new THREE.Mesh(frameGeo, titanium);
  const backGeo = new THREE.ExtrudeGeometry(roundedRect(0.7, 1.54, 0.16), {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 8,
  });
  const back = new THREE.Mesh(backGeo, glassBackMat);
  back.position.z = -0.056;

  const screenMap = screenTexture();
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 1.46),
    new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false })
  );
  screen.position.z = 0.05;
  const cover = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 1.46),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0.04,
      transparent: true,
      opacity: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.8,
      depthWrite: false,
    })
  );
  cover.position.z = 0.056;
  const hole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.01, 20),
    new THREE.MeshStandardMaterial({ color: 0x101418, metalness: 0.4, roughness: 0.3 })
  );
  hole.rotation.x = Math.PI / 2;
  hole.position.set(0, 0.62, 0.06);

  const island = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.72, 0.02),
    new THREE.MeshPhysicalMaterial({ color: 0x1c2430, metalness: 0.7, roughness: 0.35, clearcoat: 0.4 })
  );
  island.position.set(-0.14, 0.32, -0.062);
  const lenses = new THREE.Group();
  const lensSpots = [[-0.14, 0.52, 0.062], [-0.14, 0.32, 0.07], [-0.14, 0.12, 0.055]];
  lensSpots.forEach(function (spot) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(spot[2], 0.012, 10, 28),
      new THREE.MeshPhysicalMaterial({ color: 0xeef3f7, metalness: 1, roughness: 0.16 })
    );
    ring.position.set(spot[0], spot[1], -0.07);
    const glass = new THREE.Mesh(
      new THREE.SphereGeometry(spot[2] * 0.82, 24, 16),
      new THREE.MeshPhysicalMaterial({
        color: 0x163044,
        metalness: 0.05,
        roughness: 0.03,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        envMapIntensity: 2.2,
      })
    );
    glass.scale.z = 0.28;
    glass.position.set(spot[0], spot[1], -0.074);
    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(spot[2] * 0.22, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xe8fbff })
    );
    glint.position.set(spot[0] - spot[2] * 0.25, spot[1] + spot[2] * 0.25, -0.06);
    lenses.add(ring, glass, glint);
  });
  const flash = new THREE.Mesh(
    new THREE.CircleGeometry(0.018, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff4d2 })
  );
  flash.rotation.y = Math.PI;
  flash.position.set(0.02, 0.54, -0.074);
  const mic = new THREE.Mesh(
    new THREE.CircleGeometry(0.008, 12),
    new THREE.MeshStandardMaterial({ color: 0x0e141c, metalness: 0.5, roughness: 0.4 })
  );
  mic.rotation.y = Math.PI;
  mic.position.set(0.02, 0.48, -0.074);
  const logoPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.028, 0.004),
    new THREE.MeshPhysicalMaterial({ color: 0xd5e2ea, metalness: 0.8, roughness: 0.25 })
  );
  logoPlate.position.set(0, -0.42, -0.058);

  const phone = new THREE.Group();
  phone.add(chassis, back, screen, cover, hole, island, lenses, flash, mic, logoPlate);
  scene.add(phone);
  const sweep = new THREE.PointLight(0xfff6ea, 0, 3);
  scene.add(sweep);
  const lensAnchor = new THREE.Vector3(-0.14, 0.32, -0.08);
  const lensWorld = new THREE.Vector3();
  const camA = new THREE.Vector3();
  const camB = new THREE.Vector3();
  const lookA = new THREE.Vector3();
  const lookB = new THREE.Vector3();

  const state = { progress: 0, px: 0, py: 0, tx: 0, ty: 0 };
  let alive = true;
  let visible = true;

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, narrow ? 1.25 : 1.6));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function frame() {
    if (!alive) return;
    requestAnimationFrame(frame);
    if (!visible) return;
    state.tx += (state.px - state.tx) * 0.07;
    state.ty += (state.py - state.ty) * 0.07;
    const p = state.progress;
    const center = smooth(clamp(p / 0.22, 0, 1));
    const toBack = smooth(clamp((p - 0.14) / 0.26, 0, 1));
    const macroIn = smooth(clamp((p - 0.4) / 0.12, 0, 1));
    const macroOut = smooth(clamp((p - 0.62) / 0.1, 0, 1));
    const macro = macroIn * (1 - macroOut);
    const toFront = smooth(clamp((p - 0.68) / 0.14, 0, 1));
    const into = smooth(clamp((p - 0.8) / 0.2, 0, 1));
    phone.position.x = (narrow ? 0 : 0.72) * (1 - center);
    phone.position.y = narrow ? 0.42 * (1 - toBack) : 0;
    phone.scale.setScalar(narrow ? 0.78 : 1);
    let yaw = (narrow ? 0.28 : 0.5) * (1 - toBack) + Math.PI * toBack;
    yaw = yaw * (1 - toFront) + Math.PI * 2 * toFront;
    phone.rotation.y = yaw + state.tx * 0.12 * (1 - Math.max(macro, into));
    phone.rotation.x = -0.08 * (1 - toBack) + state.ty * -0.08 * (1 - macro);
    phone.rotation.y += Math.sin(performance.now() * 0.0005) * 0.02 * (1 - macro);
    phone.updateMatrixWorld();
    lensWorld.copy(lensAnchor).applyMatrix4(phone.matrixWorld);
    const zWide = narrow ? 5.8 : 4.25;
    const zScreen = narrow ? 2.35 : 1.62;
    camA.set(phone.position.x * 0.15 + state.tx * 0.05, 0.04 + state.ty * 0.03, zWide + (zScreen - zWide) * into);
    camB.copy(lensWorld).add(new THREE.Vector3(0.02, 0.02, narrow ? 1.05 : 0.78));
    camera.position.lerpVectors(camA, camB, macro);
    lookA.set(phone.position.x * 0.1, 0, 0);
    lookB.copy(lensWorld);
    camera.lookAt(lookA.lerp(lookB, macro));
    camera.fov = (narrow ? 32 : 30) - into * 6 - macro * 6;
    camera.updateProjectionMatrix();
    const sweepT = (Math.sin(p * 18) * 0.5 + 0.5);
    sweep.position.set(lensWorld.x + (sweepT - 0.5) * 0.35, lensWorld.y + 0.08, lensWorld.z + 0.25);
    sweep.intensity = macro * (narrow ? 8 : 16);
    renderer.render(scene, camera);
  }

  const io = new IntersectionObserver(function (entries) {
    visible = entries.some(function (entry) { return entry.isIntersecting; });
  }, { threshold: 0.01 });
  io.observe(canvas.parentElement || canvas);
  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(frame);

  return {
    setProgress: function (v) { state.progress = v; },
    setPointer: function (x, y) { state.px = x; state.py = y; },
    resize: resize,
    dispose: function () {
      alive = false;
      io.disconnect();
      window.removeEventListener("resize", resize);
      renderer.dispose();
    },
  };
}

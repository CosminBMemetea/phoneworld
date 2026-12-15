// Watch-dial phone wheel. Desktop: the stage is pinned and page scroll turns the
// dial (drag, keys, buttons and the spin all move the scroll position, so the
// wheel and the page never disagree). Phones and reduced motion: the dial turns
// by swipe, buttons and keys, without pinning.

const NS = "http://www.w3.org/2000/svg";
const TAU = Math.PI * 2;

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function pad2(n) { return String(n).padStart(2, "0"); }
function wrap(v, n) { return ((v % n) + n) % n; }
function shortest(d, n) { return wrap(d + n / 2, n) - n / 2; }
function lei(v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
function easeOutExpo(t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); }
function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

function tween(dur, ease, onUpdate, onDone) {
  let raf = 0;
  let dead = false;
  const start = performance.now();
  function tick(now) {
    if (dead) return;
    const t = dur <= 0 ? 1 : clamp((now - start) / (dur * 1000), 0, 1);
    onUpdate(ease(t));
    if (t < 1) raf = requestAnimationFrame(tick);
    else if (onDone) onDone();
  }
  raf = requestAnimationFrame(tick);
  return { kill: function () { dead = true; cancelAnimationFrame(raf); } };
}

function el(tag, attrs, parent) {
  const node = document.createElementNS(NS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(node);
  return node;
}

export function createWheel(stage, opts) {
  opts = opts || {};
  const ScrollTrigger = opts.ScrollTrigger || null;
  const lenis = opts.lenis || null;
  const reduced = !!opts.reduced;
  const list = stage.querySelector(".wheel-items");
  const wheel = stage.querySelector(".wheel");
  const svg = stage.querySelector(".dial");
  const needle = stage.querySelector(".needle");
  const tether = stage.querySelector(".tether");
  const specs = stage.querySelector(".specs");
  const ui = stage.querySelector(".wheel-ui");
  const hint = stage.querySelector(".wheel-hint");
  const cursor = document.querySelector(".wcursor");
  const lis = Array.prototype.slice.call(list.children);
  const n = lis.length;
  if (!n) return null;
  const step = TAU / n;

  const data = lis.map(function (li, i) {
    const d = li.dataset;
    return {
      i: i,
      li: li,
      brand: d.brand || "",
      model: d.model || "",
      color: d.color || "",
      cond: d.cond || "used",
      badge: d.badge || "",
      price: Number(d.price) || 0,
      storage: d.storage || "",
      ram: d.ram || "",
      battery: d.battery ? Number(d.battery) : null,
      cycles: d.cycles || "",
      sim: d.sim || "",
      warranty: d.warranty || "",
      glow: d.glow || "#d8bf8f",
      code: d.code || "",
      wa: d.wa || "https://wa.me/40725822522",
    };
  });

  // ---------- DOM setup ----------
  stage.classList.add("is-on");
  specs.hidden = false;
  ui.hidden = false;
  const shades = [];
  const hits = [];
  data.forEach(function (d) {
    const card = d.li.querySelector(".wi-card");
    const shade = document.createElement("span");
    shade.className = "wi-shade";
    card.appendChild(shade);
    shades.push(shade);
    const over = document.createElement("span");
    over.className = "wi-over";
    over.textContent = "Peste buget";
    card.appendChild(over);
    const hit = document.createElement("button");
    hit.type = "button";
    hit.className = "wi-hit";
    hit.setAttribute("aria-label", d.brand + " " + d.model + " " + d.color + ", " + lei(d.price) + " lei");
    d.li.appendChild(hit);
    hits.push(hit);
    const info = d.li.querySelector(".wi-info");
    if (info) info.setAttribute("aria-hidden", "true");
    info && info.querySelectorAll("a").forEach(function (a) { a.tabIndex = -1; });
  });
  specs.querySelector(".sp-total").textContent = pad2(n);

  // ---------- state ----------
  const G = { vertical: false, w: 0, h: 0, cx: 0, cy: 0, R: 0, cw: 0, ch: 0, anchor: 0, rt: 0, leftw: 0 };
  let pos = 0;
  let extra = 0;
  let sel = -1;
  let shown = -1;
  let hold = 0;
  let budget = Infinity;
  let rotG = null;
  let roseG = null;
  let nums = [];
  let driver = null;

  // ---------- geometry ----------
  function measure() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    G.vertical = reduced || vw < 1100 || vw / vh < 1.2;
    stage.classList.toggle("is-v", G.vertical);
    G.w = stage.clientWidth;
    if (!G.vertical) {
      G.h = Math.max(stage.clientHeight, 640);
      G.ch = clamp(G.h * 0.44, 250, 480);
      G.cw = G.ch * 0.75;
      G.R = G.h * 0.5;
      G.cx = Math.max(G.R * 0.36 + 10, G.w * 0.04 + G.R * 0.22);
      G.cy = G.h / 2 + 18;
      G.anchor = 0;
      G.rt = G.R * 0.62;
      G.leftw = Math.round(G.cx + G.R + G.cw / 2 + clamp(G.w * 0.05, 48, 110));
      stage.style.setProperty("--leftw", G.leftw + "px");
      stage.style.removeProperty("--wheelh");
    } else {
      G.ch = clamp(Math.min(G.w * 0.6 * (4 / 3), vh * 0.5), 240, 440);
      G.cw = G.ch * 0.75;
      G.R = clamp(G.w * 0.64, 230, 520);
      const top = 64;
      G.cx = G.w / 2;
      G.cy = top + G.ch / 2 + G.R;
      G.anchor = -Math.PI / 2;
      G.rt = G.R + G.ch / 2 + 16;
      G.h = Math.round(top + G.ch + 36);
      stage.style.setProperty("--wheelh", G.h + "px");
      stage.style.removeProperty("--leftw");
    }
    stage.style.setProperty("--cw", Math.round(G.cw) + "px");
    stage.style.setProperty("--ch", Math.round(G.ch) + "px");
    drawDial();
    placeFixed();
    draw();
  }

  function drawDial() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const cx = G.cx;
    const cy = G.cy;
    el("circle", { cx: cx, cy: cy, r: G.R, class: "ring-2" }, svg);
    rotG = el("g", {}, svg);
    el("circle", { cx: cx, cy: cy, r: G.rt, class: "ring" }, rotG);
    function tick(a, len, cls) {
      const r1 = G.rt + len;
      el("line", {
        x1: cx + Math.cos(a) * G.rt, y1: cy + Math.sin(a) * G.rt,
        x2: cx + Math.cos(a) * r1, y2: cy + Math.sin(a) * r1,
        class: cls,
      }, rotG);
    }
    for (let k = 0; k < 180; k++) {
      const a = G.anchor + (k / 180) * TAU;
      let near = false;
      for (let i = 0; i < n; i++) if (Math.abs(shortest((a - G.anchor) / step - i, n)) < 0.03) near = true;
      if (!near) tick(a, k % 5 === 0 ? 9 : 5, "tk");
    }
    for (let i = 0; i < n; i++) tick(G.anchor + i * step, 16, "tk mj");
    nums = [];
    for (let i = 0; i < n; i++) {
      const a = G.anchor + i * step;
      const r = G.vertical ? G.rt + 30 : G.rt - 24;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      const deg = (a * 180) / Math.PI + (G.vertical ? 90 : 0);
      const t = el("text", { x: x, y: y, class: "num", "text-anchor": "middle", "dominant-baseline": "middle", transform: "rotate(" + deg + " " + x + " " + y + ")" }, rotG);
      t.textContent = pad2(i + 1);
      nums.push(t);
    }
    if (!G.vertical) {
      const rh = G.R * 0.3;
      el("circle", { cx: cx, cy: cy, r: rh, class: "hubdisc" }, svg);
      roseG = el("g", {}, svg);
      for (let k = 0; k < 36; k++) {
        const a = (k / 36) * TAU;
        el("circle", { cx: cx + Math.cos(a) * rh * 0.36, cy: cy + Math.sin(a) * rh * 0.36, r: rh * 0.52, class: "rose" }, roseG);
      }
      const tr = rh * 0.84;
      const defs = el("defs", {}, svg);
      el("path", { id: "hubpath", d: "M " + (cx - tr) + " " + cy + " a " + tr + " " + tr + " 0 1 1 " + 2 * tr + " 0 a " + tr + " " + tr + " 0 1 1 " + -2 * tr + " 0" }, defs);
      const spinG = el("g", { class: "spinme" }, svg);
      spinG.style.transformOrigin = cx + "px " + cy + "px";
      const text = el("text", { class: "hubtext" }, spinG);
      const tp = el("textPath", { href: "#hubpath", textLength: String(Math.floor(TAU * tr * 0.985)), lengthAdjust: "spacing" }, text);
      tp.textContent = "MFI SmartZone · Oradea · testate în magazin · factură și garanție · ";
      el("circle", { cx: cx, cy: cy, r: 3, fill: "#d8bf8f" }, svg);
      el("circle", { cx: cx, cy: cy, r: rh * 0.62, class: "ring" }, svg);
    } else {
      roseG = null;
    }
  }

  function placeFixed() {
    if (!G.vertical) {
      const nx = G.cx + G.rt + 30;
      needle.style.transform = "translate(" + nx + "px," + G.cy + "px) rotate(45deg)";
      const tx = G.cx + G.R + G.cw / 2 + 16;
      const tw = Math.max(0, G.leftw - tx - 18);
      tether.style.display = tw > 20 ? "" : "none";
      tether.style.width = tw + "px";
      tether.style.transform = "translate(" + tx + "px," + G.cy + "px)";
      stage.style.setProperty("--gx", ((G.cx + G.R) / G.w) * 100 + "%");
      stage.style.setProperty("--gy", (G.cy / G.h) * 100 + "%");
    } else {
      const ny = G.cy - G.rt + 8;
      needle.style.transform = "translate(" + G.cx + "px," + ny + "px) rotate(45deg)";
      tether.style.display = "none";
      stage.style.setProperty("--gx", "50%");
      stage.style.setProperty("--gy", "22%");
    }
  }

  // ---------- render ----------
  function draw() {
    const vis = pos + extra;
    for (let i = 0; i < n; i++) {
      const d = shortest(i - vis, n);
      const a = Math.abs(d);
      const th = G.anchor + d * step;
      const x = G.cx + G.R * Math.cos(th);
      const y = G.cy + G.R * Math.sin(th);
      const s = 0.31 + 0.69 * Math.exp(-a * 1.45);
      const o = clamp(1.32 - a * (G.vertical ? 0.5 : 0.36), 0, 1);
      const rot = d * step * (180 / Math.PI) * 0.2;
      const li = lis[i];
      li.style.transform = "translate3d(" + (x - G.cw / 2).toFixed(1) + "px," + (y - G.ch / 2).toFixed(1) + "px,0) rotate(" + rot.toFixed(2) + "deg) scale(" + s.toFixed(4) + ")";
      li.style.opacity = o.toFixed(3);
      li.style.zIndex = String(100 - Math.round(a * 10));
      li.style.visibility = o < 0.02 ? "hidden" : "visible";
      shades[i].style.opacity = Math.min(a * 0.5, 0.72).toFixed(3);
      li.style.pointerEvents = a < 2.6 ? "" : "none";
    }
    const deg = (-vis * step * 180) / Math.PI;
    if (rotG) rotG.setAttribute("transform", "rotate(" + deg.toFixed(3) + " " + G.cx + " " + G.cy + ")");
    if (roseG) roseG.setAttribute("transform", "rotate(" + (deg * 0.5).toFixed(3) + " " + G.cx + " " + G.cy + ")");
    const now = wrap(Math.round(vis), n);
    if (now !== sel) {
      if (sel >= 0) {
        lis[sel].classList.remove("is-sel");
        nums[sel] && nums[sel].classList.remove("on");
      }
      sel = now;
      lis[sel].classList.add("is-sel");
      nums[sel] && nums[sel].classList.add("on");
      if (!hold) showSpecs(sel);
    }
  }

  // ---------- specs panel ----------
  const sp = {
    n: specs.querySelector(".sp-n"),
    badge: specs.querySelector(".sp-badge"),
    brand: specs.querySelector(".sp-brand"),
    model: specs.querySelector(".sp-model"),
    color: specs.querySelector(".sp-color"),
    odo: specs.querySelector(".odo"),
    priceSr: specs.querySelector(".sp-price-sr"),
    gauge: specs.querySelector(".sp-gauge"),
    arc: specs.querySelector(".g-arc"),
    gb: specs.querySelector(".g-val b"),
    gs: specs.querySelector(".g-val span"),
    grid: specs.querySelector(".sp-grid"),
    wa: specs.querySelector(".sp-wa"),
    fine: specs.querySelector(".sp-fine"),
  };

  function odoSet(str) {
    if (sp.odo.dataset.v === str) return;
    if (!sp.odo.dataset.v || sp.odo.dataset.v.length !== str.length) {
      sp.odo.textContent = "";
      let k = 0;
      for (const ch of str) {
        if (/\d/.test(ch)) {
          const col = document.createElement("span");
          col.className = "col";
          const strip = document.createElement("span");
          strip.style.setProperty("--i", String(k++));
          for (let dgt = 0; dgt <= 9; dgt++) {
            const it = document.createElement("i");
            it.textContent = String(dgt);
            strip.appendChild(it);
          }
          col.appendChild(strip);
          sp.odo.appendChild(col);
        } else {
          const sep = document.createElement("span");
          sep.className = "sep";
          sep.textContent = ch;
          sp.odo.appendChild(sep);
        }
      }
      void sp.odo.offsetWidth;
    }
    sp.odo.dataset.v = str;
    let j = 0;
    const strips = sp.odo.querySelectorAll(".col > span");
    for (const ch of str) {
      if (/\d/.test(ch)) {
        strips[j].style.transform = "translateY(" + -Number(ch) * 1.1 + "em)";
        j++;
      }
    }
  }

  function restart(node) {
    const clone = node.cloneNode(false);
    node.parentNode.replaceChild(clone, node);
    return clone;
  }

  function showSpecs(i) {
    if (i === shown) return;
    shown = i;
    const d = data[i];
    sp.n.textContent = pad2(i + 1);
    sp.badge.textContent = d.badge;
    sp.badge.classList.toggle("is-offer", /oferta/i.test(d.badge));
    sp.brand.textContent = d.brand;
    sp.model = restart(sp.model);
    let k = 0;
    for (const ch of d.model) {
      const s = document.createElement("span");
      s.className = "ch";
      s.style.setProperty("--i", String(k++));
      s.textContent = ch;
      sp.model.appendChild(s);
    }
    sp.color = restart(sp.color);
    sp.color.className = "sp-color gold";
    sp.color.textContent = d.color;
    odoSet(lei(d.price));
    sp.priceSr.textContent = lei(d.price) + " lei";

    const sealed = /sigilat/i.test(d.badge);
    if (d.battery != null) {
      sp.gauge.classList.remove("is-new");
      sp.arc.style.strokeDashoffset = String(100 - d.battery);
      sp.gb.textContent = d.battery + "%";
      sp.gs.textContent = "baterie";
    } else {
      sp.gauge.classList.add("is-new");
      sp.arc.style.strokeDashoffset = "0";
      sp.gb.textContent = "Nou";
      sp.gs.textContent = sealed ? "sigilat" : "nefolosit";
    }

    const rows = [["Stocare", d.storage]];
    if (d.ram) rows.push(["Memorie RAM", d.ram]);
    if (d.sim) rows.push(["SIM", d.sim]);
    if (d.cycles) rows.push(["Cicluri", d.cycles]);
    if (d.battery != null && !d.cycles) rows.push(["Baterie", d.battery + "%"]);
    rows.push(["Garanție", d.warranty + " luni"]);
    if (rows.length < 4) rows.push(["Livrare", "Gratuită"]);
    if (rows.length < 4) rows.push(["Rate", "Cu buletinul"]);
    sp.grid.textContent = "";
    rows.slice(0, 4).forEach(function (r, idx) {
      const wrapEl = document.createElement("div");
      wrapEl.style.setProperty("--i", String(idx));
      const dt = document.createElement("dt");
      dt.textContent = r[0];
      const dd = document.createElement("dd");
      dd.textContent = r[1];
      wrapEl.appendChild(dt);
      wrapEl.appendChild(dd);
      sp.grid.appendChild(wrapEl);
    });

    sp.wa.href = d.wa;
    sp.wa.setAttribute("aria-label", "Rezervă " + d.brand + " " + d.model + " " + d.color + " pe WhatsApp");
    sp.fine.textContent = (d.code ? "Cod " + d.code + ". " : "") + "Preț final, cu factură și garanție. Stocul se confirmă pe WhatsApp înainte de factură.";
    stage.style.setProperty("--glow", d.glow);
  }

  function setHold(on) {
    hold = Math.max(0, hold + (on ? 1 : -1));
    specs.classList.toggle("is-spinning", hold > 0);
    if (!hold) showSpecs(sel);
  }

  // ---------- drivers ----------
  function scrollDriver() {
    let tw = null;
    let snapT = 0;
    let tweening = false;
    const st = ScrollTrigger.create({
      trigger: stage,
      start: "top top",
      end: function () { return "+=" + Math.round(window.innerHeight * 0.36 * (n - 1)); },
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      snap: lenis ? false : { snapTo: 1 / (n - 1), duration: { min: 0.25, max: 0.7 }, delay: 0.08, ease: "power2.inOut" },
      onToggle: function (self) { document.documentElement.classList.toggle("in-wheel", self.isActive); },
      onUpdate: function (self) {
        if (tweening) return;
        pos = self.progress * (n - 1);
        draw();
      },
    });
    function yAt(p) { return st.start + (clamp(p, 0, n - 1) / (n - 1)) * (st.end - st.start); }
    function jump(y) {
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
    }
    function settle() {
      if (tweening || dragging) return;
      const y = window.scrollY;
      if (y <= st.start + 1 || y >= st.end - 1) return;
      const ty = yAt(Math.round(pos));
      if (Math.abs(ty - y) < 1.5) return;
      lenis.scrollTo(ty, { duration: 0.85, easing: easeOutCubic });
    }
    function onLenis() {
      window.clearTimeout(snapT);
      if (tweening || dragging) return;
      snapT = window.setTimeout(settle, 170);
    }
    if (lenis) lenis.on("scroll", onLenis);

    function goTo(i, o) {
      o = o || {};
      i = wrap(i, n);
      const inside = window.scrollY >= st.start - 2 && window.scrollY <= st.end + 2;
      if (!inside) {
        const near = !o.retry && Math.abs(window.scrollY - st.start) < window.innerHeight * 1.2;
        const again = function () { goTo(i, Object.assign({}, o, { retry: true })); };
        if (near) {
          const y0 = yAt(pos);
          if (lenis) lenis.scrollTo(y0, { duration: 0.7, onComplete: again });
          else { window.scrollTo({ top: y0, behavior: "smooth" }); window.setTimeout(again, 750); }
          return;
        }
        const y = yAt(i);
        if (lenis) lenis.scrollTo(y, { duration: 1.6 });
        else window.scrollTo({ top: y, behavior: "smooth" });
        return;
      }
      if (tw) tw.kill();
      const p0 = pos;
      const e0 = extra;
      const sDelta = i - p0;
      const vDelta = shortest(i - (p0 + e0), n) + (o.spins || 0) * n;
      const eEnd = e0 + vDelta - sDelta;
      tweening = true;
      if (o.spins) setHold(true);
      if (lenis) lenis.stop();
      tw = tween(o.dur != null ? o.dur : 0.9, o.spins ? easeOutExpo : easeInOutCubic, function (e) {
        pos = p0 + sDelta * e;
        extra = e0 + (eEnd - e0) * e;
        jump(yAt(pos));
        draw();
      }, function () {
        tw = null;
        pos = i;
        extra = 0;
        tweening = false;
        if (lenis) lenis.start();
        jump(yAt(i));
        draw();
        if (o.spins) setHold(false);
      });
    }
    function dragTo(p) {
      pos = clamp(p, 0, n - 1);
      jump(yAt(pos));
      draw();
    }
    return {
      goTo: goTo,
      dragTo: dragTo,
      clampPos: function (p) { return clamp(p, 0, n - 1); },
      busy: function () { return tweening; },
      revealAt: function (i) {
        const y = yAt(i);
        if (lenis) lenis.scrollTo(y, { duration: 1.8 });
        else window.scrollTo({ top: y, behavior: "smooth" });
      },
      destroy: function () {
        if (tw) tw.kill();
        if (lenis) lenis.off("scroll", onLenis);
        st.kill(true);
      },
    };
  }

  function manualDriver() {
    let tw = null;
    function goTo(i, o) {
      o = o || {};
      if (tw) tw.kill();
      const v0 = pos + extra;
      extra = 0;
      pos = v0;
      const vDelta = shortest(wrap(i, n) - v0, n) + (o.spins || 0) * n;
      if (reduced) {
        pos = wrap(i, n);
        draw();
        return;
      }
      if (o.spins) setHold(true);
      tw = tween(o.dur != null ? o.dur : 0.8, o.spins ? easeOutExpo : easeInOutCubic, function (e) {
        pos = v0 + vDelta * e;
        draw();
      }, function () {
        tw = null;
        pos = wrap(Math.round(pos), n);
        draw();
        if (o.spins) setHold(false);
      });
    }
    return {
      goTo: goTo,
      dragTo: function (p) { if (tw) { tw.kill(); tw = null; } pos = p; draw(); },
      clampPos: function (p) { return p; },
      busy: function () { return !!tw; },
      revealAt: function (i) {
        stage.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
        goTo(i);
      },
      destroy: function () { if (tw) tw.kill(); },
    };
  }

  function setupDriver() {
    if (driver) driver.destroy();
    const useScroll = !G.vertical && ScrollTrigger && !reduced;
    driver = useScroll ? scrollDriver() : manualDriver();
    if (hint) hint.textContent = useScroll ? "Derulează sau trage de roată" : "Glisează roata sau atinge un telefon";
  }

  // ---------- input ----------
  let dragging = false;
  let moved = false;
  let lastA = 0;
  let lastX = 0;
  let startPos = 0;
  let acc = 0;
  let vel = 0;
  let lastT = 0;
  let downId = null;

  function local(e) {
    const r = wheel.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  wheel.addEventListener("pointerdown", function (e) {
    if (e.button !== 0 || driver.busy()) return;
    stopUnwind();
    const p = local(e);
    dragging = true;
    moved = false;
    downId = e.pointerId;
    lastA = Math.atan2(p.y - G.cy, p.x - G.cx);
    lastX = p.x;
    startPos = pos;
    acc = 0;
    vel = 0;
    lastT = performance.now();
    if (cursor) cursor.classList.add("is-down");
  });
  window.addEventListener("pointermove", function (e) {
    if (!dragging || e.pointerId !== downId) return;
    const p = local(e);
    let dp;
    if (G.vertical) {
      dp = -(p.x - lastX) / (G.R * step);
      lastX = p.x;
    } else {
      const a = Math.atan2(p.y - G.cy, p.x - G.cx);
      let da = a - lastA;
      if (da > Math.PI) da -= TAU;
      if (da < -Math.PI) da += TAU;
      lastA = a;
      dp = -da / step;
    }
    acc += dp;
    if (!moved && Math.abs(acc) > 0.04) {
      moved = true;
      stage.classList.add("is-touched");
      try { wheel.setPointerCapture(downId); } catch (err) {}
    }
    if (!moved) return;
    const now = performance.now();
    const dt = Math.max(1, now - lastT);
    lastT = now;
    vel = vel * 0.7 + (dp / dt) * 1000 * 0.3;
    driver.dragTo(driver.clampPos(startPos + acc));
  });
  function release(e) {
    if (!dragging || (e && e.pointerId !== downId)) return;
    dragging = false;
    if (cursor) cursor.classList.remove("is-down");
    if (!moved) return;
    const target = Math.round(driver.clampPos(pos + clamp(vel * 0.22, -2.5, 2.5)));
    go(target, { dur: 0.75 });
    window.setTimeout(function () { moved = false; }, 0);
  }
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", function (e) {
    if (!dragging || e.pointerId !== downId) return;
    dragging = false;
    if (cursor) cursor.classList.remove("is-down");
    if (moved) go(Math.round(driver.clampPos(pos)), { dur: 0.5 });
  });

  hits.forEach(function (hit, i) {
    hit.addEventListener("click", function () {
      if (moved) return;
      stage.classList.add("is-touched");
      if (i !== sel) go(i);
    });
    hit.addEventListener("focus", function () {
      if (hit.matches(":focus-visible") && i !== sel) go(i);
    });
  });
  stage.addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest(".budget")) return;
    if (!stage.contains(document.activeElement)) return;
    let d = 0;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") d = 1;
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") d = -1;
    if (!d) return;
    e.preventDefault();
    go(sel + d);
    const target = hits[wrap(sel + d, n)];
    if (target && document.activeElement && document.activeElement.classList.contains("wi-hit")) target.focus({ preventScroll: true });
  });
  ui.querySelectorAll("[data-step]").forEach(function (b) {
    b.addEventListener("click", function () {
      stage.classList.add("is-touched");
      go(sel + Number(b.getAttribute("data-step")));
    });
  });

  // spin
  const spinBtn = ui.querySelector(".spin");
  spinBtn.addEventListener("click", function () {
    if (driver.busy()) return;
    const pool = data.filter(function (d) { return d.i !== sel && d.price <= budget; });
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)].i;
    stage.classList.add("is-touched");
    spinBtn.classList.add("is-busy");
    go(pick, { spins: reduced ? 0 : 2, dur: reduced ? 0 : 2.6 });
    window.setTimeout(function () { spinBtn.classList.remove("is-busy"); }, reduced ? 0 : 2600);
  });

  // budget
  const range = ui.querySelector("#budget");
  const out = ui.querySelector("#budget-v");
  const prices = data.map(function (d) { return d.price; });
  const lo = Math.floor(Math.min.apply(null, prices) / 100) * 100;
  const hi = Math.ceil(Math.max.apply(null, prices) / 500) * 500;
  range.min = String(lo);
  range.max = String(hi);
  range.step = "50";
  range.value = String(hi);
  function readBudget() {
    const v = Number(range.value);
    budget = v >= hi ? Infinity : v;
    range.style.setProperty("--p", ((v - lo) / (hi - lo)) * 100 + "%");
    const fits = data.filter(function (d) { return d.price <= budget; }).length;
    out.textContent = budget === Infinity ? "orice buget" : "până la " + lei(v) + " lei · " + fits + (fits === 1 ? " telefon" : " telefoane");
    data.forEach(function (d) { d.li.classList.toggle("is-over", d.price > budget); });
  }
  range.addEventListener("input", readBudget);
  range.addEventListener("change", function () {
    if (budget === Infinity) return;
    let best = -1;
    data.forEach(function (d) { if (d.price <= budget && (best < 0 || d.price > data[best].price)) best = d.i; });
    if (best >= 0 && best !== sel) go(best, { dur: 1.1 });
  });
  readBudget();

  // drag cursor label
  if (cursor && window.matchMedia("(pointer: fine)").matches) {
    let cx = 0;
    let cy = 0;
    let raf = 0;
    const follow = function () {
      raf = 0;
      cursor.style.left = cx + "px";
      cursor.style.top = cy + "px";
    };
    wheel.addEventListener("pointermove", function (e) {
      cx = e.clientX;
      cy = e.clientY;
      const overHit = e.target.closest && e.target.closest(".wi-hit");
      const label = overHit && !overHit.parentNode.classList.contains("is-sel") ? "Alege" : "Trage";
      if (cursor.firstChild.textContent !== label) cursor.firstChild.textContent = label;
      cursor.classList.add("is-on");
      if (!raf) raf = requestAnimationFrame(follow);
    });
    wheel.addEventListener("pointerleave", function () { if (!dragging) cursor.classList.remove("is-on"); });
  }

  // first look: the dial unwinds one turn into place
  let unwound = false;
  let unwindTw = null;
  function unwind() {
    if (unwound) return;
    unwound = true;
    if (reduced || dragging || driver.busy()) return;
    setHold(true);
    extra -= n;
    const e0 = extra;
    draw();
    unwindTw = tween(2.4, easeOutExpo, function (e) {
      extra = e0 * (1 - e);
      draw();
    }, function () {
      unwindTw = null;
      extra = 0;
      draw();
      setHold(false);
    });
  }
  function stopUnwind() {
    if (!unwindTw) return;
    unwindTw.kill();
    unwindTw = null;
    setHold(false);
  }
  function go(i, o) {
    stopUnwind();
    driver.goTo(i, o);
  }

  // ---------- boot ----------
  measure();
  setupDriver();
  showSpecs(sel);
  let lastMode = G.vertical;
  let rT = 0;
  let lastW = window.innerWidth;
  window.addEventListener("resize", function () {
    window.clearTimeout(rT);
    rT = window.setTimeout(function () {
      if (G.vertical && window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      measure();
      if (G.vertical !== lastMode) {
        lastMode = G.vertical;
        setupDriver();
        if (ScrollTrigger) ScrollTrigger.refresh();
      }
    }, 160);
  });

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        unwind();
        io.disconnect();
      }
    }, { threshold: 0.45 });
    io.observe(stage);
  }

  return {
    reveal: function (i) { driver.revealAt(i); },
    refresh: measure,
  };
}

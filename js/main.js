import { createWheel } from "./wheel.js";

const root = document.documentElement;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const isNarrow = function () { return window.matchMedia("(max-width: 860px)").matches; };
const gsap = window.gsap || null;
const ScrollTrigger = window.ScrollTrigger || null;
const motion = !reduced && gsap && ScrollTrigger;
let lenis = null;
let hero = null;
let introDone = false;

if (finePointer) root.classList.add("has-pointer");

// ---------- shop status (Europe/Bucharest) ----------
function bucharestParts() {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Bucharest", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const parts = {};
  fmt.formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
  return {
    year: Number(parts.year), month: Number(parts.month), day: Number(parts.day),
    mins: Number(parts.hour) * 60 + Number(parts.minute), weekday: parts.weekday,
  };
}

function shopStatus() {
  const p = bucharestParts();
  if (p.year === 2026 && p.month === 12 && (p.day === 25 || p.day === 26)) return { text: "Închis de sărbători", open: false };
  if (p.year === 2027 && p.month === 1 && (p.day === 1 || p.day === 2)) return { text: "Închis de sărbători", open: false };
  if (p.year === 2026 && p.month === 12 && (p.day === 24 || p.day === 31)) {
    return p.mins >= 600 && p.mins < 960 ? { text: "Deschis până la 16:00", open: true } : { text: "Închis · program de sărbători 10:00–16:00", open: false };
  }
  const hours = { Mon: [600, 1080], Tue: [600, 1080], Wed: [600, 1080], Thu: [600, 1080], Fri: [600, 1080], Sat: [600, 840] };
  const span = hours[p.weekday];
  if (span && p.mins >= span[0] && p.mins < span[1]) {
    return { text: "Deschis acum · până la " + String(Math.floor(span[1] / 60)).padStart(2, "0") + ":" + String(span[1] % 60).padStart(2, "0"), open: true };
  }
  if (p.weekday === "Sat" || p.weekday === "Sun") return { text: "Închis · deschide luni la 10:00", open: false };
  if (span && p.mins < span[0]) return { text: "Închis · deschide azi la 10:00", open: false };
  if (p.weekday === "Fri") return { text: "Închis · deschide sâmbătă la 10:00", open: false };
  return { text: "Închis · deschide mâine la 10:00", open: false };
}

function paintStatus() {
  const s = shopStatus();
  document.querySelectorAll("[data-status]").forEach(function (el) { el.textContent = s.text; });
  root.classList.toggle("shop-closed", !s.open);
  const dayIdx = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[bucharestParts().weekday];
  document.querySelectorAll(".hours tr[data-days]").forEach(function (tr) {
    tr.classList.toggle("is-today", tr.getAttribute("data-days").split(" ").indexOf(String(dayIdx)) >= 0);
  });
}
paintStatus();
window.setInterval(paintStatus, 60000);

// ---------- nav ----------
const nav = document.querySelector(".nav");
const toggle = document.querySelector(".nav-toggle");
const menu = document.getElementById("site-menu");
function setMenu(open) {
  nav.classList.toggle("is-open", open);
  toggle.setAttribute("aria-expanded", open ? "true" : "false");
  if (lenis) open ? lenis.stop() : lenis.start();
  document.body.style.overflow = open ? "hidden" : "";
}
if (toggle && menu) {
  toggle.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });
  menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("is-open")) setMenu(false); });
}
let lastY = window.scrollY;
function onScroll() {
  const y = window.scrollY;
  nav.classList.toggle("is-solid", y > 24);
  const down = y > lastY + 4;
  const up = y < lastY - 4;
  if (down && y > window.innerHeight * 0.9 && !nav.classList.contains("is-open")) nav.classList.add("is-hidden");
  else if (up || y < 80) nav.classList.remove("is-hidden");
  if (Math.abs(y - lastY) > 4) lastY = y;
  root.classList.toggle("show-float", y > window.innerHeight * 0.75);
}
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

// ---------- split headings into masked words ----------
function splitWords(node, counter) {
  Array.prototype.slice.call(node.childNodes).forEach(function (child) {
    if (child.nodeType === 3) {
      const parts = child.textContent.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      parts.forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
        const m = document.createElement("span");
        m.className = "wm";
        const w = document.createElement("span");
        w.className = "w";
        w.style.setProperty("--i", String(counter.i++));
        w.textContent = part;
        m.appendChild(w);
        frag.appendChild(m);
      });
      node.replaceChild(frag, child);
    } else if (child.nodeType === 1) {
      splitWords(child, counter);
    }
  });
}
document.querySelectorAll(".split").forEach(function (h) { splitWords(h, { i: 0 }); });

// ---------- reveal on scroll ----------
const reveals = document.querySelectorAll(".rv");
if (reduced || !("IntersectionObserver" in window)) {
  reveals.forEach(function (el) { el.classList.add("in"); });
} else {
  const io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("in");
      const num = entry.target.querySelector("[data-count]");
      if (num) countUp(num);
      io.unobserve(entry.target);
    });
  }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });
  reveals.forEach(function (el) { io.observe(el); });
}
function countUp(el) {
  if (el.dataset.done) return;
  el.dataset.done = "1";
  const target = Number(el.getAttribute("data-count")) || 0;
  const t0 = performance.now();
  (function tick(now) {
    const t = Math.min(1, (now - t0) / 1400);
    const e = 1 - Math.pow(1 - t, 4);
    el.textContent = (target * e).toFixed(1).replace(".", ",");
    if (t < 1) requestAnimationFrame(tick);
  })(t0);
}

// ---------- smooth scroll ----------
if (motion) {
  gsap.registerPlugin(ScrollTrigger);
  if (finePointer && !isNarrow() && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.9 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
}
document.querySelectorAll('a[href^="#"]').forEach(function (link) {
  link.addEventListener("click", function (e) {
    const id = link.getAttribute("href");
    if (link.hasAttribute("data-goto")) return;
    const target = id === "#top" ? document.body : id.length > 1 ? document.querySelector(id) : null;
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(id === "#top" ? 0 : target, { offset: -10, duration: 1.6 });
    else if (id === "#top") window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    else target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  });
});

// ---------- hero 3D ----------
const canvas = document.getElementById("hero-canvas");
function webglOK() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch (err) {
    return false;
  }
}
const saveData = navigator.connection && navigator.connection.saveData;
if (canvas && webglOK() && !saveData) {
  import("./hero3d.js").then(function (mod) {
    hero = mod.mountHero(canvas, { status: shopStatus, reduced: reduced });
    root.classList.add("has-webgl");
    if (introDone) hero.play();
    if (heroST) hero.setScroll(heroST.progress);
  }).catch(function () { root.classList.add("no-webgl"); });
} else {
  root.classList.add("no-webgl");
}
if (finePointer && !reduced) {
  const glow = document.querySelector(".glowcursor");
  let gx = window.innerWidth / 2;
  let gy = window.innerHeight / 2;
  let tx = gx;
  let ty = gy;
  let raf = 0;
  const loop = function () {
    gx += (tx - gx) * 0.12;
    gy += (ty - gy) * 0.12;
    glow.style.transform = "translate3d(" + gx.toFixed(1) + "px," + gy.toFixed(1) + "px,0)";
    raf = Math.abs(tx - gx) + Math.abs(ty - gy) > 0.5 ? requestAnimationFrame(loop) : 0;
  };
  window.addEventListener("pointermove", function (e) {
    tx = e.clientX;
    ty = e.clientY;
    if (!raf) raf = requestAnimationFrame(loop);
    if (hero) hero.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
  }, { passive: true });
}

// ---------- hero scroll choreography ----------
let heroST = null;
if (motion) {
  const pin = !isNarrow();
  gsap.set(".hero-word", { xPercent: -50, x: 0 });
  const tl = gsap.timeline({ defaults: { ease: "none" } });
  tl.fromTo(".hero-copy", { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -70, duration: 0.3, immediateRender: false }, 0)
    .fromTo(".hero-aux", { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: 40, duration: 0.2, immediateRender: false }, 0)
    .to(".hero-word", { yPercent: -18, autoAlpha: 0.35, duration: 1 }, 0)
    .to(".hero-light", { opacity: 0.55, duration: 1 }, 0);
  if (pin) {
    tl.fromTo(".hero-caption", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.18 }, 0.44)
      .to(".hero-caption", { opacity: 0, y: -30, duration: 0.14 }, 0.88);
  }
  heroST = ScrollTrigger.create({
    trigger: ".hero",
    start: "top top",
    end: pin ? "+=115%" : "bottom top",
    pin: pin,
    scrub: pin ? 0.6 : 0.4,
    animation: tl,
    onUpdate: function (self) { if (hero) hero.setScroll(pin ? self.progress : self.progress * 0.85); },
  });
}

// ---------- wheel ----------
const stage = document.getElementById("wheel-stage");
const wheel = stage ? createWheel(stage, { ScrollTrigger: motion ? ScrollTrigger : null, lenis: lenis, reduced: reduced }) : null;
document.querySelectorAll("[data-goto]").forEach(function (a) {
  a.addEventListener("click", function (e) {
    if (!wheel) return;
    e.preventDefault();
    wheel.reveal(Number(a.getAttribute("data-goto")) || 0);
  });
});

// ---------- services: floating preview ----------
const svcFloat = document.querySelector(".svc-float");
if (svcFloat && finePointer && !reduced) {
  const inner = svcFloat.querySelector(".svc-float-in");
  const rows = document.querySelectorAll(".svc-row");
  const imgs = [];
  rows.forEach(function (row, i) {
    const pic = row.querySelector(".svc-img").cloneNode(true);
    pic.removeAttribute("class");
    const img = pic.querySelector("img");
    img.removeAttribute("loading");
    img.alt = "";
    inner.appendChild(pic);
    imgs.push(img);
    const a = row.querySelector("a");
    a.addEventListener("pointerenter", function () {
      imgs.forEach(function (im, j) { im.classList.toggle("on", j === i); });
      svcFloat.classList.add("is-on");
    });
    a.addEventListener("pointerleave", function () { svcFloat.classList.remove("is-on"); });
  });
  let fx = 0;
  let fy = 0;
  let tx = 0;
  let ty = 0;
  let raf = 0;
  const w = function () { return svcFloat.offsetWidth; };
  const h = function () { return svcFloat.offsetHeight; };
  const loop = function () {
    fx += (tx - fx) * 0.14;
    fy += (ty - fy) * 0.14;
    const rot = clampN((tx - fx) * 0.04, -6, 6);
    svcFloat.style.transform = "translate3d(" + (fx - w() / 2).toFixed(1) + "px," + (fy - h() / 2).toFixed(1) + "px,0) rotate(" + rot.toFixed(2) + "deg)";
    raf = Math.abs(tx - fx) + Math.abs(ty - fy) > 0.4 ? requestAnimationFrame(loop) : 0;
  };
  document.querySelector(".svc").addEventListener("pointermove", function (e) {
    tx = e.clientX + 40;
    ty = e.clientY;
    if (!fx && !fy) { fx = tx; fy = ty; }
    if (!raf) raf = requestAnimationFrame(loop);
  });
}
function clampN(v, a, b) { return Math.max(a, Math.min(b, v)); }

// ---------- ritual line ----------
const ritual = document.getElementById("ritual");
if (ritual) {
  const line = ritual.querySelector(".ritual-line span");
  const steps = ritual.querySelectorAll(".step");
  const paint = function (p) {
    line.style.setProperty("--p", p.toFixed(3));
    steps.forEach(function (s, i) { s.classList.toggle("is-lit", p >= (i / (steps.length - 1)) * 0.98); });
  };
  if (motion) {
    ScrollTrigger.create({ trigger: ritual, start: "top 78%", end: "bottom 60%", scrub: 0.5, onUpdate: function (self) { paint(self.progress); } });
  } else {
    paint(1);
  }
}

// ---------- copy code ----------
document.querySelectorAll("[data-copy]").forEach(function (b) {
  if (!navigator.clipboard) return;
  b.hidden = false;
  b.addEventListener("click", function () {
    navigator.clipboard.writeText(b.getAttribute("data-copy")).then(function () {
      b.textContent = "Copiat";
      b.classList.add("is-done");
      window.setTimeout(function () { b.textContent = "Copiază"; b.classList.remove("is-done"); }, 1800);
    }).catch(function () {});
  });
});

// ---------- intro ----------
function begin() {
  if (introDone) return;
  introDone = true;
  root.classList.add("is-in");
  if (hero) hero.play();
}
const intro = document.getElementById("intro");
window.setTimeout(begin, 3400);
if (!intro || reduced || !gsap) {
  if (intro) intro.remove();
  begin();
} else {
  if (lenis) lenis.stop();
  const mark = intro.querySelector(".intro-mark img");
  const tl = gsap.timeline({
    onComplete: function () {
      intro.remove();
    },
  });
  tl.to(mark, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, 0.05)
    .fromTo(mark, { y: 14 }, { y: 0, duration: 0.8, ease: "power3.out" }, 0.05)
    .to(".intro-line", { scaleX: 1, duration: 1, ease: "expo.inOut" }, 0.15)
    .to(".intro-sub", { opacity: 1, duration: 0.6 }, 0.45)
    .to(".intro-mark", { opacity: 0, y: -10, duration: 0.45, ease: "power2.in" }, 1.25)
    .to(".intro-top", { yPercent: -100, duration: 1.15, ease: "expo.inOut" }, 1.4)
    .to(".intro-bot", { yPercent: 100, duration: 1.15, ease: "expo.inOut" }, 1.4)
    .add(function () {
      begin();
      if (lenis) lenis.start();
    }, 1.62);
}

window.addEventListener("load", function () { if (ScrollTrigger) ScrollTrigger.refresh(); });

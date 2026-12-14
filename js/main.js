var nav = document.querySelector(".nav");
var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var narrow = window.matchMedia("(max-width: 959px)").matches;
var coarse = window.matchMedia("(pointer: coarse)").matches;
var desktop = !narrow && !coarse;
var phoneCtl = null;

function solidNav() {
  if (!nav) return;
  nav.classList.toggle("is-solid", window.scrollY > 12);
}
solidNav();
window.addEventListener("scroll", solidNav, { passive: true });

document.querySelectorAll(".chip").forEach(function (btn) {
  btn.addEventListener("click", function () {
    var filter = btn.getAttribute("data-filter");
    document.querySelectorAll(".chip").forEach(function (other) {
      var on = other === btn;
      other.classList.toggle("is-on", on);
      other.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll(".pcard").forEach(function (card) {
      card.hidden = !(filter === "all" || card.getAttribute("data-cat") === filter);
    });
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  });
});

var statusEl = document.querySelector("[data-status]");
if (statusEl) statusEl.textContent = shopStatus();

if (reduce) {
  document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
  document.documentElement.classList.add("is-simple", "is-ready");
} else if ("IntersectionObserver" in window) {
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("in");
      var num = entry.target.querySelector("[data-count]");
      if (num) countUp(num);
      io.unobserve(entry.target);
    });
  }, { threshold: 0.16 });
  document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
} else {
  document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
}

if (!reduce && desktop && !coarse) {
  document.documentElement.classList.add("has-cursor");
  armCursor();
  armMagnet();
  armTilt();
}

var motion = !reduce && window.gsap && window.ScrollTrigger;
if (motion) document.documentElement.classList.add("is-motion");
if (!motion || reduce) {
  document.documentElement.classList.add("is-simple");
  bindAnchors(null);
  window.setTimeout(function () { document.documentElement.classList.add("is-ready"); }, 400);
} else {
  bootMotion();
}

function bootMotion() {
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);
  var lenis = null;
  if (desktop && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.88 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;
    document.documentElement.classList.add("is-cine");
  } else {
    document.documentElement.classList.add("is-lite");
  }
  bindAnchors(lenis);

  var world = document.querySelector(".world");
  var scrim = document.querySelector(".scrim");
  var glass = document.querySelector(".glass");
  var sheen = document.querySelector(".glass-sheen");
  var copy = document.querySelector(".cine-copy");
  var cue = document.querySelector(".cue");
  var dof = document.querySelector(".dof");
  var bloom = document.querySelector(".bloom");
  var far = document.querySelector(".layer-far");
  var floatA = document.querySelector(".float-a");
  var floatB = document.querySelector(".float-b");
  var phase = document.querySelector(".phase");

  gsap.set(world, { transformOrigin: "58% 42%", scale: 1 });
  if (bloom) gsap.set(bloom, { xPercent: -50, yPercent: -50 });
  if (floatA) gsap.set(floatA, { rotate: -8 });
  if (floatB) gsap.set(floatB, { rotate: 7 });
  if (sheen) gsap.set(sheen, { rotation: 18 });
  gsap.set(".rail span", { scaleX: 0, transformOrigin: "0% 50%" });

  var end = desktop ? "+=340%" : "+=150%";
  var tl = gsap.timeline({
    scrollTrigger: {
      trigger: ".cine",
      start: "top top",
      end: end,
      pin: true,
      scrub: desktop ? 0.65 : 0.45,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: function (self) {
        if (phoneCtl) phoneCtl.setProgress(self.progress);
        if (!phase) return;
        var label = "Vitrina";
        if (self.progress > 0.78) label = "În ecran";
        else if (self.progress > 0.42) label = "Modulul foto";
        else if (self.progress > 0.16) label = "Se întoarce";
        if (phase.textContent !== label) phase.textContent = label;
        var calls = document.getElementById("callouts");
        if (calls) calls.classList.toggle("is-on", self.progress > 0.46 && self.progress < 0.7);
        if (dof) {
          var macro = 0;
          if (self.progress > 0.44 && self.progress < 0.72) {
            macro = Math.min((self.progress - 0.44) / 0.08, (0.72 - self.progress) / 0.08, 1);
          }
          dof.style.opacity = String(0.15 + macro * 0.7);
        }
      },
    },
  });

  tl.to(copy, { autoAlpha: 0, y: -40, duration: 0.16, ease: "none" }, 0)
    .to(cue, { autoAlpha: 0, duration: 0.1, ease: "none" }, 0)
    .to(scrim, { autoAlpha: 0.15, duration: 0.34, ease: "none" }, 0.06)
    .to(world, { scale: desktop ? 1.55 : 1.22, duration: 0.28, ease: "none" }, 0)
    .to(far, { scale: 1.28, duration: 0.62, ease: "none" }, 0)
    .to(dof, { autoAlpha: 1, duration: 0.4, ease: "none" }, 0.12)
    .to(bloom, { scale: 1.35, autoAlpha: 1, duration: 0.5, ease: "none" }, 0.2)
    .to(sheen, { xPercent: 240, autoAlpha: 0, duration: 0.32, ease: "none" }, 0.02)
    .to(glass, { autoAlpha: 0, duration: 0.2, ease: "none" }, 0.28);
  if (floatA) tl.to(floatA, { xPercent: 55, yPercent: 30, autoAlpha: 0, duration: 0.36, ease: "none" }, 0.08);
  if (floatB) tl.to(floatB, { xPercent: -40, yPercent: -20, autoAlpha: 0, duration: 0.36, ease: "none" }, 0.08);
  tl.fromTo(phase, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.08, ease: "none" }, 0.14)
    .to(phase, { autoAlpha: 0, duration: 0.1, ease: "none" }, 0.82)
    .to(".rail span", { scaleX: 1, duration: 1, ease: "none" }, 0);

  window.__seek = function (progress) {
    var st = tl.scrollTrigger;
    var y = st.start + (st.end - st.start) * progress;
    if (lenis) lenis.scrollTo(y, { immediate: true });
    else window.scrollTo(0, y);
    ScrollTrigger.update();
    if (phoneCtl) phoneCtl.setProgress(progress);
  };

  if (desktop) {
    var track = document.querySelector("#hrail");
    if (track) {
      gsap.to(track, {
        x: function () { return -(track.scrollWidth - window.innerWidth + 64); },
        ease: "none",
        scrollTrigger: {
          trigger: "#produse",
          start: "top 72px",
          end: function () { return "+=" + Math.max(track.scrollWidth - window.innerWidth, 480); },
          pin: true,
          scrub: 0.75,
          invalidateOnRefresh: true,
          anticipatePin: 1,
        },
      });
    }
  }

  import("./phone.js").then(function (mod) {
    var canvas = document.getElementById("phone-canvas");
    if (!canvas) return;
    phoneCtl = mod.mountPhone(canvas);
    document.documentElement.classList.add("has-webgl");
    var st = tl.scrollTrigger;
    if (st) phoneCtl.setProgress(st.progress);
    if (desktop) {
      window.addEventListener("pointermove", function (event) {
        phoneCtl.setPointer((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
      }, { passive: true });
    }
  }).catch(function () {});

  window.setTimeout(function () { document.documentElement.classList.add("is-ready"); }, 700);
}

function armCursor() {
  var ring = document.querySelector(".cursor");
  var dot = document.querySelector(".cursor-dot");
  if (!ring || !dot) return;
  var x = 0;
  var y = 0;
  var cx = 0;
  var cy = 0;
  window.addEventListener("pointermove", function (event) {
    x = event.clientX;
    y = event.clientY;
    dot.style.transform = "translate(" + x + "px," + y + "px)";
    var hot = event.target.closest("a, button");
    ring.classList.toggle("is-hot", !!hot);
  }, { passive: true });
  function loop() {
    cx += (x - cx) * 0.18;
    cy += (y - cy) * 0.18;
    ring.style.transform = "translate(" + cx + "px," + cy + "px)";
    requestAnimationFrame(loop);
  }
  loop();
}

function armMagnet() {
  document.querySelectorAll(".btn, .chip").forEach(function (btn) {
    btn.addEventListener("pointermove", function (event) {
      var r = btn.getBoundingClientRect();
      var dx = event.clientX - (r.left + r.width / 2);
      var dy = event.clientY - (r.top + r.height / 2);
      btn.style.transform = "translate(" + dx * 0.22 + "px," + dy * 0.28 + "px)";
    });
    btn.addEventListener("pointerleave", function () { btn.style.transform = ""; });
  });
}

function armTilt() {
  document.querySelectorAll(".pcard").forEach(function (card) {
    card.addEventListener("pointermove", function (event) {
      var r = card.getBoundingClientRect();
      var px = (event.clientX - r.left) / r.width - 0.5;
      var py = (event.clientY - r.top) / r.height - 0.5;
      card.style.transform = "rotateY(" + px * 10 + "deg) rotateX(" + -py * 8 + "deg)";
    });
    card.addEventListener("pointerleave", function () { card.style.transform = ""; });
  });
}

function countUp(el) {
  if (el.dataset.done) return;
  el.dataset.done = "1";
  var target = Number(el.getAttribute("data-count")) || 0;
  var start = performance.now();
  function tick(now) {
    var t = Math.min(1, (now - start) / 1100);
    var eased = 1 - Math.pow(1 - t, 3);
    var value = (target * eased).toFixed(1).replace(".", ",");
    el.textContent = value;
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function bindAnchors(lenis) {
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      var id = link.getAttribute("href");
      if (!id || id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      event.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: -64 });
      else target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function shopStatus() {
  var fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Bucharest",
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  var parts = {};
  fmt.formatToParts(new Date()).forEach(function (part) { parts[part.type] = part.value; });
  var year = Number(parts.year);
  var month = Number(parts.month);
  var day = Number(parts.day);
  var mins = Number(parts.hour) * 60 + Number(parts.minute);

  if (year === 2026 && month === 12 && (day === 25 || day === 26)) return "Închis de sărbători";
  if (year === 2027 && month === 1 && (day === 1 || day === 2)) return "Închis de sărbători";
  if (year === 2026 && month === 12 && (day === 24 || day === 31)) {
    return mins >= 600 && mins < 960 ? "Deschis până la 16:00" : "Închis · program de sărbători 10:00–16:00";
  }

  var hours = { Mon: [600, 1080], Tue: [600, 1080], Wed: [600, 1080], Thu: [600, 1080], Fri: [600, 1080], Sat: [600, 840] };
  var span = hours[parts.weekday];
  if (span && mins >= span[0] && mins < span[1]) {
    var closeH = String(Math.floor(span[1] / 60)).padStart(2, "0");
    var closeM = String(span[1] % 60).padStart(2, "0");
    return "Deschis până la " + closeH + ":" + closeM;
  }
  if (parts.weekday === "Sat" || parts.weekday === "Sun") return "Închis · deschide luni la 10:00";
  if (mins < 600) return "Închis · deschide azi la 10:00";
  return "Închis · deschide mâine la 10:00";
}

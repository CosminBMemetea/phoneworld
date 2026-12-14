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

var toggle = document.querySelector(".nav-toggle");
var menu = document.getElementById("site-menu");
if (toggle && menu && nav) {
  toggle.addEventListener("click", function () {
    var open = !nav.classList.contains("is-open");
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  menu.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    });
  });
}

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

var motion = !reduce && window.gsap && window.ScrollTrigger;
if (motion) document.documentElement.classList.add("is-motion");
if (!motion || reduce) {
  document.documentElement.classList.add("is-simple");
  bindAnchors(null);
  window.setTimeout(function () { document.documentElement.classList.add("is-ready"); }, 280);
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
  var copy = document.querySelector(".cine-copy-slot");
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

  var end = desktop ? "+=210%" : "+=100%";
  var tl = gsap.timeline({
    scrollTrigger: {
      trigger: ".cine",
      start: "top top",
      end: end,
      pin: true,
      scrub: desktop ? 0.5 : 0.35,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: function (self) {
        if (phoneCtl) phoneCtl.setProgress(self.progress);
        else if (self.progress > 0.04) armPhone(tl);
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
          dof.style.opacity = String(macro * 0.85);
        }
      },
    },
  });

  if (copy) tl.to(copy, { autoAlpha: 0, y: -28, duration: 0.18, ease: "none" }, 0.04);
  if (cue) tl.to(cue, { autoAlpha: 0, duration: 0.1, ease: "none" }, 0);
  if (scrim) tl.to(scrim, { autoAlpha: 0, duration: 0.3, ease: "none" }, 0.08);
  if (world) tl.to(world, { scale: desktop ? 1.28 : 1.12, duration: 0.34, ease: "none" }, 0);
  if (dof) tl.to(dof, { autoAlpha: 1, duration: 0.35, ease: "none" }, 0.16);
  if (bloom) tl.to(bloom, { scale: 1.2, autoAlpha: 0.8, duration: 0.4, ease: "none" }, 0.2);
  if (sheen) tl.to(sheen, { xPercent: 220, autoAlpha: 0, duration: 0.28, ease: "none" }, 0.02);
  if (glass) tl.to(glass, { autoAlpha: 0, duration: 0.2, ease: "none" }, 0.26);
  if (floatA) tl.to(floatA, { xPercent: 40, yPercent: 18, autoAlpha: 0, duration: 0.3, ease: "none" }, 0.08);
  if (floatB) tl.to(floatB, { xPercent: -30, yPercent: -16, autoAlpha: 0, duration: 0.3, ease: "none" }, 0.08);
  if (phase) {
    tl.fromTo(phase, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.08, ease: "none" }, 0.14)
      .to(phase, { autoAlpha: 0, duration: 0.1, ease: "none" }, 0.84);
  }
  tl.to(".rail span", { scaleX: 1, duration: 1, ease: "none" }, 0);

  window.__seek = function (progress) {
    var st = tl.scrollTrigger;
    var y = st.start + (st.end - st.start) * progress;
    if (lenis) lenis.scrollTo(y, { immediate: true });
    else window.scrollTo(0, y);
    ScrollTrigger.update();
    if (phoneCtl) phoneCtl.setProgress(progress);
  };

  schedulePhone(tl);
  window.setTimeout(function () { document.documentElement.classList.add("is-ready"); }, 320);
}

function schedulePhone(tl) {
  var start = function () { armPhone(tl); };
  window.addEventListener("wheel", start, { once: true, passive: true });
  window.addEventListener("touchstart", start, { once: true, passive: true });
  if (window.requestIdleCallback) window.requestIdleCallback(start, { timeout: desktop ? 1400 : 2400 });
  else window.setTimeout(start, desktop ? 900 : 1800);
}

function armPhone(tl) {
  if (phoneCtl || armPhone.started || reduce) return;
  var canvas = document.getElementById("phone-canvas");
  if (!canvas) return;
  var save = navigator.connection && navigator.connection.saveData;
  if (save) return;
  armPhone.started = true;
  import("./phone.js").then(function (mod) {
    try {
      phoneCtl = mod.mountPhone(canvas);
    } catch (err) {
      return;
    }
    document.documentElement.classList.add("has-webgl");
    var st = tl && tl.scrollTrigger;
    if (st) phoneCtl.setProgress(st.progress);
    if (desktop) {
      window.addEventListener("pointermove", function (event) {
        if (!phoneCtl) return;
        phoneCtl.setPointer((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
      }, { passive: true });
    }
  }).catch(function () {});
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
      if (lenis) lenis.scrollTo(target, { offset: -80 });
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

/* Native-scroll conductor for the home journey.
   Adapted from the build-threejs-scroll-worlds reference conductor (ESM, no Three.js dependency).
   Native scroll is the only source of truth: `exact` is reproducible story state, `smooth` is a damped render value. */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const damp = (cur, target, lambda, dt) => cur + (target - cur) * (1 - Math.exp(-lambda * dt));

export function createScrollConductor({ sections, damping = 5.2, reducedMotion = false, onUpdate = () => {}, onChapterChange = () => {} }) {
  sections = Array.from(sections);
  let anchors = [], exact = 0, smooth = 0, active = -1, running = false, frame = 0, last = 0, dirty = true, widthAtMeasure = 0, ro = null;
  let reduce = reducedMotion;

  function measure() {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    widthAtMeasure = innerWidth;
    anchors = sections.map((el, i) => {
      if (i === 0) return 0;
      const top = el.getBoundingClientRect().top + scrollY;
      return clamp(top + el.offsetHeight * 0.5 - innerHeight * 0.5, 0, max);
    });
    for (let i = 1; i < anchors.length; i++) anchors[i] = Math.max(anchors[i], anchors[i - 1] + 1);
    dirty = true;
  }
  function progressAt(y) {
    if (!anchors.length) measure();
    if (y <= anchors[0]) return 0;
    for (let i = 0; i < anchors.length - 1; i++) {
      if (y <= anchors[i + 1]) return i + clamp((y - anchors[i]) / Math.max(1, anchors[i + 1] - anchors[i]), 0, 1);
    }
    return anchors.length - 1;
  }
  const seg = (p) => { const last = sections.length - 1, i = clamp(Math.floor(p), 0, last), n = Math.min(last, i + 1); return { i, n, t: n === i ? 0 : clamp(p - i, 0, 1) }; };
  function state() {
    const e = seg(exact), s = seg(smooth);
    return { exact, smooth, index: Math.round(exact), localExact: e.t, smoothIndex: s.i, smoothNext: s.n, localSmooth: s.t, anchors };
  }
  function read() { exact = progressAt(scrollY); dirty = true; }
  function tick(now) {
    if (!running) return;
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    const prev = smooth;
    smooth = reduce ? Math.round(exact) : damp(smooth, exact, damping, dt);
    if (Math.abs(smooth - exact) < 1e-4 && !reduce) smooth = exact;
    const st = state();
    if (st.index !== active) { active = st.index; onChapterChange(active, st); }
    if (dirty || smooth !== prev) { dirty = false; onUpdate(st, dt); }
    frame = requestAnimationFrame(tick);
  }
  const onResize = () => {
    const coarse = matchMedia("(pointer: coarse)").matches;
    if (coarse && innerWidth === widthAtMeasure) return; /* ignore mobile toolbar show/hide */
    measure(); read();
  };
  const onVis = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; last = 0; } else if (running && !frame) { frame = requestAnimationFrame(tick); } };

  const api = {
    start() {
      if (running) return api;
      running = true; measure(); read(); smooth = reduce ? Math.round(exact) : exact;
      addEventListener("scroll", read, { passive: true });
      addEventListener("resize", onResize, { passive: true });
      addEventListener("pageshow", onResize);
      document.addEventListener("visibilitychange", onVis);
      if ("ResizeObserver" in window) { ro = new ResizeObserver(() => { measure(); read(); }); sections.forEach((s) => ro.observe(s)); }
      last = 0; frame = requestAnimationFrame(tick);
      return api;
    },
    stop() {
      running = false; cancelAnimationFrame(frame); frame = 0;
      removeEventListener("scroll", read); removeEventListener("resize", onResize); removeEventListener("pageshow", onResize);
      document.removeEventListener("visibilitychange", onVis); ro?.disconnect(); ro = null;
    },
    pause() { cancelAnimationFrame(frame); frame = 0; last = 0; },
    resume() { if (running && !frame) { read(); frame = requestAnimationFrame(tick); } },
    goTo(i) { i = clamp(Math.round(i), 0, anchors.length - 1); scrollTo({ top: anchors[i], behavior: reduce ? "auto" : "smooth" }); },
    measure, getState: state, setReducedMotion(v) { reduce = !!v; dirty = true; }
  };
  return api;
}

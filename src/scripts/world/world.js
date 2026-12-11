/* The werkblad: one persistent Three.js world for the home journey.
   Everything is flat graphic material on a gridded table (no lights, no glow): the brand's 2D language, given depth.
   Scroll drives a single fractional chapter value; camera, colours and objects interpolate between ledger endpoints. */
import * as THREE from "three";
import { MarkLayer, shotMesh, contactShadow, label } from "./marks.js";
import { CHAPTERS, GREEN, SETS_X, GATHER, ALTS } from "./ledger.js";

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10); /* smootherstep: camera rests at endpoints */
const sub = (t, a, b) => clamp01((t - a) / (b - a));
const ORANGE = "#FE6F24";

/* ---------- ground: infinite paper/green table with an anti-aliased 1-unit grid that fades out ---------- */
function makeGround() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uBg: { value: new THREE.Color() }, uLine: { value: new THREE.Color() }, uCenter: { value: new THREE.Vector2() }, uFade: { value: 40 } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uBg; uniform vec3 uLine; uniform vec2 uCenter; uniform float uFade; varying vec3 vW;
      void main(){
        vec2 p = vW.xz;
        vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p);
        float l = 1.0 - min(min(g.x, g.y) / 1.15, 1.0);
        float d = length(p - uCenter);
        float m = 1.0 - smoothstep(uFade * 0.3, uFade, d);
        gl_FragColor = vec4(mix(uBg, uLine, l * m), 1.0);
        #include <colorspace_fragment>
      }`
  });
  const g = new THREE.PlaneGeometry(1200, 1200); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.renderOrder = 0;
  return m;
}

/* ---------- sheet: a thick rounded panel (top colour + darker edge) ---------- */
function roundedShape(w, d, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r);
  s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function panel(w, d, { r = 0.35, depth = 0.12, top = "#ffffff", side = "#cccccc", transparent = false } = {}) {
  const g = new THREE.ExtrudeGeometry(roundedShape(w, d, r), { depth, bevelEnabled: false, curveSegments: 6 });
  g.rotateX(-Math.PI / 2);
  const mats = [new THREE.MeshBasicMaterial({ color: top, transparent }), new THREE.MeshBasicMaterial({ color: side, transparent })];
  const m = new THREE.Mesh(g, mats); m.renderOrder = 1; m.userData.depth = depth;
  return m;
}

/* ---------- wireframe layouts drawn on a 16x10 sheet (local coords: x -8..8, z -5..5) ---------- */
function layoutLayers(variant, col) {
  const raster = new MarkLayer(), layout = new MarkLayer(), type = new MarkLayer(), image = new MarkLayer();
  const W = { color: col.wire, alpha: 0.9 }, F = { color: col.fill, alpha: 1 };
  /* raster: faint grid inside the frame */
  for (let i = 0; i <= 14; i++) raster.line(-7 + i, -3.4, 7.8, { vertical: true, width: 0.025, color: col.wire, alpha: 0.13, order: 0.0 + i * 0.006 });
  /* browser frame, bar, dots */
  layout.add(-7.4, -4.4, 14.8, 8.8, { ...W, rad: 0.38, stroke: 0.065, order: 0.12 });
  layout.line(-7.4, -3.55, 14.8, { width: 0.055, ...W, order: 0.2 });
  [-6.85, -6.35, -5.85].forEach((x, i) => layout.add(x, -4.13, 0.3, 0.3, { ...W, rad: 0.15, order: 0.22 + i * 0.01 }));
  if (variant === "a") {
    type.add(-6.6, -2.7, 6.0, 0.62, { ...F, rad: 0.16, order: 0.32 });
    type.add(-6.6, -1.8, 4.4, 0.62, { ...F, rad: 0.16, order: 0.38 });
    type.add(-6.6, -0.7, 6.6, 0.17, { ...F, rad: 0.08, order: 0.44 });
    type.add(-6.6, -0.3, 5.0, 0.17, { ...F, rad: 0.08, order: 0.48 });
    type.add(-6.6, 0.55, 3.1, 0.85, { color: ORANGE, rad: 0.425, order: 0.54 });
    layout.add(0.8, -2.9, 5.9, 4.1, { ...W, rad: 0.18, stroke: 0.055, order: 0.6 });
    image.add(0.95, -2.75, 5.6, 3.8, { ...F, rad: 0.12, order: 0.66 });
    image.add(2.0, -2.2, 0.85, 0.85, { color: ORANGE, rad: 0.425, order: 0.7 });
    [-6.6, -1.85, 2.9].forEach((x, i) => image.add(x, 1.95, 4.45, 1.75, { ...F, rad: 0.14, order: 0.76 + i * 0.05 }));
  } else if (variant === "b") {
    image.add(-6.6, -2.9, 13.2, 3.6, { ...F, rad: 0.14, order: 0.3 });
    type.add(-4.2, 1.2, 8.4, 0.62, { ...F, rad: 0.16, order: 0.5 });
    type.add(-3.0, 2.1, 6.0, 0.17, { ...F, rad: 0.08, order: 0.56 });
    type.add(-1.55, 2.9, 3.1, 0.85, { color: ORANGE, rad: 0.425, order: 0.62 });
  } else {
    image.add(-6.6, -2.9, 6.2, 6.6, { ...F, rad: 0.14, order: 0.3 });
    type.add(0.6, -2.4, 6.0, 0.62, { ...F, rad: 0.16, order: 0.45 });
    type.add(0.6, -1.5, 4.8, 0.62, { ...F, rad: 0.16, order: 0.5 });
    [0, 1, 2, 3].forEach((k) => type.add(0.6, -0.3 + k * 0.45, 5.8 - k * 0.6, 0.17, { ...F, rad: 0.08, order: 0.55 + k * 0.03 }));
    type.add(0.6, 2.2, 3.1, 0.85, { color: ORANGE, rad: 0.425, order: 0.72 });
  }
  return { raster, layout, type, image };
}

/* ---------- the world ---------- */
export function createWorld(canvas, { palettes, cases, textures, mobile, onSelect }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; /* brand colours must stay exact */
  const DPR = mobile ? 1.25 : 1.75;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, DPR));

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xffffff, 40, 120);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 600);
  const root = new THREE.Group(); scene.add(root);

  const ground = makeGround(); root.add(ground);
  const col = { wire: GREEN.wire, fill: GREEN.fill };

  /* chapter 00: measurement marks around the empty sheet position */
  const measure = new THREE.Group(); measure.position.y = 0.01; root.add(measure);
  const ink = palettes[0].ink;
  const mL = new MarkLayer();
  mL.add(-8, -5, 16, 10, { color: ink, alpha: 0.75, rad: 0.38, stroke: 0.05, order: 0.0 });
  mL.line(-8, -6.2, 16, { width: 0.04, color: ink, alpha: 0.6, order: 0.25 });
  mL.line(-8, -6.55, 0.7, { vertical: true, width: 0.04, color: ink, alpha: 0.6, order: 0.25 });
  mL.line(8, -6.55, 0.7, { vertical: true, width: 0.04, color: ink, alpha: 0.6, order: 0.3 });
  mL.line(-9.2, -5, 10, { vertical: true, width: 0.04, color: ink, alpha: 0.6, order: 0.4 });
  mL.line(-9.55, -5, 0.7, { width: 0.04, color: ink, alpha: 0.6, order: 0.4 });
  mL.line(-9.55, 5, 0.7, { width: 0.04, color: ink, alpha: 0.6, order: 0.45 });
  /* orange corner ticks, top-left and bottom-right (the brand's ticks, outside the frame) */
  mL.add(-8.45, -5.45, 1.1, 0.09, { color: ORANGE, rad: 0.045, order: 0.55 });
  mL.add(-8.45, -5.45, 0.09, 1.1, { color: ORANGE, rad: 0.045, order: 0.55 });
  mL.add(7.35, 5.36, 1.1, 0.09, { color: ORANGE, rad: 0.045, order: 0.6 });
  mL.add(8.36, 4.35, 0.09, 1.1, { color: ORANGE, rad: 0.045, order: 0.6 });
  const measureMarks = mL.build({ span: 0.4 }); measure.add(measureMarks);
  const lab1 = label("1440 PX", { color: ink, height: 0.48, align: "center" }); lab1.position.set(0, 0, -6.75); measure.add(lab1);
  const lab2 = label("900 PX", { color: ink, height: 0.48, align: "center" }); lab2.rotation.y = Math.PI / 2; lab2.position.set(-9.85, 0, 0); measure.add(lab2);
  const measureLabels = [lab1, lab2];

  /* S1: the sheet everything is built on (also becomes case 1) */
  const s1 = new THREE.Group(); root.add(s1);
  const s1Panel = panel(16, 10, { top: GREEN.panel, side: "#041C12" }); s1.add(s1Panel);
  const s1Shadow = contactShadow(16, 10); root.add(s1Shadow);
  const L = layoutLayers("a", col);
  const layers = ["raster", "layout", "type", "image"].map((k) => { const m = L[k].build({ span: 0.1 }); const g = new THREE.Group(); g.add(m); s1.add(g); return { g, m, k }; });
  const layerNames = ["RASTER", "OPBOUW", "TYPOGRAFIE", "BEELD"];
  const layerLabels = layerNames.map((n, i) => { const l = label(n, { color: GREEN.wire, height: 0.5, align: "right", upright: true }); l.position.set(-8.4, 0.3, -4.6); layers[i].g.add(l); return l; });
  /* selection ring for chapter 02 */
  const selL = new MarkLayer(); selL.add(-8.7, -5.7, 17.4, 11.4, { color: ORANGE, rad: 0.7, stroke: 0.08, order: 0 });
  const sel = selL.build({ span: 0.6 }); sel.position.y = 0.02; s1.add(sel);
  const selLab = label("RICHTING A", { color: ORANGE, height: 0.46 }); selLab.position.set(-8.7, 0.02, 6.5); s1.add(selLab);

  /* S2, S3: alternative directions that sink back into the table */
  const alts = [["b", ALTS[0], "RICHTING B"], ["c", ALTS[1], "RICHTING C"]].map(([v, [x, z], name]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    g.add(panel(16, 10, { top: GREEN.panel, side: "#041C12" }));
    const ll = layoutLayers(v, col), meshes = [];
    ["raster", "layout", "type", "image"].forEach((k) => { const m = ll[k].build({ span: 0.1 }); m.position.y = 0.125; g.add(m); meshes.push(m); });
    const lb = label(name, { color: GREEN.wire, height: 0.46 }); lb.position.set(-8, 0.13, 6.2); g.add(lb);
    const sh = contactShadow(16, 10); sh.position.set(x, 0.012, z); root.add(sh);
    return { g, meshes, lb, sh };
  });

  /* case sets: desktop browser sheet + phone, in the client's colours */
  const sets = cases.map((c, i) => {
    const g = new THREE.Group(); g.position.x = SETS_X[i]; root.add(g);
    const body = i === 0 ? null : panel(16, 10, { top: "#F5F8F5", side: "#C9D3CC" });
    if (body) g.add(body);
    const bar = new MarkLayer();
    bar.add(-8, -5, 16, 0.85, { color: "#F5F8F5", rad: 0.35, order: 0 });
    bar.add(-8, -4.5, 16, 0.35, { color: "#F5F8F5", rad: 0, order: 0 });
    [-7.35, -6.85, -6.35].forEach((x) => bar.add(x, -4.72, 0.28, 0.28, { color: "#B4C2B9", rad: 0.14, order: 0 }));
    const barM = bar.build({ span: 0.01 }); barM.position.y = 0.125; g.add(barM);
    const url = label(c.host, { color: "#56675F", height: 0.36 }); url.position.set(-5.8, 0.13, -4.58); g.add(url);
    const shot = shotMesh(16, 9.15, 0.3); shot.position.set(0, 0.126, 0.425); g.add(shot);
    shot.userData.caseIndex = i;
    /* phone */
    const ph = new THREE.Group(); ph.position.set(7.3, 0, 3.4); g.add(ph);
    const phBody = panel(4.5, 9.4, { r: 0.75, depth: 0.22, top: "#10231C", side: "#0A1712", transparent: true }); ph.add(phBody);
    const phShot = shotMesh(3.95, 8.85, 0.5); phShot.position.y = 0.225; ph.add(phShot);
    phShot.userData.caseIndex = i;
    const phShadow = contactShadow(4.5, 9.4); phShadow.material.opacity = 0; g.add(phShadow); phShadow.position.copy(ph.position); phShadow.position.y = 0.13;
    const shadow = contactShadow(16, 10); shadow.position.x = SETS_X[i]; root.add(shadow);
    return { g, body, barM, url, shot, ph, phBody, phShot, phShadow, shadow, hover: 0, hoverTarget: 0, c };
  });

  /* textures: load lazily, each set when it is about to be seen */
  const loader = new THREE.TextureLoader(); loader.setCrossOrigin("anonymous");
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const loaded = new Set();
  function loadSet(i) {
    if (loaded.has(i) || !textures[i]) return; loaded.add(i);
    const t = textures[i];
    const apply = (url, mesh) => url && loader.load(url, (tex) => { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso; mesh.setTexture(tex); dirty = true; });
    apply(t.desktop, sets[i].shot); apply(t.mobile, sets[i].phShot);
  }

  /* ---------- palette & interpolation ---------- */
  const C = (h) => new THREE.Color(h);
  const pal = palettes.map((p) => ({ bg: C(p.bg), grid: C(p.grid) }));
  const tmpA = new THREE.Color(), tmpB = new THREE.Color();
  const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const camEnds = CHAPTERS.map((c) => ({ d: { pos: v3(c.cam.pos), tgt: v3(c.cam.tgt), fov: c.cam.fov }, m: { pos: v3(c.mob.pos), tgt: v3(c.mob.tgt), fov: c.mob.fov } }));
  const curPos = new THREE.Vector3(), curTgt = new THREE.Vector3();
  let portrait = false, dirty = true, progress = 0, aspect = 1;
  const pointer = new THREE.Vector2(), ray = new THREE.Raycaster();
  let hovering = -1, pointerIn = false, parallax = new THREE.Vector2(), parallaxTarget = new THREE.Vector2();

  function worldAt(p) {
    const i = Math.min(CHAPTERS.length - 1, Math.floor(p)), n = Math.min(CHAPTERS.length - 1, i + 1), t = ease(p - i);
    const a = CHAPTERS[i].world, b = CHAPTERS[n].world, o = {};
    for (const k in a) o[k] = lerp(a[k], b[k], t);
    return { o, i, n, t };
  }

  function apply(p) {
    const { o, i, n, t } = worldAt(p);
    /* colours */
    tmpA.copy(pal[i].bg).lerp(pal[n].bg, t); tmpB.copy(pal[i].grid).lerp(pal[n].grid, t);
    ground.material.uniforms.uBg.value.copy(tmpA); ground.material.uniforms.uLine.value.copy(tmpB);
    scene.background = tmpA.clone(); scene.fog.color.copy(tmpA);

    /* camera */
    const A = portrait ? camEnds[i].m : camEnds[i].d, B = portrait ? camEnds[n].m : camEnds[n].d;
    curPos.lerpVectors(A.pos, B.pos, t); curTgt.lerpVectors(A.tgt, B.tgt, t);
    /* a gentle lift in the middle of long moves, so travel reads as moving over the table */
    const travel = A.tgt.distanceTo(B.tgt);
    if (travel > 20) curPos.y += Math.sin(Math.PI * t) * travel * 0.35;
    camera.fov = lerp(A.fov, B.fov, t);
    const dist = curPos.distanceTo(curTgt);
    camera.position.copy(curPos).add(new THREE.Vector3(parallax.x * dist * 0.012, parallax.y * dist * 0.008, 0));
    camera.lookAt(curTgt);
    camera.updateProjectionMatrix();
    ground.material.uniforms.uCenter.value.set(curTgt.x, curTgt.z);
    ground.material.uniforms.uFade.value = dist * 1.25;
    scene.fog.near = dist * 1.1; scene.fog.far = dist * 2.6;

    /* chapter 00 measurements */
    measureMarks.setDraw(introDraw * o.measure);
    measureLabels.forEach((l) => { l.material.opacity = sub(introDraw, 0.55, 1) * o.measure; l.visible = l.material.opacity > 0.01; });
    measureMarks.setOpacity(o.measure);

    /* S1 rises out of the table, wireframe draws itself */
    s1.position.y = lerp(-0.4, 0, o.s1Rise); s1.visible = o.s1Rise > 0.01;
    { const gl = ease(clamp01(o.live)); s1.position.x = lerp(0, GATHER[0][0], gl); s1.position.z = lerp(0, GATHER[0][1], gl); s1Shadow.position.x = s1.position.x; s1Shadow.position.z = s1.position.z; }
    const lift = o.lift;
    layers.forEach((L, k) => {
      L.m.setDraw(o.s1Wire);
      L.g.position.y = 0.125 + lift * k * 1.55 + lift * 0.4;
      L.m.setOpacity(1 - o.buddy);
      layerLabels[k].material.opacity = lift; layerLabels[k].visible = lift > 0.02;
      layerLabels[k].quaternion.copy(camera.quaternion);
    });
    sel.setDraw(o.select); sel.setOpacity(o.select);
    selLab.material.opacity = o.select; selLab.visible = o.select > 0.02;

    /* alternatives rise in chapter 02 and sink again */
    alts.forEach((a, k) => {
      const r = clamp01(o.alts * 1.15 - k * 0.15);
      a.g.position.y = lerp(-0.5, 0, r); a.g.visible = r > 0.01;
      a.meshes.forEach((m) => m.setDraw(r)); a.lb.material.opacity = r;
      a.sh.material.opacity = 0.32 * r; a.sh.visible = r > 0.01;
    });

    /* case sets */
    const vis = [o.buddy, o.kinnie, o.reben];
    sets.forEach((s, k) => {
      const v = vis[k];
      if (v > 0.001 || p > k + 3) loadSet(k);
      const gl = ease(clamp01(o.live));
      s.g.position.x = lerp(SETS_X[k], GATHER[k][0], gl); s.g.position.z = lerp(0, GATHER[k][1], gl);
      s.shadow.position.x = s.g.position.x; s.shadow.position.z = s.g.position.z;
      if (k > 0) { s.g.position.y = lerp(-0.6, 0, v) + s.hover * 0.35; }
      else { s.g.position.y = s.hover * 0.35; }
      s.g.visible = v > 0.01;
      s.barM.setOpacity(v); s.url.material.opacity = v;
      s.shot.material.uniforms.uOpacity.value = v;
      const pv = sub(v, 0.35, 1);
      s.ph.position.y = lerp(4, 0.75, ease(pv)) + s.hover * 0.25;
      s.phBody.material.forEach((m) => (m.opacity = pv)); s.phShot.material.uniforms.uOpacity.value = pv; s.ph.visible = pv > 0.01;
      s.phShadow.material.opacity = 0.45 * pv; s.phShadow.visible = pv > 0.01;
      s.shadow.material.opacity = 0.3 * v + s.hover * 0.1; s.shadow.visible = v > 0.01;
      s.shadow.scale.set(16 * (1.25 + s.hover * 0.06), 1, 10 * (1.35 + s.hover * 0.06));
    });
    /* S1 panel turns into the light browser body of case 1 */
    tmpA.set(GREEN.panel).lerp(C("#F5F8F5"), o.buddy); s1Panel.material[0].color.copy(tmpA);
    tmpA.set("#041C12").lerp(C("#C9D3CC"), o.buddy); s1Panel.material[1].color.copy(tmpA);
    s1Shadow.material.opacity = 0.32 * o.s1Rise + lift * 0.1; s1Shadow.visible = o.s1Rise > 0.01;
    s1Shadow.position.y = 0.012;

    /* the last case is a long page: scroll it slowly while it is on screen */
    const scrollT = clamp01((p - 5.5) / 1.6);
    sets.forEach((s, k) => { s.shot.material.uniforms.uScroll.value = k === 2 ? ease(scrollT) : 0; });
    progress = p; dirty = true;
  }

  /* chapter-00 lines draw themselves once on load (not scroll-bound; reduced motion: instant) */
  let introDraw = 0;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    aspect = w / h; camera.aspect = aspect; portrait = aspect < 0.9;
    apply(progress);
  }

  /* hover / click on case screenshots: lift the set, link to the project */
  const hitTargets = () => sets.filter((s, k) => s.g.visible && (s.shot.material.uniforms.uOpacity.value > 0.6)).flatMap((s) => [s.shot, s.phShot]);
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(hitTargets(), false)[0];
    return hit ? hit.object.userData.caseIndex : -1;
  }
  function onMove(e) {
    if (e.pointerType === "touch") return;
    parallaxTarget.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    const h = pick(e);
    if (h !== hovering) { hovering = h; sets.forEach((s, k) => (s.hoverTarget = k === h ? 1 : 0)); canvas.style.cursor = h >= 0 ? "pointer" : ""; }
  }
  function onClick(e) { const h = pick(e); if (h >= 0) onSelect?.(h); }
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", () => { hovering = -1; sets.forEach((s) => (s.hoverTarget = 0)); canvas.style.cursor = ""; parallaxTarget.set(0, 0); });
  canvas.addEventListener("click", onClick);

  let raf = 0, last = 0, running = false, reduce = false;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60; last = now;
    let animating = false;
    if (introDraw < 1) { introDraw = reduce ? 1 : Math.min(1, introDraw + dt / 1.6); animating = true; }
    sets.forEach((s) => { const d = s.hoverTarget - s.hover; if (Math.abs(d) > 0.001) { s.hover += d * (1 - Math.exp(-10 * dt)); animating = true; } });
    if (!reduce) { const dx = parallaxTarget.x - parallax.x, dy = parallaxTarget.y - parallax.y; if (Math.abs(dx) + Math.abs(dy) > 0.0005) { parallax.x += dx * (1 - Math.exp(-3 * dt)); parallax.y += dy * (1 - Math.exp(-3 * dt)); animating = true; } }
    if (animating) apply(progress);
    if (dirty) { renderer.render(scene, camera); dirty = false; }
  }

  return {
    setProgress(p) { apply(p); },
    resize,
    start() { if (!running) { running = true; last = 0; raf = requestAnimationFrame(loop); } },
    stop() { running = false; cancelAnimationFrame(raf); },
    setReduced(v) { reduce = v; if (v) { introDraw = 1; parallaxTarget.set(0, 0); parallax.set(0, 0); } },
    renderNow() { renderer.render(scene, camera); dirty = false; },
    info: () => renderer.info,
    dispose() {
      cancelAnimationFrame(raf);
      scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => { m.map?.dispose(); m.uniforms?.uMap?.value?.dispose?.(); m.dispose(); }); });
      renderer.dispose();
    }
  };
}

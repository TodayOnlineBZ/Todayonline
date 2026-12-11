/* Home journey bootstrap: progressive enhancement over a complete DOM story.
   1. The page is fully readable without this script.
   2. With WebGL, the werkblad world loads after first paint and follows native scroll. */
import { createScrollConductor } from "./world/conductor.js";

const root = document.querySelector("[data-journey]");
if (root) init(root);

function webglOK() {
  try { const c = document.createElement("canvas"); return !!(window.WebGL2RenderingContext && c.getContext("webgl2")); } catch { return false; }
}

async function init(root) {
  const sections = [...root.querySelectorAll(".j-ch")];
  const segs = [...root.querySelectorAll(".j-prog button")];
  const count = root.querySelector("[data-count]"), name = root.querySelector("[data-name]");
  const data = JSON.parse(document.getElementById("j-data").textContent);
  const mq = matchMedia("(prefers-reduced-motion: reduce)");
  let world = null;

  const conductor = createScrollConductor({
    sections, damping: 4.2, reducedMotion: mq.matches,
    onUpdate(st) {
      world?.setProgress(st.smooth);
      root.classList.toggle("j-done", root.getBoundingClientRect().bottom < innerHeight * 1.02);
    },
    onChapterChange(i) {
      segs.forEach((b, k) => { b.classList.toggle("on", k <= i); b.toggleAttribute("aria-current", k === i); });
      count.textContent = String(i).padStart(2, "0");
      name.textContent = segs[i]?.getAttribute("aria-label").replace(/^Naar /, "") || "";
      root.dataset.tone = sections[i]?.dataset.tone || "light";
      dispatchEvent(new Event("journey:tone"));
      sections.forEach((s, k) => s.classList.toggle("is-on", k === i));
    }
  });
  segs.forEach((b, i) => b.addEventListener("click", () => conductor.goTo(i)));
  mq.addEventListener?.("change", (e) => { conductor.setReducedMotion(e.matches); world?.setReduced(e.matches); });
  /* wait for webfonts so anchors are measured on the final layout */
  await document.fonts?.ready;
  conductor.start();

  /* only spend frames while the journey is on screen */
  let inView = true;
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting; root.classList.toggle("in-view", inView);
    if (!world) return;
    if (inView) { conductor.resume(); world.start(); } else { world.stop(); conductor.pause(); }
  }, { rootMargin: "0px 0px -1px 0px" }).observe(root);

  if (!webglOK()) { root.classList.add("no-gl"); return; }
  const canvas = root.querySelector(".j-canvas");
  const mobile = matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  try {
    await document.fonts?.load('500 40px "Geist Mono Variable"');
    const { createWorld } = await import("./world/world.js");
    world = createWorld(canvas, {
      palettes: data.palettes, cases: data.cases, textures: data.textures, mobile,
      onSelect: (i) => { location.href = `/werk/${data.cases[i].id}/`; }
    });
    world.setReduced(mq.matches);
    const onResize = () => world.resize();
    new ResizeObserver(onResize).observe(canvas);
    onResize();
    world.setProgress(conductor.getState().smooth);
    world.renderNow();
    root.classList.add("gl-ready");
    if (inView) world.start();
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); world.stop(); root.classList.remove("gl-ready"); root.classList.add("no-gl"); });
    window.__journey = { world, conductor }; /* QA hook */
  } catch (err) {
    console.warn("[journey] WebGL world unavailable:", err);
    root.classList.add("no-gl");
  }
}

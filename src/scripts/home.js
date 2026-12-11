/* Home: scroll reveals and the contact form. The journey has its own script (journey.js). */
import { reduce, all } from "./site.js";
import "./form.js";

if (!reduce && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove("rv-pre"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  all("[data-rv]").forEach((el) => { if (el.getBoundingClientRect().top > innerHeight * 0.95) { el.classList.add("rv-pre"); io.observe(el); } });
}

/* Werkwijze: the sticky green panel follows the step closest to the middle of the screen. */
{
  const ww = document.querySelector(".ww");
  if (ww) {
    ww.classList.add("js");
    const slides = all(".ww-slide", ww), steps = all(".step", ww);
    const set = (i) => { slides.forEach((s, k) => s.classList.toggle("on", k === i)); steps.forEach((s, k) => s.classList.toggle("on", k === i)); };
    set(0);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) set(+e.target.dataset.i); }), { rootMargin: "-48% 0px -48% 0px" });
    steps.forEach((s) => io.observe(s));
  }
}

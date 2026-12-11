/* Home: scroll reveals and the contact form. The journey has its own script (journey.js). */
import { reduce, all } from "./site.js";
import "./form.js";

if (!reduce && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove("rv-pre"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  all("[data-rv]").forEach((el) => { if (el.getBoundingClientRect().top > innerHeight * 0.95) { el.classList.add("rv-pre"); io.observe(el); } });
}

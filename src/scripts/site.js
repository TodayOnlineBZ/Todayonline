/* Shared on every page: header state, mobile menu, scroll progress bar, copy buttons. */
export var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export var $ = function (id) { return document.getElementById(id); };
export function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

var hdr = document.querySelector(".hdr"), prog = $("prog");
function onScroll() {
  if (hdr) { hdr.classList.toggle("scrolled", window.scrollY > 8); toneUnderHeader(); }
  if (prog) { var max = document.documentElement.scrollHeight - innerHeight; prog.style.transform = "scaleX(" + (max > 0 ? Math.min(1, scrollY / max) : 0) + ")"; }
}
/* The glass header flips to light text when a dark surface scrolls beneath it. */
var DARK = '.on-brand,.ftr,.j-ch[data-tone="dark"]';
function toneUnderHeader() {
  var r = hdr.querySelector(".hdr-in").getBoundingClientRect(), y = r.top + r.height / 2, el = null;
  var stack = document.elementsFromPoint(innerWidth / 2, y);
  for (var i = 0; i < stack.length; i++) if (!hdr.contains(stack[i])) { el = stack[i]; break; }
  var j = el && el.closest(".journey"), dark;
  if (j) dark = j.dataset.tone === "dark" && !j.classList.contains("no-gl") ? true : !!el.closest(DARK);
  else dark = !!(el && el.closest(DARK));
  document.documentElement.dataset.hdr = dark ? "dark" : "light";
}
onScroll();
addEventListener("scroll", onScroll, { passive: true });
addEventListener("journey:tone", toneUnderHeader);

var nav = $("nav"), burger = $("burger");
function closeMenu() { nav.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); burger.setAttribute("aria-label", "Menu openen"); document.body.classList.remove("menu-open"); }
burger && burger.addEventListener("click", function () {
  var open = !nav.classList.contains("open");
  nav.classList.toggle("open", open); document.body.classList.toggle("menu-open", open);
  burger.setAttribute("aria-expanded", String(open)); burger.setAttribute("aria-label", open ? "Menu sluiten" : "Menu openen");
});
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) closeMenu(); });
nav && nav.addEventListener("click", function (e) { if (e.target.closest("a")) closeMenu(); });

document.addEventListener("click", function (e) { var c = e.target.closest("[data-copy]"); if (c) copyText(c.getAttribute("data-copy"), c); });
export function copyText(txt, btn) {
  var done = function (ok) { var o = btn.getAttribute("data-label") || btn.textContent; btn.setAttribute("data-label", o); btn.textContent = ok ? "Gekopieerd" : "Selecteer en kopieer"; setTimeout(function () { btn.textContent = o; }, 1800); };
  try { navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(false); }); } catch (err) { done(false); }
}

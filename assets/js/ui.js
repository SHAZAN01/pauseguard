// Small shared UI helpers (no framework, no build step).

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/** Tiny, safe markdown: **bold**, "- " bullets, paragraphs. Input is escaped first. */
export function md(text) {
  const blocks = String(text || "").split(/\n{2,}/);
  return blocks.map((b) => {
    const lines = b.split("\n");
    const bold = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    if (lines.every((l) => /^\s*-\s+/.test(l))) {
      return "<ul>" + lines.map((l) => `<li>${bold(l.replace(/^\s*-\s+/, ""))}</li>`).join("") + "</ul>";
    }
    return `<p>${lines.map(bold).join("<br>")}</p>`;
  }).join("");
}

/** Highlight [start,end] spans inside text (spans from engine.allSpans). */
export function highlight(text, spans) {
  let out = "";
  let last = 0;
  for (const [s, e] of spans) {
    out += esc(text.slice(last, s)) + `<mark>${esc(text.slice(s, e))}</mark>`;
    last = e;
  }
  return out + esc(text.slice(last));
}

export function toast(msg) {
  let el = document.querySelector(".toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 2200);
}

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Count a number up inside an element. */
export function countUp(el, to, { duration = 1200, prefix = "", suffix = "", decimals = 0 } = {}) {
  if (reducedMotion()) { el.textContent = prefix + to.toFixed(decimals) + suffix; return; }
  const start = performance.now();
  const tick = (t) => {
    const p = Math.min(1, (t - start) / duration);
    const v = to * (1 - Math.pow(1 - p, 3));
    el.textContent = prefix + v.toFixed(decimals) + suffix;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** Add .in to .reveal elements when they scroll into view. */
export function revealOnScroll() {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }, { threshold: 0.15 });
  $$(".reveal").forEach((el) => io.observe(el));
}

export const LEVEL_COLORS = { Low: "#3ddc97", Medium: "#ffc53d", High: "#ff7a45", Critical: "#ff3b5c" };

/** Spotlight hover: cards glow where the cursor is. */
export function spotlight(selector = ".stat, .panel, .lang-card, .plan, .person, .agent, .card, .kpi, .c-panel") {
  document.querySelectorAll(selector).forEach((el) => el.classList.add("spot"));
  document.addEventListener("pointermove", (e) => {
    const el = e.target.closest && e.target.closest(".spot");
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  }, { passive: true });
}

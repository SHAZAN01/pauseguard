// Hand-built SVG charts and figures (no libraries). Everything animates when it scrolls into view.
import { esc } from "./ui.js";

export function animateWhenVisible(el) {
  new IntersectionObserver(([e], obs) => {
    if (e.isIntersecting) { el.classList.add("in"); obs.disconnect(); }
  }, { threshold: 0.3 }).observe(el);
}

/** Vertical bar chart. data: [{label, value, text}] */
export function barChart(el, data, { max = null, unit = "", highlightLast = true } = {}) {
  const W = 640, H = 300, pad = { l: 16, r: 16, t: 34, b: 40 };
  const top = max ?? Math.max(...data.map((d) => d.value)) * 1.12;
  const bw = (W - pad.l - pad.r) / data.length;
  const bars = data.map((d, i) => {
    const h = ((H - pad.t - pad.b) * d.value) / top;
    const x = pad.l + i * bw + bw * 0.18, w = bw * 0.64, y = H - pad.b - h;
    const last = highlightLast && i === data.length - 1;
    return `<g style="--i:${i}">
      <rect class="bar-v" x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${last ? "url(#gLime)" : "url(#gDim)"}"/>
      <text class="val" x="${x + w / 2}" y="${y - 10}" text-anchor="middle" fill="${last ? "#c6f432" : "#eef0ea"}">${esc(d.text ?? d.value + unit)}</text>
      <text class="lab" x="${x + w / 2}" y="${H - 14}" text-anchor="middle">${esc(d.label)}</text></g>`;
  }).join("");
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar chart">
    <defs><linearGradient id="gLime" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2ff7a"/><stop offset="1" stop-color="#8fb81f"/></linearGradient>
    <linearGradient id="gDim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b7cff" stop-opacity=".85"/><stop offset="1" stop-color="#8b7cff" stop-opacity=".15"/></linearGradient></defs>
    <line x1="${pad.l}" y1="${H - pad.b}" x2="${W - pad.r}" y2="${H - pad.b}" stroke="rgba(255,255,255,.12)"/>${bars}</svg>`;
  animateWhenVisible(el);
}

/** Grouped bars: groups [{label, values:[..]}], series [{name,color}] — values are 0..1 */
export function groupedBars(el, groups, series) {
  const W = 720, H = 300, pad = { l: 40, r: 10, t: 24, b: 46 };
  const gw = (W - pad.l - pad.r) / groups.length;
  const bw = (gw * 0.72) / series.length;
  let k = 0;
  const grid = [0, 0.5, 1].map((v) => {
    const y = H - pad.b - (H - pad.t - pad.b) * v;
    return `<line x1="${pad.l}" y1="${y}" x2="${W - pad.r}" y2="${y}" stroke="rgba(255,255,255,${v ? 0.06 : 0.14})"/><text class="lab" x="${pad.l - 8}" y="${y + 4}" text-anchor="end">${v * 100}%</text>`;
  }).join("");
  const bars = groups.map((g, gi) => g.values.map((v, si) => {
    const h = Math.max(2, (H - pad.t - pad.b) * v);
    const x = pad.l + gi * gw + gw * 0.14 + si * bw, y = H - pad.b - h;
    return `<g style="--i:${k++}"><rect class="bar-v" x="${x}" y="${y}" width="${bw - 4}" height="${h}" rx="5" fill="${series[si].color}"/>
      <text class="val sm" x="${x + (bw - 4) / 2}" y="${y - 6}" text-anchor="middle" fill="${series[si].color}">${Math.round(v * 100)}%</text></g>`;
  }).join("") + `<text class="lab" x="${pad.l + gi * gw + gw / 2}" y="${H - 18}" text-anchor="middle">${esc(g.label)}</text>`).join("");
  const legend = series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join("");
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Detection results">${grid}${bars}</svg><div class="chart-legend">${legend}</div>`;
  animateWhenVisible(el);
}

/** Horizontal "waterfall": how a risk score is built. steps [{label, from, to, kind}] */
export function waterfall(el, steps) {
  const rowH = 46, W = 760, labelW = 250, H = steps.length * rowH + 30;
  const sx = (v) => labelW + ((W - labelW - 60) * v) / 100;
  const colors = { signal: "url(#gWf)", context: "#8b7cff", floor: "#ff3b5c", final: "#c6f432" };
  const rows = steps.map((s, i) => {
    const y = 14 + i * rowH, x = sx(s.from), w = Math.max(3, sx(s.to) - sx(s.from));
    const final = s.kind === "final";
    return `<g style="--i:${i}">
      <text class="lab ${final ? "strong" : ""}" x="${labelW - 14}" y="${y + 21}" text-anchor="end">${esc(s.label)}</text>
      ${final ? "" : `<line x1="${sx(s.from)}" y1="${y - 6}" x2="${sx(s.from)}" y2="${y + 32}" stroke="rgba(255,255,255,.08)" stroke-dasharray="2 3"/>`}
      <rect class="bar-h" x="${final ? sx(0) : x}" y="${y + 4}" width="${final ? sx(s.to) - sx(0) : w}" height="${final ? 28 : 24}" rx="6" fill="${colors[s.kind]}"/>
      <text class="val sm" x="${(final ? sx(s.to) : x + w) + 8}" y="${y + 21}" fill="${s.kind === "floor" ? "#ff8da1" : final ? "#c6f432" : "#eef0ea"}">${final ? s.to + " / 100" : "+" + (s.to - s.from)}</text></g>`;
  }).join("");
  const ticks = [0, 25, 50, 80, 100].map((v) => `<line x1="${sx(v)}" y1="4" x2="${sx(v)}" y2="${H - 18}" stroke="rgba(255,255,255,${v === 50 || v === 80 ? 0.12 : 0.04})"/><text class="lab" x="${sx(v)}" y="${H - 2}" text-anchor="middle">${v}${v === 50 ? " High" : v === 80 ? " Critical" : ""}</text>`).join("");
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="How the risk score is built">
    <defs><linearGradient id="gWf" x1="0" x2="1"><stop offset="0" stop-color="#8fb81f"/><stop offset="1" stop-color="#e2ff7a"/></linearGradient></defs>${ticks}${rows}</svg>`;
  animateWhenVisible(el);
}

/** Architecture figure: inputs -> orchestrator -> 9 agents (snake) -> outputs, with IBM Granite. */
export function architecture(el, captionEl) {
  const W = 1200, H = 440;
  const grid = [[430, 115], [600, 115], [770, 115], [770, 235], [600, 235], [430, 235], [430, 355], [600, 355], [770, 355]];
  const agents = [
    ["Intake", "Cleans the message and detects English, Spanish, Chinese or Korean."],
    ["Signal", "15 multilingual red-flag rules + link analysis. IBM Granite reviews the whole message for tactics the rules miss."],
    ["Context", "Weighs the payment: method (wire, Zelle, gift card, crypto), amount, new payee, who made first contact."],
    ["Risk", "Combines everything into a 0–100 score. Safety floors guarantee known scam scripts are always High or Critical."],
    ["Typology", "Matches one of 9 scam playbooks: bank impersonation, government or consulate impostor, family emergency…"],
    ["Coach", "IBM Granite writes a calm explanation in the member's language, using only the facts the agents found."],
    ["Action", "Builds the safety plan, with urgent damage-control steps if a code or money was already shared."],
    ["Trusted Circle", "Drafts a 'please call me before I pay' message to a family member or friend."],
    ["Case", "Creates a redacted case note and the recommended bank action: hold, warn, educate or allow."],
  ];
  const granite = new Set([1, 4, 5]);
  const node = (x, y, w, h, label, cls, i, sub = "") =>
    `<g class="node ${cls}" data-i="${i}" tabindex="0" role="button" aria-label="${esc(label)}">
      <rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="14"/>
      <text x="${x}" y="${y + (sub ? -2 : 5)}" text-anchor="middle" class="t">${esc(label)}</text>
      ${sub ? `<text x="${x}" y="${y + 15}" text-anchor="middle" class="s">${esc(sub)}</text>` : ""}</g>`;
  const snake = `M 270 235 C 340 235, 350 115, 370 115 L 830 115 C 880 115, 880 235, 830 235 L 370 235 C 320 235, 320 355, 370 355 L 830 355 C 900 355, 900 235, 960 235`;
  const rest = snake.replace(/^M 270 235 /, "");
  const full = `M 90 160 C 180 160, 180 235, 270 235 ${rest}`;
  const agentNodes = grid.map(([x, y], i) => node(x, y, 130, 46, `${i + 1}. ${agents[i][0]}`, granite.has(i) ? "agent g" : "agent", i)).join("");
  const gLinks = [...granite].map((i) => {
    const [x, y] = grid[i];
    return `<path class="glink" d="M 600 30 C ${x} 40, ${x + (x === 600 ? 0 : 0)} ${y - 60}, ${x} ${y - 23}"/>`;
  }).join("");
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="PauseGuard architecture">
    <defs><filter id="glow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <path class="wire" d="M 90 310 C 180 310, 180 235, 270 235"/>
    <path class="wire" d="${full}"/>
    <path class="wire" d="M 960 235 C 1010 235, 1010 150, 1060 150"/>
    <path class="wire" d="M 960 235 C 1010 235, 1010 320, 1060 320"/>
    ${gLinks}
    <path id="flowPath" d="${full} C 1010 235, 1010 150, 1060 150" fill="none" stroke="none"/>
    <path id="flowPath2" d="M 90 310 C 180 310, 180 235, 270 235 ${rest} C 1010 235, 1010 320, 1060 320" fill="none" stroke="none"/>
    ${[0, 1.6, 3.2].map((b) => `<circle r="5" class="pulse" filter="url(#glow)"><animateMotion dur="4.8s" begin="${b}s" repeatCount="indefinite" rotate="auto"><mpath href="#flowPath"/></animateMotion></circle>`).join("")}
    ${[0.8, 2.4, 4].map((b) => `<circle r="4" class="pulse p2" filter="url(#glow)"><animateMotion dur="4.8s" begin="${b}s" repeatCount="indefinite"><mpath href="#flowPath2"/></animateMotion></circle>`).join("")}
    ${node(95, 160, 160, 58, "Message", "io", "in1", "text · call · EN/ES/中文")}
    ${node(95, 310, 160, 58, "Payment", "io", "in2", "method · amount")}
    ${node(270, 235, 120, 58, "Orchestrator", "orch", "orch", "plans + audits")}
    ${agentNodes}
    ${node(600, 30, 210, 40, "IBM Granite 4.1 (optional)", "granite", "granite")}
    ${node(1105, 150, 170, 64, "Member", "out", "out1", "verdict · safety plan")}
    ${node(1105, 320, 170, 64, "Bank fraud team", "out", "out2", "case note · hold")}
  </svg>`;
  const extra = {
    in1: "What the scammer said, pasted by the member: a text, email, chat or phone script. Works in English, Español, 中文 and 한국어.",
    in2: "Optional details from the payment screen: method, amount, new payee and who made first contact.",
    orch: "The orchestrator runs the agents in order, decides which ones apply (for example, Trusted Circle only for High risk) and logs an audit trace.",
    granite: "IBM Granite can add red flags and write the explanation, but it can only RAISE risk, never lower it. Without Granite, every agent still runs in rules mode.",
    out1: "The member sees a color-coded verdict, the exact risky words highlighted, a safety plan and a ready-to-send message to someone they trust.",
    out2: "The credit union gets an explainable, redacted case note with a recommended action, and SOC 342 notes for members 65+.",
  };
  const show = (g) => {
    const i = g.dataset.i;
    const text = /^\d+$/.test(i) ? `<b>${esc(agents[i][0])} Agent.</b> ${esc(agents[i][1])}` : `<b>${esc(g.querySelector(".t").textContent)}.</b> ${esc(extra[i])}`;
    captionEl.innerHTML = text;
    el.querySelectorAll(".node").forEach((n) => n.classList.toggle("active", n === g));
  };
  el.querySelectorAll(".node").forEach((g) => {
    g.addEventListener("mouseenter", () => show(g));
    g.addEventListener("focus", () => show(g));
    g.addEventListener("click", () => show(g));
  });
  animateWhenVisible(el);
}

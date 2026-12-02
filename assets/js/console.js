import { loadEngine } from "./engine.js";
import { $, $$, esc, highlight, toast, countUp, spotlight } from "./ui.js";

const DATASETS = [
  ["dev", "data/sample_messages.json"],
  ["holdout1", "data/holdout_messages.json"],
  ["holdout2", "data/holdout2_messages.json"],
  ["multilingual", "data/holdout_ml_messages.json"],
];
const CITIES = ["Los Angeles", "San Francisco", "San Jose", "Oakland", "Fresno", "Sacramento", "San Diego", "Long Beach", "Carson", "Riverside"];
const AGES = ["18–34", "35–49", "50–64", "65+", "50–64", "35–49", "65+"];
const LANG = { en: "EN", es: "ES", zh: "中文", ko: "한국어" };
const STATUS = { Critical: "Held", High: "Warned", Medium: "Educated", Low: "Allowed" };
const STATUS_CLASS = { Held: "held", Called: "called", Cleared: "cleared" };

// Deterministic pseudo-random from a string, so the synthetic members stay the same on every load.
function seeded(str) {
  let h = 2166136261;
  for (const c of str) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; };
}

const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
let cases = [];
let engine;

async function build() {
  engine = await loadEngine("rules/rules.json");
  $("#engineChip").textContent = "Engine ready · rules mode";
  const all = [];
  const quality = [];
  for (const [name, url] of DATASETS) {
    const data = await (await fetch(url)).json();
    const rows = [];
    for (const m of data) {
      const rnd = seeded(m.id);
      const age = AGES[Math.floor(rnd() * AGES.length)];
      const ctx = { ...(m.context || {}), elder: age === "65+" };
      // Bank staff read the console in English; the member's language is shown separately.
      const a = await engine.assess(m.text, ctx, "en");
      a.lang = engine.detectLanguage(m.text);
      rows.push({ m, a });
      all.push({
        id: a.case_note.case_id, m, a, ctx, age,
        member: "M-" + String(Math.floor(rnd() * 90000) + 10000),
        city: CITIES[Math.floor(rnd() * CITIES.length)],
        amount: ctx.amount || 0,
        status: STATUS[a.level],
      });
    }
    const scams = rows.filter((r) => r.m.label === "scam");
    const legit = rows.filter((r) => r.m.label === "legit");
    const hi = (r) => r.a.level === "High" || r.a.level === "Critical";
    quality.push({ name, n: rows.length,
      high: scams.filter(hi).length / scams.length,
      any: scams.filter((r) => r.a.level !== "Low").length / scams.length,
      fa: legit.filter(hi).length / legit.length });
  }
  const order = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  cases = all.sort((x, y) => order[x.a.level] - order[y.a.level] || y.a.score - x.a.score);
  renderKpis();
  renderRows();
  renderCharts();
  spotlight(".kpi, .c-panel");
  $("#qualityRows").innerHTML = quality.map((q) => `<tr><td><b>${q.name}</b>${q.name === "holdout2" || q.name === "multilingual" ? ' <span class="chip lvl-Medium" style="font-size:.65rem">blind</span>' : ""}</td><td>${q.n}</td><td class="em">${Math.round(q.high * 100)}%</td><td class="em">${Math.round(q.any * 100)}%</td><td class="em">${Math.round(q.fa * 100)}%</td></tr>`).join("");
}

function renderKpis() {
  const flagged = cases.filter((c) => c.a.level !== "Low");
  countUp($("#kCases"), cases.length);
  $("#kCasesSub").textContent = `${flagged.length} need attention`;
  countUp($("#kHeld"), cases.filter((c) => c.status === "Held").length);
  countUp($("#kElder"), cases.filter((c) => c.ctx.elder && (c.a.level === "High" || c.a.level === "Critical")).length);
  const value = cases.filter((c) => c.a.level === "High" || c.a.level === "Critical").reduce((s, c) => s + c.amount, 0);
  countUp($("#kValue"), value, { prefix: "$" });
  setTimeout(() => { $("#kValue").textContent = money(value); }, 1300);
}

function filtered() {
  const lvl = $("#fLevel").value, lang = $("#fLang").value, elder = $("#fElder").value;
  const q = $("#fSearch").value.trim().toLowerCase();
  return cases.filter((c) =>
    (!lvl || c.a.level === lvl) && (!lang || c.a.lang === lang) && (!elder || c.age === "65+") &&
    (!q || (c.m.text + " " + c.city + " " + c.a.playbook_name + " " + c.id).toLowerCase().includes(q)));
}

function renderRows() {
  const list = filtered();
  $("#rows").innerHTML = list.map((c) => `
    <tr data-id="${c.id}" tabindex="0">
      <td class="mono">${c.id}</td>
      <td>${c.member}${c.age === "65+" ? '<span class="elder">65+</span>' : ""}<div class="mono">${esc(c.city)}</div></td>
      <td><div class="excerpt">${esc(c.m.text)}</div></td>
      <td class="mono">${LANG[c.a.lang]}</td>
      <td><span class="chip lvl-${c.a.level}">${c.a.level} · ${c.a.score}</span></td>
      <td>${esc(c.a.playbook_id === "unknown" ? "—" : engine.rules.playbooks.find((p) => p.id === c.a.playbook_id).name.en)}</td>
      <td class="mono">${c.amount ? money(c.amount) : "—"}</td>
      <td><span class="st ${STATUS_CLASS[c.status] || ""}">${c.status}</span></td>
    </tr>`).join("") || `<tr><td colspan="8" style="color:rgba(232,236,246,.55)">No cases match these filters.</td></tr>`;
}

function bars(el, counts) {
  const max = Math.max(1, ...Object.values(counts));
  el.innerHTML = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, v]) =>
    `<div class="bar-row"><span>${esc(k)}</span><div class="bar-track"><div class="bar-fill" style="width:${(v / max) * 100}%"></div></div><b>${v}</b></div>`).join("");
}

function renderCharts() {
  const risky = cases.filter((c) => c.a.level === "High" || c.a.level === "Critical");
  const byType = {}, byCity = {}, byLang = { en: 0, es: 0, zh: 0, ko: 0 };
  for (const c of risky) {
    const name = engine.rules.playbooks.find((p) => p.id === c.a.playbook_id)?.name.en || "Other";
    byType[name] = (byType[name] || 0) + 1;
    byCity[c.city] = (byCity[c.city] || 0) + 1;
    byLang[c.a.lang]++;
  }
  bars($("#chartType"), byType);
  bars($("#chartCity"), Object.fromEntries(Object.entries(byCity).sort((a, b) => b[1] - a[1]).slice(0, 6)));
  const colors = { en: "#c6f432", es: "#8b7cff", zh: "#ffc53d", ko: "#5ee1e6" };
  const total = risky.length || 1;
  let offset = 25;
  $("#donut").innerHTML = `<circle cx="21" cy="21" r="15.915" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="5"/>` +
    Object.entries(byLang).map(([k, v]) => {
      const pct = (v / total) * 100;
      const seg = `<circle cx="21" cy="21" r="15.915" fill="none" stroke="${colors[k]}" stroke-width="5" stroke-dasharray="${pct} ${100 - pct}" stroke-dashoffset="${offset}"/>`;
      offset -= pct;
      return seg;
    }).join("");
  $("#donutLegend").innerHTML = Object.entries(byLang).map(([k, v]) => `<div><i style="background:${colors[k]}"></i>${LANG[k]} · ${v}</div>`).join("");
}

function soc342Notes(c) {
  const flags = c.a.hits.map((h) => h.label).join("; ");
  const method = engine.rules.context.methods[c.ctx.method]?.label.en || c.ctx.method;
  return [
    "DRAFT NOTES to help complete the official CDSS form SOC 342 (not the form itself)",
    `Case: ${c.id} · Member: ${c.member} · Age band: ${c.age} · City: ${c.city}`,
    `What happened: member received a message matching the "${engine.rules.playbooks.find((p) => p.id === c.a.playbook_id)?.name.en || "unknown"}" pattern.`,
    `Payment requested: ${method}${c.amount ? ", " + money(c.amount) : ""}${c.ctx.new_payee ? ", new payee" : ""}.`,
    `Red flags (PauseGuard): ${flags}.`,
    `Risk: ${c.a.level} (${c.a.score}/100). Actions taken: ${c.status}.`,
    "Reminder: financial-institution staff are mandated reporters of suspected elder financial abuse in California (WIC §15630.1). Follow your institution's reporting procedure.",
  ].join("\n");
}

function openDrawer(c) {
  const elderCase = c.ctx.elder && (c.a.level === "High" || c.a.level === "Critical");
  $("#dBody").innerHTML = `
    <span class="chip lvl-${c.a.level}">${c.a.level} · ${c.a.score}/100</span>
    <h3 id="dTitle">${esc(c.a.playbook_id === "unknown" ? "No scam pattern" : engine.rules.playbooks.find((p) => p.id === c.a.playbook_id).name.en)}</h3>
    <div class="mono" style="font-family:var(--font-mono);font-size:.78rem;opacity:.7">${c.id} · ${c.member} · ${c.age} · ${esc(c.city)} · ${LANG[c.a.lang]} · ${c.amount ? money(c.amount) : "no amount"}</div>
    <div class="actions-row">
      <button class="btn btn-coral btn-sm" data-act="Held">Hold payment</button>
      <button class="btn btn-ghost-light btn-sm" data-act="Called">Call member</button>
      ${elderCase ? '<button class="btn btn-ghost-light btn-sm" data-act="soc">SOC 342 notes</button>' : ""}
      <button class="btn btn-ghost-light btn-sm" data-act="Cleared">Mark safe</button>
    </div>
    <div class="msg-hl">${highlight(c.m.text, engine.allSpans(c.m.text))}</div>
    <h4 style="margin:18px 0 6px">Why it was flagged</h4>
    <ul class="rec">${c.a.hits.map((h) => `<li><b>${esc(h.label)}</b>: “${esc(h.evidence.slice(0, 60))}”</li>`).join("") || "<li>No red flags</li>"}</ul>
    ${c.a.context_points.length ? `<h4 style="margin:14px 0 6px">Payment context</h4><ul class="rec">${c.a.context_points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
    ${c.a.floor_reasons.length ? `<h4 style="margin:14px 0 6px">Safety floor applied</h4><ul class="rec">${c.a.floor_reasons.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
    <h4 style="margin:14px 0 6px">Recommended bank actions</h4>
    <ul class="rec">${c.a.case_note.recommended_bank_actions.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
    <div id="socBox"></div>
    <h4 style="margin:14px 0 6px">Agent trace</h4>
    <ol class="trace">${c.a.trace.map((s, i) => `<li style="--i:${i}" class="${s.skipped ? "skip" : ""}"><b>${esc(s.agent)}</b><span style="color:rgba(232,236,246,.6)">${esc(s.outcome)}</span></li>`).join("")}</ol>`;
  const d = $("#drawer");
  d.classList.add("open");
  d.setAttribute("aria-hidden", "false");
  $("#dClose").focus();
  $$("#dBody [data-act]").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.act === "soc") {
      const text = soc342Notes(c);
      $("#socBox").innerHTML = `<h4 style="margin:14px 0 6px">SOC 342 draft notes</h4><pre class="json" style="white-space:pre-wrap">${esc(text)}</pre>`;
      navigator.clipboard?.writeText(text).then(() => toast("Notes copied"), () => {});
      return;
    }
    c.status = b.dataset.act;
    renderRows(); renderKpis();
    toast(`${c.id}: ${c.status}`);
  }));
}

function closeDrawer() {
  const d = $("#drawer");
  d.classList.remove("open");
  d.setAttribute("aria-hidden", "true");
}

$("#rows").addEventListener("click", (e) => { const tr = e.target.closest("tr[data-id]"); if (tr) openDrawer(cases.find((c) => c.id === tr.dataset.id)); });
$("#rows").addEventListener("keydown", (e) => { if (e.key === "Enter") { const tr = e.target.closest("tr[data-id]"); if (tr) openDrawer(cases.find((c) => c.id === tr.dataset.id)); } });
$("#dClose").addEventListener("click", closeDrawer);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });
["#fLevel", "#fLang", "#fElder"].forEach((s) => $(s).addEventListener("change", renderRows));
$("#fSearch").addEventListener("input", renderRows);
$$(".side a.navi[href^='#']").forEach((a) => a.addEventListener("click", () => {
  $$(".side a.navi").forEach((x) => x.classList.toggle("active", x === a));
}));

build().catch((err) => {
  console.error(err);
  $("#engineChip").textContent = "Open through a web server (see README)";
});

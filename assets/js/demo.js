import { loadEngine } from "./engine.js";
import { $, esc, toast, reducedMotion, LEVEL_COLORS } from "./ui.js";

const SCENARIOS = {
  bank: {
    chip: "🏦 Fake bank call · EN", lang: "en", payee: "J. Daniels", sub: "Secure Holding Acct", initials: "JD", newPayee: true,
    amount: 18500, methodLabel: "Wire transfer", trusted: "Maya (daughter)",
    text: "This is Daniel from the Harborline Bank security department. Your account has been compromised, so don't go to the bank. To protect your money you must move your savings to a safe account today. Stay on the line and don't hang up.",
    ctx: { method: "wire", amount: 18500, new_payee: true, they_contacted_me: true, elder: true },
  },
  grandson: {
    chip: "👵 'Grandson' in jail · ES", lang: "es", payee: "Lic. R. Torres", sub: "Abogado", initials: "RT", newPayee: true,
    amount: 2500, methodLabel: "Zelle", trusted: "Sofía (hija)",
    text: "Abuela, soy yo. Tuve un accidente y estoy detenido. Necesito $2,500 para la fianza hoy mismo. Por favor no le digas a nadie, mándalo por Zelle a mi abogado.",
    ctx: { method: "p2p", amount: 2500, new_payee: true, they_contacted_me: true, elder: true },
  },
  police: {
    chip: "🏛️ Fake police · 中文", lang: "zh", payee: "Shanghai Holdings Ltd", sub: "指定账户", initials: "SH", newPayee: true,
    amount: 20000, methodLabel: "Wire transfer", trusted: "小明（儿子）",
    text: "我是上海公安局的警察，你的银行账户涉嫌诈骗案。为了保护你的资金，请把钱转到我们指定的安全账户，不要告诉任何人。",
    ctx: { method: "wire", amount: 20000, new_payee: true, they_contacted_me: true, elder: true },
  },
  real: {
    chip: "✅ Paying my plumber · real", lang: "en", payee: "Bright Plumbing", sub: "Saved payee", initials: "BP", newPayee: false,
    amount: 320, methodLabel: "Bank transfer", trusted: "Maya (daughter)",
    text: "Hi, it's Maria from Bright Plumbing. The repair is done. The invoice for $320 is in your customer portal, and you can pay by card there or by check like last time.",
    ctx: { method: "bank_transfer", amount: 320, new_payee: false, they_contacted_me: true },
  },
};

const S = {
  en: { pause: "Quick safety pause", q: "Is someone telling you to make this payment right now?", yes: "Yes, someone called or texted me",
    no: "No, I know this person", paste: "Paste or type what they said", check: "Check with PauseGuard", checking: "9 agents are checking…",
    cancel: "Cancel this payment", text: (n) => `Text ${n} first`, anyway: "Send anyway with a 24-hour hold", ok: "Looks OK. Send payment",
    cancelled: "Payment cancelled", safe: "Your money is safe.", caseSent: "Harborline's fraud team received case", report: "Report it at ReportFraud.ftc.gov",
    held: "Payment on 24-hour hold", heldSub: "We'll call you on the number we have on file before it goes out.", sent: "Payment sent",
    delay: "Extra check needed", delaySub: "This payment has risk signs (a new payee and a large amount). We'll hold it for 24 hours and call you to confirm.",
    to: "To", send: "Send", toMsg: "Message", sentTo: "Sent to" },
  es: { pause: "Pausa de seguridad", q: "¿Alguien le está pidiendo que haga este pago ahora mismo?", yes: "Sí, alguien me llamó o escribió",
    no: "No, conozco a esta persona", paste: "Pegue o escriba lo que le dijeron", check: "Revisar con PauseGuard", checking: "9 agentes están revisando…",
    cancel: "Cancelar este pago", text: (n) => `Escribir a ${n} primero`, anyway: "Enviar con retención de 24 horas", ok: "Todo bien. Enviar pago",
    cancelled: "Pago cancelado", safe: "Su dinero está a salvo.", caseSent: "El equipo de fraude de Harborline recibió el caso", report: "Repórtelo en ReportFraud.ftc.gov",
    held: "Pago retenido 24 horas", heldSub: "Le llamaremos al número registrado antes de enviarlo.", sent: "Pago enviado",
    delay: "Se necesita otra revisión", delaySub: "Este pago tiene señales de riesgo. Lo retendremos 24 horas y le llamaremos para confirmar.",
    to: "Para", send: "Enviar", toMsg: "Mensaje", sentTo: "Enviado a" },
  zh: { pause: "安全暂停", q: "现在是否有人要求你转这笔钱？", yes: "是，有人打电话或发消息给我", no: "不是，我认识收款人",
    paste: "粘贴或输入对方说的话", check: "用 PauseGuard 检查", checking: "9个智能体正在检查……",
    cancel: "取消这笔付款", text: (n) => `先发消息给${n}`, anyway: "仍要发送（暂缓24小时）", ok: "看起来正常，发送付款",
    cancelled: "付款已取消", safe: "你的钱是安全的。", caseSent: "Harborline 反诈团队已收到案件", report: "到 ReportFraud.ftc.gov 举报",
    held: "付款暂缓24小时", heldSub: "发送前我们会拨打你登记的电话确认。", sent: "付款已发送",
    delay: "需要额外核实", delaySub: "这笔付款有风险迹象。我们会暂缓24小时并致电确认。", to: "收件人", send: "发送", toMsg: "消息", sentTo: "已发送给" },
};

const AGENTS = ["Intake Agent", "Signal Agent", "Transaction Context Agent", "Risk Agent", "Typology Agent", "Coach Agent",
  "Action Agent", "Trusted Circle Agent", "Case Agent"];
const state = { key: "bank", engine: null, a: null, busy: false, run: 0 };
const sc = () => SCENARIOS[state.key];
const L = () => S[sc().lang];
const money = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2 });
const sleep = (ms) => new Promise((r) => setTimeout(r, reducedMotion() ? 0 : ms));
const screen = $("#screen");

/* ---------------- phone screens ---------------- */
function statusBar(dark = false) {
  return `<div class="ph-status ${dark ? "d" : ""}"><span>9:41</span><span>●●● ▮</span></div>`;
}
function bankScreen() {
  const s = sc();
  return `${statusBar()}<div class="bank">
    <div class="bank-top"><span class="bank-logo">◆ Harborline</span><span class="bank-cu">Credit Union</span></div>
    <h2>Send money</h2>
    <div class="bank-label">${L().to}</div>
    <div class="bank-card"><span class="bank-av">${s.initials}</span><div><b>${esc(s.payee)}</b><small>${esc(s.sub)}</small></div>${s.newPayee ? '<em class="bank-new">NEW</em>' : '<em class="bank-saved">✓</em>'}</div>
    <div class="bank-amt">${money(s.amount).replace(/\.(\d\d)$/, '<small>.$1</small>')}</div>
    <div class="bank-row"><span>Method</span><b>${esc(s.methodLabel)}</b></div>
    <div class="bank-row"><span>From</span><b>Savings ••4821</b></div>
    <button class="bank-send" id="sendBtn" type="button">${L().send} ${money(s.amount)}</button>
  </div>`;
}
function sheet(inner) {
  return `<div class="sheet-backdrop"></div><div class="sheet" role="dialog" aria-label="PauseGuard">
    <div class="sheet-grip"></div><div class="sheet-brand"><img src="assets/favicon.svg" alt=""> PauseGuard <span>${L().pause}</span></div>${inner}</div>`;
}
function render(html) { screen.innerHTML = html; }

function showSend() {
  render(bankScreen());
  $("#sendBtn").addEventListener("click", showPause);
}
function showPause() {
  render(bankScreen() + sheet(`<h3 class="sheet-q">${L().q}</h3>
    <button class="ph-btn lime" id="yesBtn" type="button">${L().yes}</button>
    <button class="ph-btn ghost" id="noBtn" type="button">${L().no}</button>`));
  $("#yesBtn").addEventListener("click", showPaste);
  $("#noBtn").addEventListener("click", quickCheck);
}
async function showPaste(auto = false) {
  render(bankScreen() + sheet(`<label class="sheet-label" for="said">${L().paste}</label>
    <textarea id="said" class="sheet-text" rows="6"></textarea>
    <button class="ph-btn lime" id="checkBtn" type="button">${L().check}</button>`));
  const ta = $("#said");
  $("#checkBtn").addEventListener("click", () => runCheck(ta.value));
  const run = ++state.run;
  const text = sc().text;
  const cjk = /[一-鿿]/.test(text);
  for (let i = 0; i <= text.length; i += cjk ? 1 : 3) {
    if (run !== state.run) return;
    ta.value = text.slice(0, i);
    await sleep(cjk ? 28 : 12);
  }
  ta.value = text;
  if (auto === true) { await sleep(500); runCheck(text); }
}

async function runCheck(text) {
  if (state.busy) return;
  state.busy = true;
  const run = ++state.run;
  render(statusBar(true) + `<div class="ph-dark center"><div class="ph-orb"></div><p class="ph-checking">${L().checking}</p><p class="ph-agent" id="phAgent"></p></div>`);
  resetPanel();
  const a = await state.engine.assess(text, sc().ctx, null);
  state.a = a;
  $("#engineState").textContent = `${a.lang.toUpperCase()} · rules mode · ${a.trace.reduce((s, t) => s + t.ms, 0).toFixed(1)} ms`;
  const items = [...document.querySelectorAll("#agentsLive li")];
  for (let i = 0; i < a.trace.length; i++) {
    if (run !== state.run) { state.busy = false; return; }
    const t = a.trace[i];
    const ph = $("#phAgent");
    if (ph) ph.textContent = t.agent;
    items[i].className = t.skipped ? "skip" : "done";
    items[i].querySelector("span").textContent = t.outcome;
    await sleep(260);
  }
  state.busy = false;
  showVerdict();
  fillPanel(a);
}

function showVerdict() {
  const a = state.a, l = L();
  const risky = a.level === "High" || a.level === "Critical";
  const top = a.hits.slice().sort((x, y) => y.weight - x.weight).slice(0, 3);
  const C = 2 * Math.PI * 52;
  render(statusBar(true) + `<div class="ph-dark">
    <div class="ph-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" stroke="rgba(255,255,255,.1)" stroke-width="10" fill="none"/>
      <circle id="arc" cx="60" cy="60" r="52" stroke="${LEVEL_COLORS[a.level]}" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" style="filter:drop-shadow(0 0 8px ${LEVEL_COLORS[a.level]})"/></svg>
      <b id="ringNum">0</b></div>
    <div class="ph-verdict"><span class="chip lvl-${a.level}">${esc(a.level_label)}</span>
      <h3>${esc(a.playbook_id === "unknown" ? "—" : a.playbook_name)}</h3></div>
    ${top.length ? `<ul class="ph-flags">${top.map((h) => `<li>${esc(h.label)}</li>`).join("")}</ul>` : `<p class="ph-ok">${esc(a.explanation.split(". ")[0])}.</p>`}
    <div class="ph-actions">
      ${risky ? `<button class="ph-btn lime" id="cancelBtn" type="button">${l.cancel}</button>
        <button class="ph-btn ghost" id="textBtn" type="button">💬 ${esc(l.text(sc().trusted))}</button>
        <button class="ph-link" id="anywayBtn" type="button">${l.anyway}</button>`
      : a.level === "Medium" ? `<button class="ph-btn lime" id="cancelBtn" type="button">${l.cancel}</button><button class="ph-btn ghost" id="anywayBtn" type="button">${l.anyway}</button>`
      : `<button class="ph-btn lime" id="okBtn" type="button">${l.ok}</button>`}
    </div></div>`);
  requestAnimationFrame(() => { $("#arc").style.transition = "stroke-dashoffset 1.2s cubic-bezier(.22,1,.36,1)"; $("#arc").style.strokeDashoffset = String(C * (1 - a.score / 100)); });
  const num = $("#ringNum"); const t0 = performance.now();
  const step = (n) => { const p = Math.min(1, (n - t0) / 1000); num.textContent = Math.round(a.score * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
  $("#cancelBtn")?.addEventListener("click", showCancelled);
  $("#textBtn")?.addEventListener("click", showText);
  $("#anywayBtn")?.addEventListener("click", () => endScreen("⏳", l.held, l.heldSub));
  $("#okBtn")?.addEventListener("click", () => endScreen("✓", l.sent, `${money(sc().amount)} → ${sc().payee}`, true));
}

function showCancelled() {
  const l = L();
  endScreen("✓", l.cancelled, `${l.safe} ${l.caseSent} ${state.a.case_note.case_id}.`, true, `<a class="ph-link" href="https://reportfraud.ftc.gov" target="_blank" rel="noopener">${l.report}</a>`);
}
function showText() {
  const l = L();
  render(statusBar() + `<div class="msgs"><div class="msgs-top">${l.to}: <b>${esc(sc().trusted)}</b></div>
    <div class="bubble-out">${esc(state.a.trusted_message)}</div>
    <div class="msgs-bar"><span>${l.toMsg}</span><button id="sendMsg" type="button">↑</button></div></div>`);
  $("#sendMsg").addEventListener("click", () => { toast(`${l.sentTo} ${sc().trusted}`); setTimeout(showVerdict, 700); });
}
function endScreen(icon, title, sub, good = false, extra = "") {
  render(statusBar(true) + `<div class="ph-dark center"><div class="ph-done ${good ? "good" : ""}">${icon}</div><h3 class="ph-end">${esc(title)}</h3>
    <p class="ph-sub">${esc(sub)}</p>${extra}<button class="ph-btn ghost" id="againBtn" type="button" style="margin-top:18px">↺ Restart</button></div>`);
  $("#againBtn").addEventListener("click", restart);
}
async function quickCheck() {
  const a = await state.engine.assess("", sc().ctx, sc().lang);
  if (a.level === "Low") endScreen("✓", L().sent, `${money(sc().amount)} → ${sc().payee}`, true);
  else endScreen("⏳", L().delay, L().delaySub);
}

/* ---------------- behind-the-scenes panel ---------------- */
function resetPanel() {
  $("#agentsLive").innerHTML = AGENTS.map((n, i) => `<li><b><i>${i + 1}</i>${n}</b><span>waiting…</span></li>`).join("");
  $("#whyCard").hidden = true; $("#bankCard").hidden = true;
}
function fillPanel(a) {
  $("#whyCard").hidden = false;
  const chip = $("#whyChip");
  chip.className = `chip lvl-${a.level}`; chip.textContent = `${a.level} · ${a.score}/100`;
  const rows = a.hits.map((h) => `<li><b>${esc(h.label)}</b><q>${esc(h.evidence.slice(0, 70))}</q></li>`);
  rows.push(...a.context_points.map((p) => `<li class="ctx"><b>${esc(p)}</b></li>`));
  rows.push(...a.floor_reasons.map((f) => `<li class="floor"><b>Safety floor:</b> ${esc(f)}</li>`));
  $("#whyList").innerHTML = rows.join("") || "<li>No red flags found.</li>";
  $("#bankCard").hidden = false;
  $("#caseNote").textContent = JSON.stringify(a.case_note, null, 2);
}

/* ---------------- controls ---------------- */
function restart() {
  state.run++; state.busy = false; state.a = null;
  resetPanel(); $("#engineState").textContent = "Engine ready";
  showSend();
}
function renderScenarios() {
  $("#scenarios").innerHTML = Object.entries(SCENARIOS).map(([k, s]) =>
    `<button type="button" class="scn ${k === state.key ? "on" : ""}" data-k="${k}">${esc(s.chip)}</button>`).join("");
}
$("#scenarios").addEventListener("click", (e) => {
  const b = e.target.closest("[data-k]"); if (!b) return;
  state.key = b.dataset.k; renderScenarios(); restart();
});
$("#restart").addEventListener("click", restart);
$("#autoplay").addEventListener("click", async () => {
  restart();
  await sleep(900); showPause();
  await sleep(1400); showPaste(true);
});

loadEngine("rules/rules.json").then((engine) => {
  state.engine = engine;
  renderScenarios();
  restart();
}).catch(() => { screen.innerHTML = '<p style="padding:40px;color:#fff">Open through a web server (see README).</p>'; });


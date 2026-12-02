import { loadEngine, tr } from "./engine.js";
import { GraniteClient, loadSettings, saveSettings } from "./granite.js";
import { $, $$, esc, md, highlight, toast, reducedMotion, spotlight, LEVEL_COLORS } from "./ui.js";

/* ---------------- UI translations ---------------- */
const UI = {
  en: {
    navHow: "How it works", navCheck: "Check a message", navConsole: "Bank console",
    title: "Is this a scam? Pause and check.",
    sub: "Paste the text, email, chat or what the caller said. Nothing you paste is stored.",
    msgLabel: "Message", placeholder: "e.g. 'This is your bank's fraud team. Read me the code we just sent to stop the charge…'",
    samples: "Try an example", more: "Payment details (optional: makes the check smarter)",
    method: "How are they asking you to pay?", amount: "Amount (USD)", newPayee: "This is a new payee",
    inbound: "They contacted me first", elder: "I am 65 or older", shared: "Have you already shared or done any of these?",
    go: "Pause & Check", clear: "Clear", checking: "Agents are checking…",
    disclaimer: "PauseGuard is a student proof of concept, not financial advice. If you think you've been scammed, call the number on the back of your card.",
    emptyTitle: "Your verdict will appear here",
    emptySub: "Nine AI agents check for scam tactics, weigh your payment details and match known scam playbooks, in seconds.",
    tabFlags: "Red flags", tabPlan: "Safety plan", tabTrusted: "Trusted contact", tabCase: "Case note", tabTrace: "Agent trace",
    risk: (l) => `${l} risk`, noPattern: "No common scam pattern found",
    byGranite: "Written by IBM Granite", byRules: "Rules mode explanation",
    noFlags: "No scam tactics found in the wording.", context: "Payment context",
    trustedIntro: "Send this to a family member or friend before you do anything.", copy: "Copy", sms: "Send as text",
    trustedNone: "Risk is below High, so no message is needed. If anything changes, check again.",
    caseIntro: "For your bank's fraud team. Long numbers are redacted automatically.", download: "Download JSON",
    copied: "Copied", empty: "Paste a message first, or pick an example.",
    legit: "REAL", scam: "SCAM",
    gOn: "IBM Granite connected", gOff: "Rules mode",
  },
  es: {
    navHow: "Cómo funciona", navCheck: "Revisar un mensaje", navConsole: "Consola del banco",
    title: "¿Es una estafa? Haga una pausa y revise.",
    sub: "Pegue el mensaje, correo, chat o lo que le dijo la persona que llamó. No se guarda nada.",
    msgLabel: "Mensaje", placeholder: "Ej.: 'Somos el departamento de fraude de su banco. Dígame el código que le enviamos…'",
    samples: "Pruebe un ejemplo", more: "Detalles del pago (opcional: mejora la revisión)",
    method: "¿Cómo le piden pagar?", amount: "Monto (USD)", newPayee: "Es un destinatario nuevo",
    inbound: "Ellos me contactaron primero", elder: "Tengo 65 años o más", shared: "¿Ya compartió o hizo algo de esto?",
    go: "Pausar y revisar", clear: "Borrar", checking: "Los agentes están revisando…",
    disclaimer: "PauseGuard es un prototipo estudiantil, no es asesoría financiera. Si cree que lo estafaron, llame al número al reverso de su tarjeta.",
    emptyTitle: "Aquí aparecerá el resultado",
    emptySub: "Nueve agentes de IA buscan tácticas de estafa, evalúan su pago y lo comparan con estafas conocidas, en segundos.",
    tabFlags: "Señales", tabPlan: "Plan de seguridad", tabTrusted: "Contacto de confianza", tabCase: "Nota del caso", tabTrace: "Rastro de agentes",
    risk: (l) => `Riesgo ${l.toLowerCase()}`, noPattern: "Sin patrón de estafa común",
    byGranite: "Escrito por IBM Granite", byRules: "Explicación en modo reglas",
    noFlags: "No se encontraron tácticas de estafa en el texto.", context: "Contexto del pago",
    trustedIntro: "Envíe esto a un familiar o amigo antes de hacer cualquier cosa.", copy: "Copiar", sms: "Enviar por mensaje",
    trustedNone: "El riesgo es menor que Alto; no hace falta un mensaje. Si algo cambia, revise de nuevo.",
    caseIntro: "Para el equipo de fraude de su banco. Los números largos se ocultan automáticamente.", download: "Descargar JSON",
    copied: "Copiado", empty: "Primero pegue un mensaje o elija un ejemplo.",
    legit: "REAL", scam: "ESTAFA",
    gOn: "IBM Granite conectado", gOff: "Modo reglas",
  },
  zh: {
    navHow: "工作原理", navCheck: "检查消息", navConsole: "银行控制台",
    title: "这是诈骗吗？先暂停，再核实。",
    sub: "粘贴短信、邮件、聊天记录或来电者说的话。我们不会保存任何内容。",
    msgLabel: "消息", placeholder: "例如：“这里是你银行的反诈部门，请把我们刚发给你的验证码告诉我……”",
    samples: "试试示例", more: "付款信息（可选：让检查更准确）",
    method: "对方要求你怎么付款？", amount: "金额（美元）", newPayee: "这是新的收款人",
    inbound: "是对方先联系我", elder: "我65岁或以上", shared: "你是否已经提供或做了以下任何事？",
    go: "暂停并检查", clear: "清空", checking: "智能体正在检查……",
    disclaimer: "PauseGuard 是学生项目原型，不构成金融建议。如果你认为自己被骗，请拨打银行卡背面的电话。",
    emptyTitle: "检查结果将显示在这里",
    emptySub: "九个AI智能体会在几秒内检查诈骗手法、评估付款情况，并与已知诈骗模式比对。",
    tabFlags: "危险信号", tabPlan: "安全计划", tabTrusted: "联系信任的人", tabCase: "案件记录", tabTrace: "智能体轨迹",
    risk: (l) => `${l}风险`, noPattern: "未发现常见诈骗模式",
    byGranite: "由 IBM Granite 撰写", byRules: "规则模式说明",
    noFlags: "文字中没有发现诈骗手法。", context: "付款情况",
    trustedIntro: "在做任何事之前，把这条消息发给家人或朋友。", copy: "复制", sms: "用短信发送",
    trustedNone: "风险低于“高”，暂时不需要发消息。如有变化，请再检查一次。",
    caseIntro: "供银行反诈团队使用。长数字会自动隐藏。", download: "下载 JSON",
    copied: "已复制", empty: "请先粘贴消息或选择示例。",
    legit: "真实", scam: "诈骗",
    gOn: "已连接 IBM Granite", gOff: "规则模式",
  },
  ko: {
    navHow: "작동 원리", navCheck: "메시지 확인", navConsole: "은행 콘솔",
    title: "사기인가요? 잠깐 멈추고 확인하세요.",
    sub: "문자, 이메일, 채팅 또는 전화에서 들은 내용을 붙여넣으세요. 붙여넣은 내용은 저장되지 않습니다.",
    msgLabel: "메시지", placeholder: "예: '안녕하세요, 저는 Harborline 은행 사기팀입니다. 방금 보내드린 인증번호를 말씀해 주세요…'",
    samples: "예시 사용해 보기", more: "결제 정보 (선택: 더 정확한 확인에 도움)",
    method: "어떻게 결제하라고 하나요?", amount: "금액 (USD)", newPayee: "처음 보내는 수취인",
    inbound: "상대방이 먼저 연락했음", elder: "65세 이상", shared: "이미 다음 중 하나를 공유하거나 했나요?",
    go: "멈추고 확인", clear: "지우기", checking: "에이전트가 확인 중…",
    disclaimer: "PauseGuard는 학생 프로토타입으로 금융 조언이 아닙니다. 사기를 당했다고 생각되면 카드 뒷면 번호로 전화하세요.",
    emptyTitle: "결과가 여기에 표시됩니다",
    emptySub: "9개의 AI 에이전트가 사기 수법을 확인하고 결제 정보를 평가하며 알려진 사기 패턴과 비교합니다.",
    tabFlags: "위험 신호", tabPlan: "안전 계획", tabTrusted: "신뢰하는 연락처", tabCase: "케이스 메모", tabTrace: "에이전트 추적",
    risk: (l) => `${l} 위험`, noPattern: "일반적인 사기 패턴 없음",
    byGranite: "IBM Granite 작성", byRules: "규칙 모드 설명",
    noFlags: "문자에서 사기 수법이 발견되지 않았습니다.", context: "결제 상황",
    trustedIntro: "무엇이든 하기 전에 가족이나 친구에게 보내세요.", copy: "복사", sms: "문자로 보내기",
    trustedNone: "위험이 '높음' 미만이므로 메시지가 필요 없습니다. 변경 사항이 있으면 다시 확인하세요.",
    caseIntro: "은행 사기팀용. 긴 숫자는 자동으로 가려집니다.", download: "JSON 다운로드",
    copied: "복사됨", empty: "먼저 메시지를 붙여넣거나 예시를 선택하세요.",
    legit: "정상", scam: "사기",
    gOn: "IBM Granite 연결됨", gOff: "규칙 모드",
  },
};

const SAMPLE_IDS = ["S02", "S03", "S10", "S13", "L01", "E01", "E02", "E06", "Z01", "Z02", "Z03", "Z06", "K03", "K04", "K06"];
const state = { lang: "en", engine: null, granite: new GraniteClient(), samples: [], last: null };
const t = (k) => UI[state.lang][k];

/* ---------------- language ---------------- */
function setLang(lang) {
  state.lang = lang;
  document.documentElement.lang = lang === "zh" ? "zh-Hans" : lang === "ko" ? "ko" : lang;
  $$(".seg [data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
  $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $$("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  try { localStorage.setItem("pauseguard.lang", lang); } catch { /* ignore */ }
  if (state.engine) { buildForm(); renderSamples(); updateGraniteLabel(); if (state.last) run(); }
}

/* ---------------- form ---------------- */
function buildForm() {
  const c = state.engine.rules.context;
  const sel = $("#method");
  const v = sel.value || "none";
  sel.innerHTML = Object.entries(c.methods).map(([k, m]) => `<option value="${k}">${esc(tr(m.label, state.lang))}</option>`).join("");
  sel.value = v;
  const checked = new Set($$("#shared input:checked").map((i) => i.value));
  $("#shared").innerHTML = Object.entries(c.shared_options).map(([k, label]) =>
    `<label class="pill-check"><input type="checkbox" value="${k}" ${checked.has(k) ? "checked" : ""}><span>${esc(tr(label, state.lang))}</span></label>`).join("");
}

function renderSamples() {
  const langTag = { zh: "中文", ko: "한국어" };
  $("#samples").innerHTML = state.samples.map((s) =>
    `<button type="button" class="sample ${s.label === "legit" ? "legit" : ""}" data-id="${s.id}"><span class="tag">${s.label === "legit" ? t("legit") : t("scam")} · ${langTag[s.lang] || s.lang.toUpperCase()}</span>${esc(s.title)}</button>`).join("");
}

function loadSample(id) {
  const s = state.samples.find((x) => x.id === id);
  if (!s) return;
  if (s.lang !== state.lang) setLang(s.lang);
  const c = s.context || {};
  $("#msg").value = s.text;
  $("#method").value = c.method || "none";
  $("#amount").value = c.amount || 0;
  $("#newPayee").checked = !!c.new_payee;
  $("#inbound").checked = !!c.they_contacted_me;
  $("#elder").checked = false;
  $$("#shared input").forEach((i) => { i.checked = false; });
  if (c.method && c.method !== "none") $("#more").open = true;
  run();
}

function readCtx() {
  return {
    method: $("#method").value, amount: parseFloat($("#amount").value) || 0,
    new_payee: $("#newPayee").checked, they_contacted_me: $("#inbound").checked, elder: $("#elder").checked,
    already_shared: $$("#shared input:checked").map((i) => i.value),
  };
}

/* ---------------- metaball risk orb ---------------- */
const orb = (() => {
  const canvas = $("#orb");
  const ctx = canvas.getContext("2d");
  const S = 160, R = 64;
  const img = ctx.createImageData(S, S);
  let color = [47, 158, 110], energy = 0.3, raf = null, t0 = performance.now();
  const balls = Array.from({ length: 6 }, (_, i) => ({ a: (i / 6) * Math.PI * 2, r: 0.18 + (i % 3) * 0.06, s: 0.4 + i * 0.13, size: 0.2 + (i % 2) * 0.06 }));
  function draw(now) {
    const tt = (now - t0) / 1000;
    const pts = balls.map((b) => {
      const ang = b.a + tt * b.s * (0.4 + energy * 1.6);
      const wob = 1 + Math.sin(tt * (1 + energy * 4) + b.a * 3) * 0.12 * energy;
      return [S / 2 + Math.cos(ang) * b.r * R * wob, S / 2 + Math.sin(ang * 1.3) * b.r * R * wob, (b.size * R) ** 2];
    });
    pts.push([S / 2, S / 2, (0.42 * R) ** 2]);
    const d = img.data;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        let f = 0;
        for (const [px, py, r2] of pts) { const dx = x - px, dy = y - py; f += r2 / (dx * dx + dy * dy + 1); }
        const i = (y * S + x) * 4;
        if (f > 1) {
          const shade = Math.min(1, (f - 1) * 0.6);
          const hl = Math.max(0, 1 - Math.hypot(x - S * 0.38, y - S * 0.32) / (S * 0.42)) * 0.35;
          d[i] = Math.min(255, color[0] * (0.78 + shade * 0.22) + 255 * hl);
          d[i + 1] = Math.min(255, color[1] * (0.78 + shade * 0.22) + 255 * hl);
          d[i + 2] = Math.min(255, color[2] * (0.78 + shade * 0.22) + 255 * hl);
          d[i + 3] = Math.min(255, (f - 1) * 900);
        } else d[i + 3] = 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    if (!reducedMotion()) raf = requestAnimationFrame(draw);
  }
  return {
    set(level) {
      const hex = LEVEL_COLORS[level];
      color = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
      energy = { Low: 0.15, Medium: 0.45, High: 0.75, Critical: 1 }[level];
      canvas.style.setProperty("--orb", hex + "99");
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    },
  };
})();

/* ---------------- render ---------------- */
function countTo(el, to) {
  if (reducedMotion()) { el.textContent = to; return; }
  const start = performance.now();
  const step = (n) => { const p = Math.min(1, (n - start) / 900); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

function render(a, text) {
  $("#empty").hidden = true;
  $("#out").hidden = false;
  orb.set(a.level);
  countTo($("#scoreNum"), a.score);
  const chip = $("#levelChip");
  chip.className = `chip lvl-${a.level}`;
  chip.textContent = t("risk")(a.level_label);
  $("#headline").textContent = a.playbook_id === "unknown" ? t("noPattern") : a.playbook_name;
  $("#typology").textContent = a.context_points.length ? `${t("context")}: ${a.context_points.join(" · ")}` : "";
  $("#explain").innerHTML = `<span class="src ${a.granite_used ? "ai" : ""}">${a.granite_used ? "◆ " + t("byGranite") : "◇ " + t("byRules")}</span>` + md(a.explanation);

  const flags = a.hits.slice().sort((x, y) => y.weight - x.weight).map((h) =>
    `<div class="flag"><div><b>${esc(h.label)}${h.source === "granite" ? '<span class="tag-g">Granite</span>' : ""}</b>${h.source === "rule" ? `<q>${esc(h.evidence.slice(0, 90))}</q>` : ""}<p>${esc(h.why)}</p></div></div>`).join("");
  $('[data-panel="flags"]').innerHTML = `<div class="msg-hl">${highlight(text, state.engine.allSpans(text))}</div>` + (flags || `<p class="fine" style="margin-top:12px">${t("noFlags")}</p>`);

  const plan = a.actions.slice().sort((x, y) => Number(y.urgent) - Number(x.urgent));
  $('[data-panel="plan"]').innerHTML = `<ol class="plan-list">${plan.map((x, i) =>
    `<li class="${x.urgent ? "urgent" : ""}"><span class="num">${i + 1}</span><div><b>${esc(x.title)}</b><p>${esc(x.detail)}</p></div></li>`).join("")}</ol>`;

  $('[data-panel="trusted"]').innerHTML = a.trusted_message
    ? `<p class="fine" style="margin-top:0">${t("trustedIntro")}</p><div class="trusted" id="trustedText">${esc(a.trusted_message)}</div>
       <div class="trusted-actions"><button class="btn btn-navy btn-sm" id="copyTrusted" type="button">${t("copy")}</button>
       <a class="btn btn-ghost btn-sm" href="sms:?&body=${encodeURIComponent(a.trusted_message)}">${t("sms")}</a></div>`
    : `<p class="fine">${t("trustedNone")}</p>`;
  $("#copyTrusted")?.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(a.trusted_message); toast(t("copied")); } catch { /* clipboard blocked */ }
  });

  const json = JSON.stringify(a.case_note, null, 2);
  $('[data-panel="case"]').innerHTML = `<p class="fine" style="margin-top:0">${t("caseIntro")}</p><pre class="json">${esc(json)}</pre>
    <a class="btn btn-ghost btn-sm" download="${a.case_note.case_id}.json" href="data:application/json;charset=utf-8,${encodeURIComponent(json)}">${t("download")}</a>`;

  $('[data-panel="trace"]').innerHTML = `<ol class="trace">${a.trace.map((s, i) =>
    `<li style="--i:${i}" class="${s.used_granite ? "g" : ""} ${s.skipped ? "skip" : ""}"><b>${esc(s.agent)}${s.used_granite ? '<span class="tag-g">Granite</span>' : ""}</b><span>${esc(s.action)} → ${esc(s.outcome)} · ${s.ms} ms</span></li>`).join("")}</ol>`;
}

async function run() {
  const text = $("#msg").value.trim();
  if (!text) { toast(t("empty")); $("#msg").focus(); return; }
  const btn = $("#go");
  btn.disabled = true;
  $("#result").setAttribute("aria-busy", "true");
  const label = btn.querySelector("[data-i18n]");
  label.textContent = t("checking");
  try {
    const a = await state.engine.assess(text, readCtx(), state.lang, state.granite.available ? state.granite : null);
    state.last = a;
    render(a, text);
    if (window.innerWidth < 1000) $("#result").scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth" });
  } finally {
    btn.disabled = false;
    label.textContent = t("go");
    $("#result").setAttribute("aria-busy", "false");
  }
}

/* ---------------- Granite status ---------------- */
function updateGraniteLabel() {
  $("#graniteBtn").classList.toggle("on", state.granite.available);
  $("#graniteLabel").textContent = state.granite.available ? t("gOn") : t("gOff");
}
async function connectGranite() {
  await state.granite.detect();
  updateGraniteLabel();
}

/* ---------------- wire up ---------------- */
$$(".seg [data-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
$("#go").addEventListener("click", run);
$("#msg").addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") run(); });
$("#clear").addEventListener("click", () => {
  $("#msg").value = ""; state.last = null; $("#out").hidden = true; $("#empty").hidden = false; $("#msg").focus();
});
$("#samples").addEventListener("click", (e) => { const b = e.target.closest("[data-id]"); if (b) loadSample(b.dataset.id); });
$$(".tabs [role=tab]").forEach((tab) => tab.addEventListener("click", () => {
  $$(".tabs [role=tab]").forEach((x) => x.setAttribute("aria-selected", String(x === tab)));
  $$(".tabpanel").forEach((p) => { p.hidden = p.dataset.panel !== tab.dataset.tab; });
}));
$("#graniteBtn").addEventListener("click", () => {
  const s = loadSettings();
  $("#gUrl").value = s.url; $("#gModel").value = s.model; $("#gOn").checked = s.enabled;
  $("#dlgStatus").textContent = state.granite.available ? `✅ ${state.granite.label}` : "Not connected: running in rules mode.";
  $("#graniteDlg").showModal();
});
$("#gSave").addEventListener("click", () => {
  const s = { url: $("#gUrl").value.trim().replace(/\/$/, ""), model: $("#gModel").value.trim(), enabled: $("#gOn").checked };
  saveSettings(s);
  state.granite = new GraniteClient(s);
  connectGranite().then(() => toast(state.granite.available ? t("gOn") : t("gOff")));
});

(async function init() {
  let saved = null;
  try { saved = localStorage.getItem("pauseguard.lang"); } catch { /* ignore */ }
  const nav = (navigator.language || "en").toLowerCase();
  const initial = saved || (nav.startsWith("ko") ? "ko" : nav.startsWith("es") ? "es" : nav.startsWith("zh") ? "zh" : "en");
  state.engine = await loadEngine("rules/rules.json");
  const data = await (await fetch("data/sample_messages.json")).json();
  state.samples = SAMPLE_IDS.map((id) => data.find((d) => d.id === id)).filter(Boolean);
  setLang(initial);
  spotlight(".card");
  connectGranite();
  const q = new URLSearchParams(location.search).get("sample");
  if (q) loadSample(q);
})();

import { loadEngine } from "./engine.js";
import { barChart, groupedBars, waterfall, architecture, animateWhenVisible } from "./charts.js";
import { $, $$, esc, countUp, revealOnScroll, reducedMotion, spotlight, LEVEL_COLORS } from "./ui.js";

revealOnScroll();
spotlight();

/* ---------------- Marquee of real scam lines (kinetic strike-through) ---------------- */
(function marquee() {
  const lines = [["EN", "Move your savings to a safe account"], ["ES", "Pague con tarjetas de regalo"], ["中文", "请把钱转到安全账户"],
    ["EN", "Read me the code we just sent"], ["ES", "No le diga a nadie"], ["中文", "不要告诉任何人"], ["EN", "Guaranteed 30% weekly returns"],
    ["ES", "Hay una orden de arresto"], ["中文", "您涉嫌洗钱"], ["EN", "Grandma, it's me, I need bail money"]];
  const html = lines.map(([l, t], i) => `<span style="--d:${i}"><i>${l}</i>${esc(t)}</span>`).join("");
  $("#marquee").innerHTML = html + html;
})();

/* ---------------- Flow field (hero background) ---------------- */
function flowField(canvas) {
  const ctx = canvas.getContext("2d");
  let w, h, dpr, particles, running = true, t = 0;
  const palette = ["238,240,234", "198,244,50", "226,255,122", "139,124,255"];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(700, Math.floor((w * h) / 2600));
    particles = Array.from({ length: n }, () => spawn());
  }
  function spawn() {
    return { x: Math.random() * w, y: Math.random() * h, life: 60 + Math.random() * 180,
      c: palette[Math.random() < 0.72 ? 0 : Math.random() < 0.7 ? 1 : Math.random() < 0.5 ? 2 : 3] };
  }
  const angle = (x, y) =>
    (Math.sin(x * 0.0021 + t * 0.0004) * Math.cos(y * 0.0026 - t * 0.0003) + Math.sin((x + y) * 0.0012 + t * 0.0002)) * Math.PI * 1.4;

  function frame() {
    if (!running) return;
    t += 16;
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,0.07)";
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    ctx.lineWidth = 1.1;
    for (const p of particles) {
      const a = angle(p.x, p.y);
      const nx = p.x + Math.cos(a) * 1.3, ny = p.y + Math.sin(a) * 1.3;
      ctx.strokeStyle = `rgba(${p.c},${p.c === palette[0] ? 0.16 : 0.42})`;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(nx, ny); ctx.stroke();
      p.x = nx; p.y = ny; p.life--;
      if (p.life <= 0 || p.x < -5 || p.x > w + 5 || p.y < -5 || p.y > h + 5) Object.assign(p, spawn());
    }
    requestAnimationFrame(frame);
  }
  resize();
  window.addEventListener("resize", resize);
  if (reducedMotion()) {
    for (let i = 0; i < 220; i++) { t += 16; for (const p of particles) { const a = angle(p.x, p.y); ctx.strokeStyle = `rgba(${p.c},0.08)`; ctx.beginPath(); ctx.moveTo(p.x, p.y); p.x += Math.cos(a) * 1.3; p.y += Math.sin(a) * 1.3; ctx.lineTo(p.x, p.y); ctx.stroke(); } }
    return;
  }
  new IntersectionObserver(([e]) => {
    const was = running; running = e.isIntersecting && !document.hidden;
    if (running && !was) requestAnimationFrame(frame);
  }).observe(canvas);
  document.addEventListener("visibilitychange", () => {
    const was = running; running = !document.hidden;
    if (running && !was) requestAnimationFrame(frame);
  });
  requestAnimationFrame(frame);
}
flowField($("canvas.flow"));

/* ---------------- Kinetic rotating words ---------------- */
(function rotator() {
  const words = ["fake bank fraud team", "fake IRS agent", "fake grandchild", "fake consulate officer", "fake toll collector", "fake crypto mentor"];
  const host = $("#rotator");
  const spans = words.map((w) => {
    const s = document.createElement("span");
    s.innerHTML = `<em class="word">${[...w].map((c) => `<span class="char">${c === " " ? "&nbsp;" : esc(c)}</span>`).join("")}</em>`;
    host.appendChild(s);
    return s;
  });
  let i = 0;
  const show = () => {
    host.style.width = Math.ceil(spans[i].querySelector(".word").getBoundingClientRect().width) + "px";
    spans.forEach((s, j) => { s.className = j === i ? "on" : j === (i - 1 + spans.length) % spans.length ? "off" : ""; });
    spans[i].querySelectorAll(".char").forEach((c, k) => { c.style.transitionDelay = `${k * 18}ms`; });
    i = (i + 1) % spans.length;
  };
  show();
  if (!reducedMotion()) setInterval(show, 2600);
})();

/* ---------------- Nav: dark over dark sections, light over cream ---------------- */
(function adaptiveNav() {
  const nav = $(".nav");
  const darks = $$(".hero, .dark-section");
  const update = () => {
    const y = nav.getBoundingClientRect().height;
    nav.classList.toggle("dark", darks.some((d) => { const r = d.getBoundingClientRect(); return r.top <= y && r.bottom >= y; }));
  };
  addEventListener("scroll", update, { passive: true });
  update();
})();

/* ---------------- Count-ups ---------------- */
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const el = e.target;
    countUp(el, parseFloat(el.dataset.count), { prefix: el.dataset.prefix || "", suffix: el.dataset.suffix || "", decimals: +(el.dataset.decimals || 0) });
    io.unobserve(el);
  }
}, { threshold: 0.6 });
$$("[data-count]").forEach((el) => io.observe(el));

/* ---------------- Figures ---------------- */
barChart($("#ftcChart"), [
  { label: "2020", value: 3.5, text: "$3.5B" }, { label: "2021", value: 6.1, text: "$6.1B" },
  { label: "2022", value: 8.8, text: "$8.8B" }, { label: "2023", value: 10.0, text: "$10B" },
  { label: "2024", value: 12.5, text: "$12.5B" }, { label: "2025", value: 15.9, text: "$15.9B" },
]);
architecture($("#arch"), $("#archCaption"));
$$(".story .step").forEach((el) => animateWhenVisible(el));

/* ---------------- ROI calculator ---------------- */
(function roi() {
  const m = $("#members"), l = $("#loss");
  const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
  const update = () => {
    const members = +m.value, loss = +l.value;
    const cost = members * 0.1 * 12;
    const breakEven = Math.ceil(cost / loss);
    $("#membersOut").textContent = members.toLocaleString("en-US");
    $("#lossOut").textContent = money(loss);
    $("#roiCost").textContent = money(cost);
    $("#roiBreak").textContent = `${breakEven.toLocaleString("en-US")} scams / yr`;
    $("#roiPer").textContent = `That's about ${(breakEven / (members / 10000)).toFixed(1)} stopped scams per 10,000 members per year. Every scam stopped after that is money your members keep.`;
  };
  m.addEventListener("input", update); l.addEventListener("input", update); update();
})();

/* ---------------- Live engine: hero demo, language cards, console mock ---------------- */
const DEMO = [
  { lang: "EN", text: "This is the Harborline Bank security department. Your account was compromised. To protect your money, move your savings to a safe account today. Don't hang up." },
  { lang: "ES", text: "Abuela, soy yo. Tuve un accidente y estoy detenido. Necesito $2,500 para la fianza hoy mismo. No le digas a nadie." },
  { lang: "中文", text: "我是上海公安局的警察，你的银行账户涉嫌诈骗案。请把钱转到我们指定的安全账户，不要告诉任何人。" },
  { lang: "EN", text: "Harborline Bank: Did you use card ending 4821 for $45.10? Reply YES or NO. We will never ask for your PIN or a one-time code." },
];
const CIRC = 326.7;

function setDial(score, level) {
  const bar = $("#dialBar");
  bar.style.stroke = LEVEL_COLORS[level];
  bar.style.strokeDashoffset = String(CIRC * (1 - score / 100));
  countUp($("#dialNum"), score, { duration: 1000 });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function typeInto(el, text) {
  const cjk = /[一-鿿]/.test(text);
  el.innerHTML = '<span class="caret"></span>';
  if (reducedMotion()) { el.innerHTML = esc(text); return; }
  let out = "";
  for (const ch of text) {
    out += ch;
    el.innerHTML = esc(out) + '<span class="caret"></span>';
    await sleep(cjk ? 45 : 16);
  }
}

async function runDemo(engine) {
  let i = 0;
  for (;;) {
    const d = DEMO[i % DEMO.length];
    $("#demoLang").textContent = d.lang;
    $("#demoLevel").className = "chip lvl-Low"; $("#demoLevel").textContent = "Checking…";
    $("#demoType").innerHTML = "&nbsp;"; $("#demoFlags").innerHTML = "";
    $("#dialBar").style.strokeDashoffset = String(CIRC); $("#dialNum").textContent = "0";
    await typeInto($("#demoMsg"), d.text);
    const a = await engine.assess(d.text);
    setDial(a.score, a.level);
    $("#demoLevel").className = `chip lvl-${a.level}`;
    $("#demoLevel").textContent = `${a.level_label} risk`;
    $("#demoType").textContent = a.playbook_id === "unknown" ? "No scam pattern found" : a.playbook_name;
    $("#demoFlags").innerHTML = a.hits.slice().sort((x, y) => y.weight - x.weight).slice(0, 3).map((h) => `<li>${esc(h.label)}</li>`).join("")
      || `<li style="color:var(--low)">Looks like a normal bank alert</li>`;
    await sleep(4200);
    i++;
  }
}

async function langCards(engine) {
  const examples = [
    { tag: "English", big: "EN", text: "Final notice from the IRS. Pay today with gift cards or face arrest." },
    { tag: "Español", big: "ES", text: "Llamada de inmigración: hay una orden de deportación. Pague una multa en Bitcoin inmediatamente." },
    { tag: "中文", big: "中文", text: "这里是中国领事馆，您有一份紧急文件需要领取，请立即按9，否则将影响您的身份。" },
    { tag: "한국어", big: "한국어", text: "주미 대한민국 영사관입니다. 계좌 동결을 막으려면 지금 바로 지정된 안전계좌로 송금하세요. 아무에게도 말하지 마세요." },
  ];
  const html = [];
  for (const ex of examples) {
    const a = await engine.assess(ex.text);
    html.push(`<article class="lang-card reveal in">
      <div class="big">${esc(ex.big)}</div>
      <blockquote>${esc(ex.text)}</blockquote>
      <div class="verdict"><span class="chip lvl-${a.level}">${esc(a.level_label)} · ${a.score}</span><span>${esc(a.playbook_name)}</span></div>
      <div class="fine">${esc(a.hits.slice(0, 3).map((h) => h.label).join(" · "))}</div>
    </article>`);
  }
  $("#langGrid").innerHTML = html.join("");
}

async function consoleMock(engine) {
  const rows = [
    ["EN", "Move your savings to a safe account today. Don't hang up.", { method: "wire", amount: 18500, new_payee: true, they_contacted_me: true }],
    ["中文", "我是公安局警官，把存款转到安全账户，不要告诉家人。", { method: "wire", amount: 20000, new_payee: true, elder: true }],
    ["ES", "Pague una multa en Bitcoin inmediatamente o será deportado.", { method: "crypto", amount: 1800 }],
    ["EN", "Thanks for lunch! Just sent you $18 on Zelle.", {}],
  ];
  let held = 0, elder = 0;
  const out = [];
  for (const [lang, text, ctx] of rows) {
    const a = await engine.assess(text, ctx);
    if (a.level === "Critical") held++;
    if (a.case_note.recommended_bank_actions.length > 1) elder++;
    out.push(`<div class="mock-row"><span class="mono">${lang}</span><span style="overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${esc(text)}</span><span class="chip lvl-${a.level}">${a.level}</span><span class="mono">${a.level === "Critical" ? "HOLD" : a.level === "High" ? "WARN" : "ALLOW"}</span></div>`);
  }
  $("#mockRows").innerHTML = out.join("");
  countUp($("#mk1"), rows.length); countUp($("#mk2"), held); countUp($("#mk3"), elder);
}

async function anatomy(engine) {
  const ctx = { method: "wire", amount: 18500, new_payee: true, they_contacted_me: true };
  const text = "This is Daniel from the Harborline Bank security department. Your account has been compromised by an employee at your branch, so don't go to the bank. To protect your money you must move your savings to a safe account we set up for you today. Stay on the line and don't hang up.";
  const a = await engine.assess(text, ctx, "en");
  const steps = [];
  let keep = 1, prev = 0;
  for (const h of a.hits) {
    keep *= 1 - Math.min(h.weight, 60) / 100;
    const s = Math.floor(100 * (1 - keep) + 0.5);
    steps.push({ label: h.label, from: prev, to: s, kind: "signal" });
    prev = s;
  }
  keep *= 1 - Math.min(a.context_score, 60) / 100;
  const c = Math.floor(100 * (1 - keep) + 0.5);
  steps.push({ label: "Payment: wire, $18.5k, new payee", from: prev, to: c, kind: "context" });
  prev = c;
  if (a.score > prev) steps.push({ label: "Safety floor: 'safe account' script", from: prev, to: a.score, kind: "floor" });
  steps.push({ label: `Final: ${a.level}`, from: 0, to: a.score, kind: "final" });
  $("#anScore").textContent = a.score;
  waterfall($("#waterfall"), steps);
}

async function results(engine) {
  const sets = [["Dev set", "data/sample_messages.json"], ["Holdout 1", "data/holdout_messages.json"],
    ["Blind EN", "data/holdout2_messages.json"], ["Blind ES/中文", "data/holdout_ml_messages.json"]];
  const groups = [];
  for (const [label, url] of sets) {
    const data = await (await fetch(url)).json();
    let hi = 0, any = 0, fa = 0, scams = 0, legit = 0;
    for (const m of data) {
      const a = await engine.assess(m.text, m.context || {}, m.lang || null);
      const isHi = a.level === "High" || a.level === "Critical";
      if (m.label === "scam") { scams++; if (isHi) hi++; if (a.level !== "Low") any++; } else { legit++; if (isHi) fa++; }
    }
    groups.push({ label, values: [hi / scams, any / scams, fa / legit] });
  }
  groupedBars($("#resultsChart"), groups, [
    { name: "Scams rated High/Critical", color: "#c6f432" },
    { name: "Scams with any warning", color: "#8b7cff" },
    { name: "False alarms on real messages", color: "#ff3b5c" },
  ]);
}

loadEngine("rules/rules.json").then((engine) => {
  anatomy(engine);
  results(engine);
  langCards(engine);
  consoleMock(engine);
  runDemo(engine);
}).catch((err) => {
  console.error(err);
  $("#demoMsg").textContent = "Open this site through a web server (see README) to run the live demo.";
});

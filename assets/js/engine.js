// PauseGuard browser engine — the same 9-agent pipeline as pauseguard/agents.py,
// driven by the same rules/rules.json. Runs in the browser (no server) and in Node
// (for the parity test). Keep this file in sync with the Python engine:
// `python -m pytest tests/test_parity.py` fails if the two ever disagree.

const LANGS = ["en", "es", "zh", "ko"];

export function tr(obj, lang) {
  if (obj && typeof obj === "object") return obj[lang] || obj.en || "";
  return obj ?? "";
}

function fmt(s, vars) {
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

export function redact(text) {
  return text.replace(/\d[\d\- ]{5,}\d/g, "[redacted]");
}

async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const buf = await globalThis.crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const now = () => (globalThis.performance ? performance.now() : Date.now());

export function createEngine(rules) {
  const cache = new Map();
  // "gis" = ignore case, dotAll, global. Without the "u" flag \b and \w are ASCII-only,
  // which is exactly how the Python engine compiles its patterns (re.ASCII).
  const rx = (p, global = true) => {
    const key = (global ? "g:" : "n:") + p;
    if (!cache.has(key)) cache.set(key, new RegExp(p, global ? "gis" : "is"));
    const r = cache.get(key);
    r.lastIndex = 0;
    return r;
  };
  const signals = rules.signals;
  const sigById = Object.fromEntries(signals.map((s) => [s.id, s]));
  const playbooks = rules.playbooks;
  const T = rules.text;

  const negated = (text, start) => rx(rules.negation, false).test(text.slice(Math.max(0, start - 60), start));

  function levelFor(score) {
    let current = "Low";
    for (const [name, floor] of rules.levels) if (score >= floor) current = name;
    return current;
  }

  function detectLanguage(text) {
    if (new RegExp(rules.detect.hangul).test(text)) return "ko";
    if (new RegExp(rules.detect.cjk).test(text)) return "zh";
    const words = text.toLowerCase().match(/[a-záéíóúñü]+/g) || [];
    const set = new Set(rules.detect.es_words);
    const hits = words.filter((w) => set.has(w)).length;
    return hits >= rules.detect.es_min ? "es" : "en";
  }

  function scanLinks(text, lang = "en") {
    const cfg = rules.link;
    const hits = [];
    for (const m of text.matchAll(rx(cfg.url_pattern))) {
      const url = m[0].replace(/[.,);]+$/, "");
      const low = url.toLowerCase();
      const reasons = [];
      if (cfg.shorteners.some((s) => low.includes(s))) reasons.push("shortener");
      const host = low.replace(/^https?:\/\//, "").split("/")[0];
      if (cfg.risky_tlds.some((t) => host.endsWith(t))) reasons.push("tld");
      const dashes = (host.match(/-/g) || []).length;
      if (dashes >= 2 || (dashes >= 1 && cfg.lookalike_words.some((w) => host.includes(w)))) reasons.push("lookalike");
      if (/^\d{1,3}(?:\.\d{1,3}){3}/.test(host)) reasons.push("ip");
      if (low.startsWith("http://")) reasons.push("http");
      if (reasons.length) {
        const sep = (lang === "zh" || lang === "ko") ? "；" : "; ";
        const why = tr(cfg.intro, lang) + " " + reasons.map((r) => tr(cfg.reasons[r], lang)).join(sep) + ". " + tr(cfg.outro, lang);
        hits.push({ signal_id: "suspicious_link", label: tr(cfg.label, lang), weight: reasons.length === 1 ? 20 : 28,
          why, evidence: url, span: [m.index, m.index + url.length], source: "rule" });
      }
    }
    return hits;
  }

  function scan(text, lang = "en") {
    const hits = [];
    for (const sig of signals) {
      let found = null;
      for (const p of sig.patterns) {
        for (const m of text.matchAll(rx(p))) {
          if (sig.negatable && negated(text, m.index)) continue;
          found = m;
          break;
        }
        if (found) break;
      }
      if (found) {
        hits.push({ signal_id: sig.id, label: tr(sig.label, lang), weight: sig.weight, why: tr(sig.why, lang),
          evidence: found[0], span: [found.index, found.index + found[0].length], source: "rule" });
      }
    }
    return hits.concat(scanLinks(text, lang));
  }

  function allSpans(text) {
    const spans = [];
    for (const sig of signals) {
      for (const p of sig.patterns) {
        for (const m of text.matchAll(rx(p))) {
          if (sig.negatable && negated(text, m.index)) continue;
          const len = m[0].length;
          if (len > 0 && len <= 120) spans.push([m.index, m.index + len]);
        }
      }
    }
    for (const h of scanLinks(text)) spans.push(h.span);
    spans.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const merged = [];
    for (const [s, e] of spans) {
      if (merged.length && s <= merged[merged.length - 1][1]) merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], e);
      else merged.push([s, e]);
    }
    return merged;
  }

  // ---------------------------------------------------------------- agents
  async function signalAgent(text, lang, llm) {
    const hits = scan(text, lang);
    let graniteType = null;
    let used = false;
    if (llm && llm.available && text.trim()) {
      const types = playbooks.map((p) => p.id).concat(["unknown"]);
      const data = await llm.chatJson(
        "You are a bank fraud analyst. Classify scam red flags in messages written in any language. Reply with JSON only.",
        "Allowed flag ids: " + Object.keys(sigById).sort().join(", ") + "\nAllowed scam types: " + types.join(", ") +
          '\nReturn {"flags": [flag ids present], "scam_type": "<one type>"}.\n' +
          "Only include a flag if the message clearly shows it.\n\nMESSAGE:\n" + text.slice(0, 3000)
      );
      if (data) {
        used = true;
        const have = new Set(hits.map((h) => h.signal_id));
        for (const fid of Array.isArray(data.flags) ? data.flags : []) {
          if (sigById[fid] && !have.has(fid)) {
            const s = sigById[fid];
            hits.push({ signal_id: fid, label: tr(s.label, lang), weight: Math.max(5, Math.floor(s.weight / 2)),
              why: tr(s.why, lang), evidence: "IBM Granite", span: null, source: "granite" });
            have.add(fid);
          }
        }
        if (types.includes(data.scam_type) && data.scam_type !== "unknown") graniteType = data.scam_type;
      }
    }
    return { hits, graniteType, used };
  }

  function contextAgent(ctx, lang) {
    const c = rules.context;
    const n = c.notes;
    let pts = 0;
    const notes = [];
    const m = c.methods[ctx.method] || { points: 0, label: { en: ctx.method } };
    if (m.points) {
      pts += m.points;
      notes.push(fmt(tr(n.method, lang), { label: tr(m.label, lang), p: m.points }));
    }
    if (ctx.new_payee) { pts += c.new_payee; notes.push(tr(n.new_payee, lang)); }
    if (ctx.they_contacted_me) { pts += c.inbound; notes.push(tr(n.inbound, lang)); }
    if (ctx.amount >= c.amount_high) { pts += c.amount_high_points; notes.push(tr(n.amount_high, lang)); }
    else if (ctx.amount >= c.amount_mid) { pts += c.amount_mid_points; notes.push(tr(n.amount_mid, lang)); }
    return { pts, notes };
  }

  function riskAgent(hits, contextPts, ctx) {
    const c = rules.context;
    const ids = new Set(hits.map((h) => h.signal_id));
    let keep = 1.0;
    for (const h of hits) keep *= 1 - Math.min(h.weight, 60) / 100;
    keep *= 1 - Math.min(contextPts, 60) / 100;
    let score = Math.floor(100 * (1 - keep) + 0.5);
    const payAsk = c.pay_ask_signals.some((s) => ids.has(s)) || c.pay_ask_methods.includes(ctx.method);
    const reasons = [];
    for (const f of rules.floors) {
      let ok = f.all.every((s) => ids.has(s)) && f.any.every((g) => g.some((s) => ids.has(s)));
      if (f.pay_ask) ok = ok && payAsk;
      if (f.shared) ok = ok && ctx.already_shared.length > 0;
      if (!f.all.length && !f.any.length && !f.pay_ask && !f.shared) ok = false;
      if (ok && score < f.value) { score = f.value; reasons.push(f.why); }
    }
    return { score: Math.min(score, 99), reasons };
  }

  function typologyAgent(text, hits, graniteType) {
    if (!hits.length) return rules.unknown;
    const cfg = rules.typology;
    const low = text.toLowerCase();
    const ids = new Set(hits.map((h) => h.signal_id));
    let best = rules.unknown;
    let bestScore = 0;
    for (const pb of playbooks) {
      const s = pb.keywords.filter((k) => low.includes(k)).length +
        cfg.entity_weight * pb.entities.filter((e) => low.includes(e)).length +
        cfg.boost_weight * pb.signal_boost.filter((b) => ids.has(b)).length;
      if (s > bestScore) { best = pb; bestScore = s; }
    }
    if (graniteType && bestScore < cfg.granite_override_below) return playbooks.find((p) => p.id === graniteType) || rules.unknown;
    return bestScore >= cfg.min_score ? best : rules.unknown;
  }

  function coachTemplate(level, pb, hits, lang) {
    if (level === "Low" && !hits.length) return tr(T.coach_none, lang);
    const top = [...hits].sort((a, b) => b.weight - a.weight).slice(0, 3);
    const sep = (lang === "zh" || lang === "ko") ? "：" : ":";
    const reasons = top.map((h) => `- **${h.label}${sep}** ${h.why}`).join("\n");
    const intro = tr(T.coach_intro[level], lang);
    let kind = "";
    if (pb.id !== "unknown") {
      const name = (lang === "zh" || lang === "ko") ? tr(pb.name, lang) : tr(pb.name, lang).toLowerCase();
      kind = fmt(tr(T.coach_kind, lang), { name, what: tr(pb.what_it_is, lang) });
    }
    return `${intro}${kind}\n\n${reasons}\n\n${tr(T.next_step, lang)} ${tr(pb.verify, lang)}`;
  }

  async function coachAgent(score, level, pb, hits, lang, llm) {
    const base = coachTemplate(level, pb, hits, lang);
    if (!llm || !llm.available || !hits.length) return { text: base, used: false };
    const language = tr(T.granite_lang, lang);
    const facts = { risk_score: score, risk_level: level, scam_type: tr(pb.name, "en"),
      red_flags: hits.slice(0, 6).map((h) => ({ flag: h.label, evidence: h.evidence.slice(0, 80) })),
      safest_next_step: tr(pb.verify, lang) };
    const out = await llm.chat(
      "You are PauseGuard, a calm, kind bank safety coach. Write for a stressed customer at a " +
        `6th-grade reading level, in ${language}. Use ONLY the facts given. Maximum 4 short sentences. ` +
        "Do not include any links or phone numbers. If risk_level is High or Critical, clearly say " +
        "not to pay or share anything. End with the safest next step.",
      JSON.stringify(facts), 260
    );
    if (!out || out.length < 20 || out.toLowerCase().includes("http") || /\d{3}[-.\s]\d{3}[-.\s]\d{4}/.test(out)) {
      return { text: base, used: false };
    }
    if ((level === "High" || level === "Critical") &&
        /\b(?:is|looks|seems) (?:safe|legit|legitimate)\b|es seguro|parece seguro|是安全的|很安全/i.test(out)) {
      return { text: base, used: false }; // guardrail: the model may never downplay a high-risk case
    }
    return { text: out, used: true };
  }

  function actionAgent(level, pb, hits, ctx, lang) {
    const A = T.actions;
    const ids = new Set(hits.map((h) => h.signal_id));
    const shared = new Set(ctx.already_shared);
    const acts = [];
    const add = (key, urgent = null, detail = null) => {
      const spec = A[key];
      const u = urgent === null ? spec.urgent : urgent;
      acts.push({ key, title: tr(spec.title, lang), detail: detail !== null ? detail : tr(spec.detail, lang), urgent: Boolean(u) });
    };
    if (shared.has("money")) add("money");
    if (["code", "password", "card"].some((k) => shared.has(k))) add("lock");
    if (shared.has("ssn")) add("identity");
    if (shared.has("remote")) add("device");
    if (level === "High" || level === "Critical") {
      add("stop", shared.size === 0);
      add("verify", null, tr(pb.verify, lang));
      if (pb.id === "family_emergency" || ids.has("secrecy")) add("tell");
    } else if (level === "Medium") {
      add("pause", null, tr(A.pause.detail, lang) + tr(pb.verify, lang));
    } else {
      add("alert");
    }
    if (level !== "Low") {
      add("ftc");
      if (ids.has("suspicious_link") || pb.id === "delivery_toll") add("spam_text");
      if (["investment_romance", "tech_support"].includes(pb.id) || ids.has("crypto")) add("ic3");
      if (pb.id === "investment_romance" || ids.has("crypto")) add("dfpi");
    }
    return acts;
  }

  function guardianAgent(level, pb, hits, ctx, lang) {
    if (level !== "High" && level !== "Critical") return null;
    const top = [...hits].sort((a, b) => b.weight - a.weight).slice(0, 2).map((h) => ((lang === "zh" || lang === "ko") ? h.label : h.label.toLowerCase()));
    const moneyIds = ["gift_card", "crypto", "p2p_wire", "safe_account", "overpayment", "upfront_fee"];
    const askKey = ctx.method !== "none" || hits.some((h) => moneyIds.includes(h.signal_id)) ? "money" : "info";
    const pbName = (lang === "zh" || lang === "ko") ? tr(pb.name, lang) : tr(pb.name, lang).toLowerCase();
    const lvl = tr(T.levels[level], lang);
    return fmt(tr(T.trusted, lang), { ask: tr(T.ask[askKey], lang), level: (lang === "zh" || lang === "ko") ? lvl : lvl.toUpperCase(),
      pb: pbName, reasons: top.join(tr(T.joiner, lang)) });
  }

  async function caseAgent(text, score, level, pb, hits, ctx, lang) {
    const actions = [T.bank_action[level]];
    if (ctx.elder && (level === "High" || level === "Critical")) actions.push(T.elder_flag);
    const hash = await sha256Hex(text);
    return {
      case_id: "PG-" + hash.slice(0, 10).toUpperCase(),
      created_utc: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
      risk_score: score, risk_level: level, language: lang, typology: tr(pb.name, "en"),
      signals: hits.map((h) => h.signal_id),
      payment_context: { method: ctx.method, amount: ctx.amount, new_payee: ctx.new_payee,
        inbound_contact: ctx.they_contacted_me, already_shared: ctx.already_shared, member_65_plus: ctx.elder },
      recommended_bank_actions: actions,
      message_excerpt_redacted: redact(text.slice(0, 200)),
    };
  }

  // ---------------------------------------------------------------- orchestrator
  async function assess(text, ctxIn = {}, langIn = null, llm = null) {
    const ctx = { method: "none", amount: 0, new_payee: false, they_contacted_me: false, already_shared: [], elder: false, ...ctxIn };
    const clean = (text || "").trim();
    const lang = LANGS.includes(langIn) ? langIn : detectLanguage(clean);
    const trace = [];
    let graniteUsed = false;
    const step = (agent, action, outcome, t0, g = false, skipped = false) =>
      trace.push({ agent, action, outcome, ms: Math.round((now() - t0) * 10) / 10, used_granite: g, skipped });

    let t = now();
    const nLinks = (clean.match(/https?:\/\/|www\./gi) || []).length;
    step("Intake Agent", "Normalize message + detect language", `${clean.length} chars, ${nLinks} link(s), language: ${lang}`, t);

    t = now();
    const sig = await signalAgent(clean, lang, llm);
    const hits = sig.hits;
    graniteUsed ||= sig.used;
    const nG = hits.filter((h) => h.source === "granite").length;
    step("Signal Agent", "Scan 15 multilingual red-flag rules + link check" + (sig.used ? " + Granite review" : ""),
      `${hits.length} red flag(s)` + (nG ? ` (${nG} added by Granite)` : ""), t, sig.used);

    t = now();
    const c = contextAgent(ctx, lang);
    step("Transaction Context Agent", "Score payment context", `+${c.pts} context points`, t);

    t = now();
    const r = riskAgent(hits, c.pts, ctx);
    const level = levelFor(r.score);
    step("Risk Agent", "Combine signals + apply safety floors",
      `${r.score}/100 → ${level}` + (r.reasons.length ? `; floor: ${r.reasons[r.reasons.length - 1]}` : ""), t);

    t = now();
    const pb = typologyAgent(clean, hits, sig.graniteType);
    step("Typology Agent", "Match scam playbook", tr(pb.name, "en"), t, Boolean(sig.graniteType));

    t = now();
    const coach = await coachAgent(r.score, level, pb, hits, lang, llm);
    graniteUsed ||= coach.used;
    step("Coach Agent", "Explain in plain language", coach.used ? "Granite explanation" : "Template explanation", t, coach.used);

    t = now();
    const actions = actionAgent(level, pb, hits, ctx, lang);
    step("Action Agent", "Build next-step plan", `${actions.length} step(s), ${actions.filter((a) => a.urgent).length} urgent`, t);

    t = now();
    const msg = guardianAgent(level, pb, hits, ctx, lang);
    step("Trusted Circle Agent", "Draft message to a trusted person", msg ? "Draft ready" : "Skipped (risk below High)", t, false, !msg);

    t = now();
    const caseNote = await caseAgent(clean, r.score, level, pb, hits, ctx, lang);
    step("Case Agent", "Create redacted case note for bank fraud team",
      "Bank action: " + caseNote.recommended_bank_actions[0].split(";")[0], t);

    return {
      score: r.score, level, level_label: tr(T.levels[level], lang), lang, playbook_id: pb.id, context_score: c.pts,
      playbook_name: tr(pb.name, lang), hits, context_points: c.notes, explanation: coach.text, actions,
      trusted_message: msg, case_note: caseNote, trace, floor_reasons: r.reasons, granite_used: graniteUsed,
      backend_label: llm && llm.available ? llm.label : "Rules mode",
    };
  }

  return { assess, scan, allSpans, detectLanguage, levelFor, rules };
}

export async function loadEngine(url = "rules/rules.json") {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Could not load rules: " + res.status);
  return createEngine(await res.json());
}

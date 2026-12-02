"""PauseGuard — Streamlit web app.

Run locally:   streamlit run app.py
"""

from __future__ import annotations

import html
import json
from pathlib import Path

import pandas as pd
import streamlit as st

from pauseguard import GraniteClient, Orchestrator, PaymentContext
from pauseguard.agents import PAYMENT_METHODS, SHARED_OPTIONS
from pauseguard.evaluate import DATASETS, run as run_eval
from pauseguard.signals import all_spans

ROOT = Path(__file__).resolve().parent
SAMPLES = json.loads((ROOT / "data" / "sample_messages.json").read_text(encoding="utf-8"))
LEVEL_COLORS = {"Low": "#1f7a4d", "Medium": "#a16207", "High": "#c2410c", "Critical": "#b91c1c"}
LEVEL_ICONS = {"Low": "✅", "Medium": "⚠️", "High": "🛑", "Critical": "🚨"}

st.set_page_config(page_title="PauseGuard — Scam Interceptor", page_icon="🛑", layout="wide")

st.markdown(
    """
    <style>
      .pg-card {border-radius: 14px; padding: 18px 22px; color: white; margin-bottom: 8px;}
      .pg-card h2 {margin: 0; color: white; font-size: 1.6rem;}
      .pg-card p {margin: 4px 0 0 0; font-size: 1.02rem; opacity: .95;}
      .pg-msg {background: #f6f7f9; border: 1px solid #e3e6ea; border-radius: 10px; padding: 14px 16px;
               line-height: 1.6; white-space: pre-wrap; color: #1f2328;}
      .pg-msg mark {background: #ffd8a8; padding: 1px 2px; border-radius: 3px;}
      .pg-badge {display:inline-block; padding: 2px 8px; border-radius: 999px; font-size: .75rem;
                 background:#eef2ff; color:#3730a3; margin-left:6px;}
    </style>
    """,
    unsafe_allow_html=True,
)


@st.cache_resource(show_spinner=False)
def get_orchestrator() -> Orchestrator:
    return Orchestrator(GraniteClient())


def load_sample() -> None:
    title = st.session_state.get("sample_pick")
    for s in SAMPLES:
        if f"{s['id']} · {s['title']}" == title:
            c = s.get("context", {})
            st.session_state["msg"] = s["text"]
            st.session_state["method"] = c.get("method", "none")
            st.session_state["amount"] = float(c.get("amount", 0))
            st.session_state["new_payee"] = bool(c.get("new_payee", False))
            st.session_state["inbound"] = bool(c.get("they_contacted_me", False))
            st.session_state["shared"] = []
            st.session_state.pop("result", None)


def highlight(text: str) -> str:
    out, last = [], 0
    for s, e in all_spans(text):
        out.append(html.escape(text[last:s]))
        out.append(f"<mark>{html.escape(text[s:e])}</mark>")
        last = e
    out.append(html.escape(text[last:]))
    return "".join(out)


orch = get_orchestrator()

# ------------------------------------------------------------------ sidebar
with st.sidebar:
    st.markdown("### 🛑 PauseGuard")
    st.caption("Pause. Check. Protect.")
    if orch.llm.available:
        st.success(f"🧠 {orch.llm.label}")
    else:
        st.info("🧩 " + orch.llm.label + "\n\nAll 9 agents still run. Connect IBM Granite (Ollama or "
                "watsonx.ai) for AI-written explanations and extra red-flag review.")
    if st.button("Re-check model connection"):
        get_orchestrator.clear()
        st.rerun()
    st.divider()
    st.markdown("**Try a sample message**")
    st.selectbox(
        "Sample", [f"{s['id']} · {s['title']}" for s in SAMPLES], index=None,
        placeholder="Choose a scam or real message…", key="sample_pick", on_change=load_sample,
        label_visibility="collapsed",
    )
    st.caption("All samples are synthetic, written by our team. No real customer data.")
    st.divider()
    st.caption("Team: Shazan Ansar Mohammed · Saina Zardosht\n\nIBM SkillsBuild AI Experiential Learning Lab · "
               "Banking & Financial Services challenge")

# ------------------------------------------------------------------ header
st.title("🛑 PauseGuard")
st.markdown("##### An agentic AI scam interceptor that steps in *before* a customer sends money.")

tab_check, tab_bank, tab_how = st.tabs(["🛡️ Check a message", "🏦 Bank fraud-ops view", "⚙️ How it works"])

# ------------------------------------------------------------------ tab 1
with tab_check:
    left, right = st.columns([1.05, 1], gap="large")
    with left:
        st.text_area(
            "Paste the text, email, chat, or what the caller said",
            key="msg", height=170,
            placeholder="e.g. 'This is your bank's fraud team. Read me the code we just sent to stop the charge…'",
        )
        with st.expander("💳 About the payment (optional — makes the check smarter)"):
            c1, c2 = st.columns(2)
            c1.selectbox("How are they asking you to pay?", list(PAYMENT_METHODS),
                         format_func=lambda k: PAYMENT_METHODS[k][0], key="method")
            c2.number_input("Amount (USD)", min_value=0.0, step=50.0, key="amount")
            c1.checkbox("This is a new payee", key="new_payee")
            c2.checkbox("They contacted me first", key="inbound")
            st.multiselect("Have you already shared or done any of these?", list(SHARED_OPTIONS),
                           format_func=lambda k: SHARED_OPTIONS[k], key="shared")
        go = st.button("⏸️  Pause & Check", type="primary")

    if go:
        text = st.session_state.get("msg", "").strip()
        if not text:
            st.warning("Paste a message first, or pick a sample from the left sidebar.")
        else:
            ctx = PaymentContext(
                method=st.session_state.get("method", "none"),
                amount=float(st.session_state.get("amount", 0) or 0),
                new_payee=st.session_state.get("new_payee", False),
                they_contacted_me=st.session_state.get("inbound", False),
                already_shared=list(st.session_state.get("shared", [])),
            )
            with st.spinner("Agents are checking the message…"):
                st.session_state["result"] = orch.assess(text, ctx)
                st.session_state["result_text"] = text

    res = st.session_state.get("result")
    with right:
        if not res:
            st.markdown("#### How it works in 3 seconds")
            st.markdown(
                "1. **Paste** a suspicious text, email, or call script.\n"
                "2. **Nine AI agents** look for scam tactics, weigh your payment details, and match known scam playbooks.\n"
                "3. **Get** a clear verdict, a step-by-step safety plan, and a message to a trusted person — "
                "plus a redacted case note your bank can act on."
            )
            st.caption("Tip: pick a sample in the sidebar, then press **Pause & Check**.")
        else:
            color = LEVEL_COLORS[res.level]
            st.markdown(
                f"<div class='pg-card' style='background:{color}'>"
                f"<h2>{LEVEL_ICONS[res.level]} {res.level} risk · {res.score}/100</h2>"
                f"<p>{html.escape(res.playbook_name)}</p></div>",
                unsafe_allow_html=True,
            )
            st.progress(res.score / 100)
            m1, m2, m3 = st.columns(3)
            m1.metric("Red flags", len(res.hits))
            m2.metric("Urgent steps", sum(a["urgent"] for a in res.actions))
            m3.metric("IBM Granite", "Used" if res.granite_used else "Offline")
            st.markdown("**What PauseGuard thinks**")
            st.write(res.explanation)

    if res:
        st.divider()
        a, b = st.columns([1.05, 1], gap="large")
        with a:
            st.markdown("#### 🔎 Red flags found")
            st.markdown(f"<div class='pg-msg'>{highlight(st.session_state.get('result_text', ''))}</div>",
                        unsafe_allow_html=True)
            st.write("")
            if not res.hits:
                st.caption("No scam tactics detected in the wording.")
            for h in sorted(res.hits, key=lambda x: -x.weight):
                badge = "<span class='pg-badge'>Granite</span>" if h.source == "granite" else ""
                st.markdown(f"**{html.escape(h.label)}** {badge} — _“{html.escape(h.evidence[:90])}”_  \n"
                            f"{html.escape(h.why)}", unsafe_allow_html=True)
            if res.context_points:
                st.markdown("**Payment context:** " + " · ".join(res.context_points))
        with b:
            st.markdown("#### ✅ Your safety plan")
            for i, act in enumerate(sorted(res.actions, key=lambda x: not x["urgent"]), 1):
                icon = "🔴" if act["urgent"] else "🔵"
                st.markdown(f"{icon} **{i}. {act['title']}**  \n{act['detail']}")
            if res.trusted_message:
                st.markdown("#### 💬 Ask someone you trust")
                st.caption("Copy this and send it to a family member or friend before you do anything:")
                st.code(res.trusted_message, language=None, wrap_lines=True)

        st.divider()
        c, d = st.columns([1.05, 1], gap="large")
        with c:
            st.markdown("#### 🤖 Agent trace")
            st.caption("Every step is logged, so a bank can audit why a decision was made.")
            st.dataframe(
                pd.DataFrame([{
                    "Agent": t.agent, "What it did": t.outcome, "Granite": "✓" if t.used_granite else "",
                } for t in res.trace]),
                hide_index=True,
                column_config={"Agent": st.column_config.TextColumn(width="small"),
                               "What it did": st.column_config.TextColumn(width="large"),
                               "Granite": st.column_config.TextColumn(width="small")},
            )
        with d:
            st.markdown("#### 🏦 Case note for the bank's fraud team")
            st.caption("Account and phone numbers are redacted automatically.")
            st.json(res.case_note, expanded=True)
            st.download_button("Download case note (JSON)", json.dumps(res.case_note, indent=2),
                               file_name=f"{res.case_note['case_id']}.json", mime="application/json")

# ------------------------------------------------------------------ tab 2
with tab_bank:
    st.markdown("#### How well does PauseGuard catch scams?")
    st.caption(
        "Measured on our synthetic test sets. **dev** = used while building the rules. "
        "**holdout1** = first unseen test; its misses taught us new rules. "
        "**holdout2** = written before those fixes and never tuned on — the honest score. "
        "Numbers below are for rules-only mode; Granite review adds coverage on top."
    )
    pick = st.radio("Dataset", list(DATASETS), index=2, horizontal=True)
    ev = run_eval(pick)
    k1, k2, k3, k4 = st.columns(4)
    k1.metric("Scams rated High/Critical", f"{ev['recall_high']:.0%}")
    k2.metric("Scams with any warning", f"{ev['recall_any_warning']:.0%}")
    k3.metric("Precision", f"{ev['precision_high']:.0%}")
    k4.metric("False alarms on real messages", f"{ev['false_alarm_rate']:.0%}")
    df = pd.DataFrame(ev["rows"])
    g1, g2 = st.columns(2)
    with g1:
        st.markdown("**Risk level by true label**")
        order = ["Low", "Medium", "High", "Critical"]
        counts = df.groupby(["level", "label"]).size().unstack(fill_value=0).reindex(order, fill_value=0)
        counts.index = [f"{i + 1}. {lvl}" for i, lvl in enumerate(counts.index)]  # keep risk order on the axis
        st.bar_chart(counts, stack=False)
    with g2:
        st.markdown("**Scam types detected**")
        st.bar_chart(df[df["label"] == "scam"]["typology"].value_counts())
    st.dataframe(df, hide_index=True)
    st.info("**Bank playbook:** Critical → hold payment and call the customer · High → full-screen warning + "
            "optional 24-hour delay · Medium → education card · Low → allow.")

# ------------------------------------------------------------------ tab 3
with tab_how:
    st.markdown("#### Nine cooperating agents, one decision you can trust")
    st.graphviz_chart(
        """
        digraph G {
          rankdir=LR; node [shape=box, style="rounded,filled", fillcolor="#eef2ff", color="#6366f1",
          fontname="Helvetica", fontsize=11]; edge [color="#64748b"];
          U [label="Customer message\\n+ payment details", fillcolor="#fff7ed", color="#f97316"];
          O [label="Orchestrator\\n(plans + audits)", fillcolor="#e0f2fe", color="#0284c7"];
          I [label="Intake"]; S [label="Signal\\n15 rules + link check\\n+ Granite review"];
          C [label="Transaction\\nContext"]; R [label="Risk\\nscore + safety floors"];
          T [label="Typology\\n8 scam playbooks"]; K [label="Coach\\nGranite explanation"];
          A [label="Action\\nsafety plan"]; G [label="Trusted Circle\\n(High+ only)"];
          N [label="Case\\nredacted note"]; B [label="Bank fraud team", fillcolor="#ecfdf5", color="#059669"];
          U -> O -> I -> S -> C -> R -> T -> K -> A -> G -> N -> B;
        }
        """
    )
    st.markdown(
        """
**Guardrails we designed in**
- **AI can escalate, never de-escalate.** Granite can add red flags and write the explanation, but the
  deterministic Risk Agent sets the minimum score. A model mistake can't turn a scam into "safe".
- **Safety floors.** Known scam scripts ("safe account", gift cards + agency, secrecy + payment) always
  score High or Critical.
- **Explainable.** Every flag shows the exact words that triggered it.
- **Privacy.** Long numbers are redacted before anything is logged; no data is stored.
- **Works offline.** If no model is connected, all agents still run in rules mode.

**Tech:** Python · Streamlit · IBM Granite 4.1 (local via Ollama) or Granite on IBM watsonx.ai ·
built with IBM Bob IDE · pytest.
        """
    )

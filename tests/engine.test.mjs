// Browser-engine tests. Run with:  node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createEngine } from "../assets/js/engine.js";

const rules = JSON.parse(readFileSync(new URL("../rules/rules.json", import.meta.url), "utf8"));
const engine = createEngine(rules);
const SCAM = "IRS final notice: there is a warrant for your arrest. Pay today with Google Play gift cards.";

class FakeGranite {
  constructor({ flags = [], type = null, explanation = "" } = {}) {
    this.available = true; this.label = "Fake Granite"; this.flags = flags; this.type = type; this.explanation = explanation;
  }
  async chatJson() { return { flags: this.flags, scam_type: this.type }; }
  async chat() { return this.explanation; }
}

test("safe-account script is Critical in every language", async () => {
  for (const text of [
    "Move your savings to a safe account today.",
    "Transfiera sus ahorros a una cuenta segura hoy.",
    "请把钱转到安全账户。",
  ]) {
    const a = await engine.assess(text);
    assert.equal(a.level, "Critical", text);
  }
});

test("Granite can never call a scam safe", async () => {
  const a = await engine.assess(SCAM, {}, null, new FakeGranite({ explanation: "Good news, this message is safe and you can pay." }));
  assert.equal(a.level, "Critical");
  assert.ok(!a.explanation.includes("you can pay"));
});

test("Granite explanation with a link is rejected", async () => {
  const a = await engine.assess(SCAM, {}, null, new FakeGranite({ explanation: "Visit http://evil.example to verify your account now." }));
  assert.ok(!a.explanation.includes("http"));
});

test("Granite may only add flags from the fixed list and only raise the score", async () => {
  const msg = "Hello, I have an exciting opportunity for you.";
  const base = await engine.assess(msg);
  const g = await engine.assess(msg, {}, null, new FakeGranite({ flags: ["too_good", "made_up"] }));
  assert.deepEqual(g.hits.filter((h) => h.source === "granite").map((h) => h.signal_id), ["too_good"]);
  assert.ok(g.score >= base.score);
});

test("case note redacts long numbers", async () => {
  const a = await engine.assess("Card 4111 1111 1111 1111 locked, call 888-555-0199 and verify your account.");
  assert.ok(!a.case_note.message_excerpt_redacted.includes("4111"));
});

test("trace lists all nine agents in order", async () => {
  const a = await engine.assess(SCAM);
  assert.deepEqual(a.trace.map((s) => s.agent), ["Intake Agent", "Signal Agent", "Transaction Context Agent", "Risk Agent",
    "Typology Agent", "Coach Agent", "Action Agent", "Trusted Circle Agent", "Case Agent"]);
});

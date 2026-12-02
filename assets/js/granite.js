// IBM Granite client for the browser.
// Talks to IBM Granite running locally through Ollama (default model granite4.1:3b).
// Every call has a timeout and returns null on failure, so the app falls back to
// rules mode and never breaks.

const STORE = "pauseguard.granite";

export function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || "{}");
    return { url: s.url || "http://localhost:11434", model: s.model || "granite4.1:3b", enabled: s.enabled !== false };
  } catch {
    return { url: "http://localhost:11434", model: "granite4.1:3b", enabled: true };
  }
}

export function saveSettings(s) {
  try { localStorage.setItem(STORE, JSON.stringify(s)); } catch { /* storage unavailable */ }
}

async function fetchWithTimeout(url, opts = {}, ms = 1500) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } finally {
    clearTimeout(id);
  }
}

export class GraniteClient {
  constructor(settings = loadSettings()) {
    this.settings = settings;
    this.available = false;
    this.label = "Rules mode";
  }

  async detect() {
    this.available = false;
    this.label = "Rules mode";
    if (!this.settings.enabled) return false;
    try {
      const r = await fetchWithTimeout(`${this.settings.url}/api/tags`, {}, 1500);
      const names = ((await r.json()).models || []).map((m) => m.name || "");
      const base = this.settings.model.split(":")[0];
      const match = names.find((n) => n === this.settings.model || n.startsWith(base));
      if (match) {
        this.settings.model = match;
        this.available = true;
        this.label = `IBM Granite · ${match}`;
      }
    } catch {
      /* Ollama not running or blocked: stay in rules mode */
    }
    return this.available;
  }

  async chat(system, user, maxTokens = 400, json = false) {
    if (!this.available) return null;
    try {
      const body = {
        model: this.settings.model,
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
        stream: false,
        options: { temperature: 0.1, num_predict: maxTokens },
      };
      if (json) body.format = "json";
      const r = await fetchWithTimeout(`${this.settings.url}/api/chat`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      }, 90000);
      if (!r.ok) return null;
      return ((await r.json()).message?.content || "").trim() || null;
    } catch {
      return null;
    }
  }

  async chatJson(system, user) {
    const text = await this.chat(system, user, 300, true);
    if (!text) return null;
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try { return JSON.parse(m[0]); } catch { return null; }
  }
}

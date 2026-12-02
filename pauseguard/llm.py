"""IBM Granite client.

Backends, picked automatically in this order:
  1. IBM watsonx.ai  (set WATSONX_APIKEY, WATSONX_PROJECT_ID, optional WATSONX_URL / WATSONX_MODEL_ID)
  2. Granite running locally through Ollama  (default model: granite4.1:3b)
  3. Offline mode    (no LLM; the deterministic agents still produce a full result)

Every call has a timeout and falls back safely, so the app never breaks
because a model is unavailable.
"""

from __future__ import annotations

import json
import os
import re
import time
from typing import Any, Dict, List, Optional

import requests

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "granite4.1:3b")
WATSONX_URL = os.getenv("WATSONX_URL", "https://us-south.ml.cloud.ibm.com")
WATSONX_MODEL_ID = os.getenv("WATSONX_MODEL_ID", "ibm/granite-3-3-8b-instruct")


def _secret(name: str) -> Optional[str]:
    """Read from env, or from Streamlit secrets when deployed."""
    val = os.getenv(name)
    if val:
        return val
    try:
        import streamlit as st  # noqa: WPS433

        return st.secrets.get(name)  # type: ignore[attr-defined]
    except Exception:
        return None


class GraniteClient:
    def __init__(self, force_offline: bool = False) -> None:
        self.backend = "offline"
        self.model = "none"
        self._token: Optional[str] = None
        self._token_exp = 0.0
        if force_offline or os.getenv("PAUSEGUARD_OFFLINE") == "1":
            return
        if _secret("WATSONX_APIKEY") and _secret("WATSONX_PROJECT_ID"):
            self.backend, self.model = "watsonx", WATSONX_MODEL_ID
        elif self._ollama_ready():
            self.backend, self.model = "ollama", OLLAMA_MODEL

    @property
    def available(self) -> bool:
        return self.backend != "offline"

    @property
    def label(self) -> str:
        return {
            "watsonx": f"IBM Granite on watsonx.ai ({self.model})",
            "ollama": f"IBM Granite via Ollama ({self.model})",
        }.get(self.backend, "Offline rules mode (no LLM connected)")

    # ---------- backends ----------
    @staticmethod
    def _ollama_ready() -> bool:
        try:
            r = requests.get(f"{OLLAMA_URL}/api/tags", timeout=0.8)
            names = [m.get("name", "") for m in r.json().get("models", [])]
            base = OLLAMA_MODEL.split(":")[0]
            return any(n == OLLAMA_MODEL or n.startswith(base) for n in names)
        except Exception:
            return False

    def _watsonx_token(self) -> str:
        if self._token and time.time() < self._token_exp - 60:
            return self._token
        r = requests.post(
            "https://iam.cloud.ibm.com/identity/token",
            data={"grant_type": "urn:ibm:params:oauth:grant-type:apikey", "apikey": _secret("WATSONX_APIKEY")},
            headers={"Content-Type": "application/x-www-form-urlencoded"},
            timeout=15,
        )
        r.raise_for_status()
        body = r.json()
        self._token = body["access_token"]
        self._token_exp = time.time() + int(body.get("expires_in", 3600))
        return self._token

    def chat(self, system: str, user: str, json_mode: bool = False, max_tokens: int = 400) -> Optional[str]:
        """Return model text, or None on any failure (caller falls back)."""
        messages: List[Dict[str, str]] = [{"role": "system", "content": system}, {"role": "user", "content": user}]
        try:
            if self.backend == "ollama":
                payload: Dict[str, Any] = {
                    "model": self.model, "messages": messages, "stream": False,
                    "options": {"temperature": 0.1, "num_predict": max_tokens},
                }
                if json_mode:
                    payload["format"] = "json"
                r = requests.post(f"{OLLAMA_URL}/api/chat", json=payload, timeout=90)
                r.raise_for_status()
                return r.json()["message"]["content"].strip()
            if self.backend == "watsonx":
                r = requests.post(
                    f"{WATSONX_URL}/ml/v1/text/chat?version=2024-10-08",
                    headers={"Authorization": f"Bearer {self._watsonx_token()}", "Content-Type": "application/json"},
                    json={"model_id": self.model, "project_id": _secret("WATSONX_PROJECT_ID"), "messages": messages,
                          "max_tokens": max_tokens, "temperature": 0.1},
                    timeout=60,
                )
                r.raise_for_status()
                return r.json()["choices"][0]["message"]["content"].strip()
        except Exception:
            return None
        return None

    def chat_json(self, system: str, user: str) -> Optional[Dict[str, Any]]:
        text = self.chat(system, user, json_mode=True)
        if not text:
            return None
        m = re.search(r"\{.*\}", text, re.S)
        if not m:
            return None
        try:
            return json.loads(m.group(0))
        except json.JSONDecodeError:
            return None

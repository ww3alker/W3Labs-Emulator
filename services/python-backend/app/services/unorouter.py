"""Proxy opcional da EmulAI para a UnoRouter (OpenAI-compatível).

A chave vem SÓ da variável de ambiente UNOROUTER_API_KEY do servidor
(nunca do repositório, nunca do cliente). Modelo padrão: free-auto
(UNOROUTER_MODEL sobrescreve). Base fixa: https://api.unorouter.com/v1
"""
from __future__ import annotations

import json
import os
import re
import urllib.error
import urllib.request

BASE_URL = "https://api.unorouter.com/v1"
DEFAULT_MODEL = "free-auto"
_MODEL_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:/-]{0,79}$")


class UnoRouterError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status
        self.message = message


def clean_model(model: str | None) -> str:
    candidate = (model or os.environ.get("UNOROUTER_MODEL") or DEFAULT_MODEL).strip()
    return candidate if _MODEL_RE.match(candidate) else DEFAULT_MODEL


def _api_key() -> str:
    key = os.environ.get("UNOROUTER_API_KEY", "").strip()
    if not key:
        raise UnoRouterError(
            503,
            "UNOROUTER_API_KEY não configurada no servidor. "
            "Defina a variável de ambiente (veja .env.example) — a chave nunca vai no código.",
        )
    return key


def _open(messages: list[dict], model: str | None, stream: bool, timeout: float = 120.0):
    body = json.dumps(
        {"model": clean_model(model), "messages": messages, "stream": stream}
    ).encode("utf-8")
    req = urllib.request.Request(
        BASE_URL + "/chat/completions",
        data=body,
        method="POST",
        headers={
            "Authorization": "Bearer " + _api_key(),
            "Content-Type": "application/json",
        },
    )
    try:
        return urllib.request.urlopen(req, timeout=timeout)
    except urllib.error.HTTPError as e:
        friendly = {
            401: "A UnoRouter recusou a chave do servidor (401).",
            403: "A UnoRouter recusou a chave do servidor (403).",
            429: "Limite do plano free da UnoRouter atingido agora (429).",
            502: "A UnoRouter está indisponível no momento (502).",
            503: "A UnoRouter está indisponível no momento (503).",
        }.get(e.code, f"A UnoRouter respondeu com erro HTTP {e.code}.")
        raise UnoRouterError(e.code, friendly) from None
    except urllib.error.URLError:
        raise UnoRouterError(502, "Sem conexão com a UnoRouter (rede/offline).") from None


def chat(messages: list[dict], model: str | None = None) -> dict:
    with _open(messages, model, stream=False) as res:
        payload = json.loads(res.read().decode("utf-8"))
    content = ""
    choices = payload.get("choices") or []
    if choices:
        content = (choices[0].get("message") or {}).get("content") or ""
    return {"content": content, "model": clean_model(model)}


def chat_stream(messages: list[dict], model: str | None = None):
    """Gera linhas SSE no formato OpenAI (data: {...} / data: [DONE])."""
    with _open(messages, model, stream=True) as res:
        for raw in res:
            line = raw.decode("utf-8", "replace").strip()
            if line.startswith("data:"):
                yield line + "\n\n"
    yield "data: [DONE]\n\n"

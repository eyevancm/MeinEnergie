"""
Wiener Netze Smart Meter API client.
JWT auth flow + metering data endpoints.
"""

import json
import time
from pathlib import Path

import httpx

from backend.config import (
    WN_API_BASE_URL, WN_API_KEY, WN_APP_ID,
    WN_JWT_URL, WN_PORTAL_USERNAME, WN_PORTAL_PASS,
)

TOKEN_FILE = Path(__file__).parent.parent.parent / "data" / ".wn_tokens.json"


# ── Token management ────────────────────────────────────────────

def _save_tokens(tokens: dict):
    """Persist tokens to local file (gitignored)."""
    tokens["saved_at"] = int(time.time())
    TOKEN_FILE.write_text(json.dumps(tokens, indent=2))


def _load_tokens() -> dict | None:
    """Load saved tokens, if they exist."""
    if TOKEN_FILE.exists():
        return json.loads(TOKEN_FILE.read_text())
    return None


def _token_expired(tokens: dict) -> bool:
    """Check if access token has expired (with 60s buffer)."""
    saved_at = tokens.get("saved_at", 0)
    expires_in = int(tokens.get("expires_in", 3600))
    return time.time() > saved_at + expires_in - 60


def _fetch_jwt() -> dict:
    """Fetch a JWT access token using portal credentials."""
    resp = httpx.get(
        WN_JWT_URL,
        params={"app_id": WN_APP_ID},
        auth=(WN_PORTAL_USERNAME, WN_PORTAL_PASS),
    )
    resp.raise_for_status()
    tokens = resp.json()
    _save_tokens(tokens)
    print("[wn] Obtained new JWT access token")
    return tokens


def get_access_token() -> str:
    """Return a valid access token, fetching a new one if expired."""
    tokens = _load_tokens()

    if tokens and not _token_expired(tokens):
        return tokens["access_token"]

    tokens = _fetch_jwt()
    return tokens["access_token"]


# ── API calls ────────────────────────────────────────────────────

def _api_headers() -> dict:
    token = get_access_token()
    return {
        "Authorization": f"Bearer {token}",
        "X-Gateway-APIKey": WN_API_KEY,
        "Accept": "application/json",
    }


def get_zaehlpunkte() -> list[dict]:
    """List all metering points for the authenticated user."""
    resp = httpx.get(
        f"{WN_API_BASE_URL}/zaehlpunkte",
        headers=_api_headers(),
        timeout=30,
    )
    resp.raise_for_status()
    return resp.json()


def get_messwerte(
    zaehlpunkt: str,
    date_from: str,
    date_to: str,
    wertetyp: str = "QUARTER_HOUR",
) -> dict:
    """
    Fetch meter readings for a Zählpunkt.
    date_from/date_to: YYYY-MM-DD
    wertetyp: QUARTER_HOUR | DAY
    Returns the API response with zaehlpunkt + zaehlwerke structure.
    """
    resp = httpx.get(
        f"{WN_API_BASE_URL}/zaehlpunkte/{zaehlpunkt}/messwerte",
        headers=_api_headers(),
        params={
            "datumVon": date_from,
            "datumBis": date_to,
            "wertetyp": wertetyp,
        },
        timeout=30,
    )
    resp.raise_for_status()
    return resp.json()

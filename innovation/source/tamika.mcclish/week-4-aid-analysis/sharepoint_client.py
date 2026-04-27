"""
sharepoint_client.py
--------------------
Microsoft Graph API client for SharePoint file access.

Authenticates via Entra ID device-code flow (MSAL).
Token is cached to .token_cache.bin so you only authenticate once
and subsequent runs reuse the cached token silently.

Usage:
    from sharepoint_client import SharePointClient
    client = SharePointClient.from_config("config.json")
    actuals_path, htc_path = client.download_latest_pair(dest_dir)
"""

from __future__ import annotations

import json
import re
import tempfile
from datetime import datetime
from pathlib import Path

import msal
import requests


# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

GRAPH_BASE = "https://graph.microsoft.com/v1.0"
SCOPES = ["https://graph.microsoft.com/Files.Read.All"]

HTC_PATTERN = re.compile(r"PMO 12-Week Resource HTC (\d{8})", re.IGNORECASE)
ACTUALS_PATTERN = re.compile(r"4 Week Actuals thru (\d{8})", re.IGNORECASE)


# ---------------------------------------------------------------------------
# Auth helpers
# ---------------------------------------------------------------------------

def _build_msal_app(tenant_id: str, client_id: str, cache_path: Path) -> msal.PublicClientApplication:
    cache = msal.SerializableTokenCache()
    if cache_path.exists():
        cache.deserialize(cache_path.read_text(encoding="utf-8"))

    app = msal.PublicClientApplication(
        client_id=client_id,
        authority=f"https://login.microsoftonline.com/{tenant_id}",
        token_cache=cache,
    )
    return app, cache, cache_path


def _acquire_token(app: msal.PublicClientApplication, cache: msal.SerializableTokenCache, cache_path: Path) -> str:
    accounts = app.get_accounts()
    result = None

    if accounts:
        result = app.acquire_token_silent(SCOPES, account=accounts[0])

    if not result:
        flow = app.initiate_device_flow(scopes=SCOPES)
        if "user_code" not in flow:
            raise RuntimeError(f"Failed to create device flow: {flow.get('error_description')}")

        print("\n" + "=" * 60)
        print("ACTION REQUIRED — Sign in to authorize SharePoint access")
        print("=" * 60)
        print(flow["message"])
        print("=" * 60 + "\n")

        result = app.acquire_token_by_device_flow(flow)

    if "access_token" not in result:
        raise RuntimeError(f"Authentication failed: {result.get('error_description', result.get('error'))}")

    cache_path.write_text(cache.serialize(), encoding="utf-8")
    return result["access_token"]


# ---------------------------------------------------------------------------
# SharePoint client
# ---------------------------------------------------------------------------

class SharePointClient:
    def __init__(
        self,
        tenant_id: str,
        client_id: str,
        site_hostname: str,
        site_path: str,
        folder_path: str,
        cache_path: Path | None = None,
    ) -> None:
        self._tenant_id = tenant_id
        self._client_id = client_id
        self._site_hostname = site_hostname
        self._site_path = site_path
        self._folder_path = folder_path
        self._cache_path = cache_path or Path(".token_cache.bin")
        self._token: str | None = None
        self._site_id: str | None = None
        self._drive_id: str | None = None

    @classmethod
    def from_config(cls, config_path: str | Path = "config.json") -> "SharePointClient":
        cfg = json.loads(Path(config_path).read_text(encoding="utf-8"))
        return cls(
            tenant_id=cfg["tenant_id"],
            client_id=cfg["client_id"],
            site_hostname=cfg["sharepoint_site_hostname"],
            site_path=cfg["sharepoint_site_path"],
            folder_path=cfg["sharepoint_folder_path"],
            cache_path=Path(cfg.get("token_cache_path", ".token_cache.bin")),
        )

    # ------------------------------------------------------------------
    # Token
    # ------------------------------------------------------------------

    def _ensure_token(self) -> str:
        if self._token:
            return self._token
        app, cache, cache_path = _build_msal_app(self._tenant_id, self._client_id, self._cache_path)
        self._token = _acquire_token(app, cache, cache_path)
        return self._token

    def _headers(self) -> dict[str, str]:
        return {"Authorization": f"Bearer {self._ensure_token()}"}

    def _get(self, url: str) -> dict:
        response = requests.get(url, headers=self._headers(), timeout=30)
        response.raise_for_status()
        return response.json()

    # ------------------------------------------------------------------
    # Site and drive resolution
    # ------------------------------------------------------------------

    def _resolve_site_id(self) -> str:
        if self._site_id:
            return self._site_id
        url = f"{GRAPH_BASE}/sites/{self._site_hostname}:{self._site_path}"
        data = self._get(url)
        self._site_id = data["id"]
        return self._site_id

    def _resolve_drive_id(self) -> str:
        if self._drive_id:
            return self._drive_id
        site_id = self._resolve_site_id()
        url = f"{GRAPH_BASE}/sites/{site_id}/drives"
        data = self._get(url)
        # Use the default drive (Documents) — first drive returned
        drives = data.get("value", [])
        if not drives:
            raise RuntimeError("No drives found on SharePoint site")
        # Prefer "PMO Documents" by name, fall back to first
        for drive in drives:
            if "pmo" in drive.get("name", "").lower():
                self._drive_id = drive["id"]
                return self._drive_id
        self._drive_id = drives[0]["id"]
        return self._drive_id

    # ------------------------------------------------------------------
    # File listing
    # ------------------------------------------------------------------

    def list_folder(self) -> list[dict]:
        """Return all items in the configured SharePoint folder."""
        drive_id = self._resolve_drive_id()
        encoded_path = self._folder_path.replace(" ", "%20")
        url = f"{GRAPH_BASE}/drives/{drive_id}/root:/{encoded_path}:/children"

        items = []
        while url:
            data = self._get(url)
            items.extend(data.get("value", []))
            url = data.get("@odata.nextLink")

        return items

    def find_latest_pair(self) -> tuple[dict, dict]:
        """
        Find the most-recent Actuals file and the most-recent HTC file
        in the SharePoint folder, matched by date in the filename.
        Returns (actuals_item, htc_item).
        """
        items = self.list_folder()

        actuals: list[tuple[datetime, dict]] = []
        htc_files: list[tuple[datetime, dict]] = []

        for item in items:
            name = item.get("name", "")
            actuals_match = ACTUALS_PATTERN.search(name)
            htc_match = HTC_PATTERN.search(name)

            if actuals_match:
                file_date = datetime.strptime(actuals_match.group(1), "%Y%m%d")
                actuals.append((file_date, item))
            elif htc_match:
                file_date = datetime.strptime(htc_match.group(1), "%Y%m%d")
                htc_files.append((file_date, item))

        if not actuals:
            raise FileNotFoundError(
                "No Actuals files found matching '4 Week Actuals thru YYYYMMDD' in the SharePoint folder."
            )
        if not htc_files:
            raise FileNotFoundError(
                "No HTC files found matching 'PMO 12-Week Resource HTC YYYYMMDD' in the SharePoint folder."
            )

        latest_actuals = max(actuals, key=lambda t: t[0])[1]
        latest_htc = max(htc_files, key=lambda t: t[0])[1]

        return latest_actuals, latest_htc

    # ------------------------------------------------------------------
    # Download
    # ------------------------------------------------------------------

    def download_file(self, item: dict, dest_dir: Path) -> Path:
        """Download a SharePoint file item to dest_dir. Returns the local path."""
        download_url = item.get("@microsoft.graph.downloadUrl")
        if not download_url:
            # Fall back to content endpoint
            file_id = item["id"]
            drive_id = self._resolve_drive_id()
            download_url = f"{GRAPH_BASE}/drives/{drive_id}/items/{file_id}/content"

        filename = item["name"]
        dest_path = dest_dir / filename

        response = requests.get(download_url, headers=self._headers(), stream=True, timeout=60)
        response.raise_for_status()

        with dest_path.open("wb") as fh:
            for chunk in response.iter_content(chunk_size=8192):
                fh.write(chunk)

        return dest_path

    def download_latest_pair(self, dest_dir: Path | None = None) -> tuple[Path, Path]:
        """
        Find the latest Actuals and HTC files and download them.
        Returns (actuals_local_path, htc_local_path).
        If dest_dir is None, a temp directory is used.
        """
        if dest_dir is None:
            dest_dir = Path(tempfile.mkdtemp(prefix="htc_report_"))

        dest_dir.mkdir(parents=True, exist_ok=True)

        actuals_item, htc_item = self.find_latest_pair()

        print(f"  Actuals : {actuals_item['name']}")
        print(f"  HTC     : {htc_item['name']}")
        print(f"  Downloading to: {dest_dir}")

        actuals_path = self.download_file(actuals_item, dest_dir)
        htc_path = self.download_file(htc_item, dest_dir)

        return actuals_path, htc_path

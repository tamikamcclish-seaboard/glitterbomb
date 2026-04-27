"""
Fetch files from the PROJECT MASTER SharePoint folder.

Lists all files in the folder and optionally downloads new ones
to a local 'downloads/' directory for reporting.
"""

import msal, requests, os, json
from datetime import datetime

# --- Configuration ---
SITE_URL = "https://seaboardcorp.sharepoint.com/sites/CorporateVerticalProjectDocumentation"
TENANT_ID = "cdc5aeea-15c5-4db6-b079-fcadd2505dc2"
CLIENT_ID = "31359c7f-bd7e-475c-86db-fdb8c937548e"

# Document library = "Project Documentation"
# Folder path within the library = "Program Files/PROJECT MASTER"
DOC_LIBRARY = "Project Documentation"
FOLDER_PATH = "Program Files/PROJECT MASTER"

DOWNLOAD_DIR = os.path.join(os.path.dirname(__file__), "downloads")

# --- Authentication (device-flow, same pattern as fetch_sp.py) ---
app = msal.PublicClientApplication(
    CLIENT_ID,
    authority=f"https://login.microsoftonline.com/{TENANT_ID}"
)

# Try silent token first (uses cached token if available)
accounts = app.get_accounts()
result = None
if accounts:
    result = app.acquire_token_silent(
        ["https://seaboardcorp.sharepoint.com/AllSites.Read"],
        account=accounts[0]
    )

if not result or "access_token" not in (result or {}):
    flow = app.initiate_device_flow(
        scopes=["https://seaboardcorp.sharepoint.com/AllSites.Read"]
    )
    if "message" not in flow:
        print("Flow error:", flow.get("error_description", flow))
        exit(1)
    print(flow["message"])
    print("\n--- Waiting for you to sign in... ---\n")
    result = app.acquire_token_by_device_flow(flow)

if "access_token" not in result:
    print("Auth error:", result.get("error_description"))
    exit(1)

headers = {
    "Authorization": "Bearer " + result["access_token"],
    "Accept": "application/json;odata=verbose"
}

# --- List files in the folder ---
# SharePoint REST API: GetFolderByServerRelativeUrl
server_relative_url = f"/sites/CorporateVerticalProjectDocumentation/{DOC_LIBRARY}/{FOLDER_PATH}"
api_url = (
    f"{SITE_URL}/_api/web/GetFolderByServerRelativeUrl('{server_relative_url}')"
    f"/Files?$select=Name,ServerRelativeUrl,TimeLastModified,Length&$orderby=TimeLastModified desc"
)

print(f"Fetching files from: {DOC_LIBRARY}/{FOLDER_PATH}\n")
resp = requests.get(api_url, headers=headers)

if resp.status_code != 200:
    print(f"Error {resp.status_code}: {resp.text[:1000]}")
    # Try alternate: the library name might be different from the URL slug
    # If "Project Documentation" doesn't work, try "Project%20Documentation" as the list title
    print("\nTrying alternate folder path...")
    # Sometimes the server-relative URL uses the display name differently
    alt_url = (
        f"{SITE_URL}/_api/web/GetFolderByServerRelativeUrl("
        f"'/sites/CorporateVerticalProjectDocumentation/Project%20Documentation/{FOLDER_PATH}')"
        f"/Files?$select=Name,ServerRelativeUrl,TimeLastModified,Length&$orderby=TimeLastModified desc"
    )
    resp = requests.get(alt_url, headers=headers)
    if resp.status_code != 200:
        print(f"Still failing ({resp.status_code}). Check the folder path.")
        print("Tip: run the folder discovery snippet below to find the correct path.")
        print(resp.text[:1000])
        exit(1)

data = resp.json()
files = data.get("d", {}).get("results", [])
print(f"Found {len(files)} file(s):\n")
print(f"{'Name':<50} {'Modified':<22} {'Size':>10}")
print("-" * 85)

for f in files:
    name = f["Name"]
    modified = f["TimeLastModified"][:19].replace("T", " ")
    size_kb = int(f.get("Length", 0)) / 1024
    print(f"{name:<50} {modified:<22} {size_kb:>8.1f} KB")

# --- Download new files ---
if files:
    os.makedirs(DOWNLOAD_DIR, exist_ok=True)
    print(f"\nDownloading to: {DOWNLOAD_DIR}")
    for f in files:
        name = f["Name"]
        local_path = os.path.join(DOWNLOAD_DIR, name)
        if os.path.exists(local_path):
            print(f"  SKIP (exists): {name}")
            continue
        dl_url = f"{SITE_URL}/_api/web/GetFileByServerRelativeUrl('{f['ServerRelativeUrl']}')/$value"
        dl_resp = requests.get(dl_url, headers=headers)
        if dl_resp.status_code == 200:
            with open(local_path, "wb") as out:
                out.write(dl_resp.content)
            print(f"  DOWNLOADED: {name}")
        else:
            print(f"  FAILED ({dl_resp.status_code}): {name}")

print("\nDone.")

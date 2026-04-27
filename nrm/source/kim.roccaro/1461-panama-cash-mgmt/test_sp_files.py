"""Quick test: can the same MSAL credentials list files in PROJECT MASTER?"""
import msal, requests

tenant_id = "cdc5aeea-15c5-4db6-b079-fcadd2505dc2"
client_id = "31359c7f-bd7e-475c-86db-fdb8c937548e"

app = msal.PublicClientApplication(
    client_id,
    authority=f"https://login.microsoftonline.com/{tenant_id}"
)

# Try cached token first
accounts = app.get_accounts()
result = None
if accounts:
    result = app.acquire_token_silent(
        ["https://seaboardcorp.sharepoint.com/AllSites.Read"],
        account=accounts[0]
    )
    if result and "access_token" in result:
        print("Got cached token (silent).")
    else:
        print("No cached token.")
        result = None

if not result:
    flow = app.initiate_device_flow(
        scopes=["https://seaboardcorp.sharepoint.com/AllSites.Read"]
    )
    if "message" in flow:
        print(flow["message"])
        print("\n--- Waiting for sign-in... ---\n")
        result = app.acquire_token_by_device_flow(flow)
    else:
        print("Flow error:", flow.get("error_description", flow))
        exit(1)

if "access_token" not in result:
    print("Auth error:", result.get("error_description"))
    exit(1)

headers = {
    "Authorization": "Bearer " + result["access_token"],
    "Accept": "application/json;odata=verbose"
}

# Test 1: List files in PROJECT MASTER
site = "https://seaboardcorp.sharepoint.com/sites/CorporateVerticalProjectDocumentation"
folder = "/sites/CorporateVerticalProjectDocumentation/Project%20Documentation/Program%20Files/PROJECT%20MASTER"
api_url = (
    f"{site}/_api/web/GetFolderByServerRelativeUrl('{folder}')"
    f"/Files?$select=Name,TimeLastModified,Length"
)

print(f"\nGET {api_url[:80]}...")
r = requests.get(api_url, headers=headers)
print(f"Status: {r.status_code}")

if r.status_code == 200:
    files = r.json().get("d", {}).get("results", [])
    print(f"Found {len(files)} file(s):")
    for f in files[:15]:
        name = f["Name"]
        modified = f["TimeLastModified"][:19]
        size_kb = int(f.get("Length", 0)) // 1024
        print(f"  {name:45} {modified}  {size_kb:>6} KB")
else:
    print("Error response:")
    print(r.text[:1000])

import msal, requests, json

site_url = "https://seaboardcorp.sharepoint.com/sites/FoodsITPMO"
tenant_id = "cdc5aeea-15c5-4db6-b079-fcadd2505dc2"

app = msal.PublicClientApplication(
    "31359c7f-bd7e-475c-86db-fdb8c937548e",
    authority=f"https://login.microsoftonline.com/{tenant_id}"
)

flow = app.initiate_device_flow(scopes=["https://seaboardcorp.sharepoint.com/AllSites.Read"])
if "message" not in flow:
    print("Flow error:", flow.get("error_description", flow))
    exit(1)

print(flow["message"])
print("\n--- Waiting for you to sign in... ---\n")
result = app.acquire_token_by_device_flow(flow)

if "access_token" in result:
    headers = {
        "Authorization": "Bearer " + result["access_token"],
        "Accept": "application/json;odata=verbose"
    }
    api_url = site_url + "/_api/web/lists/getbytitle('Project%20Portfolio')/items?$select=Title,StatusComments,Project_x0020_Id&$top=5"
    r = requests.get(api_url, headers=headers)
    print("Status:", r.status_code)
    print(r.text[:3000])
else:
    print("Auth error:", result.get("error_description"))

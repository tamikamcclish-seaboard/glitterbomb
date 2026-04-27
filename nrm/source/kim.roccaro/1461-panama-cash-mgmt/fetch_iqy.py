import requests, xml.etree.ElementTree as ET, json

url = "https://seaboardcorp.sharepoint.com/sites/FoodsITPMO/_vti_bin/owssvr.dll?XMLDATA=1&List=b73e20ec-5575-4fc5-b5a8-200df4f520f0&View=1F4FE49D-0DD4-4194-8C51-10B3DFC092F4&RowLimit=0&RootFolder="

# Try fetching with default session (might pick up browser cookies)
r = requests.get(url)
print(f"Status: {r.status_code}")
if r.status_code == 200:
    print(r.text[:2000])
else:
    print(r.text[:500])

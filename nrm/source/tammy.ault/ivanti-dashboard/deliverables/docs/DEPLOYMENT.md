# Ivanti IT Leadership Dashboard — Deployment Guide

> **Project:** Ivanti IT Leadership Dashboard
> **Environment:** Production only (no staging)
> **Infrastructure:** Azure Static Web App + Azure Functions + Blob Storage + Key Vault + Application Insights

---

## 1. Prerequisites

| Requirement | Details |
|-------------|---------|
| Azure subscription | Active subscription with permission to create resources |
| Azure CLI | Installed and authenticated (`az login`) |
| Resource Group | `rg-ivanti-dashboard-prod` — create before deployment if it does not exist |
| Permissions | Contributor on the resource group; Key Vault Administrator or equivalent for secret management; Entra ID Global Admin or Application Admin for app registration |

Create the resource group if needed:

```powershell
az group create --name rg-ivanti-dashboard-prod --location centralus
```

---

## 2. Deploy Infrastructure

The Bicep templates at `source/ivanti-dashboard/infra/` deploy all Azure resources:

| Resource | Name | SKU |
|----------|------|-----|
| Static Web App | `swa-ivanti-dashboard-prod` | Free |
| Function App | `func-ivanti-dashboard-prod` | Consumption (Y1) |
| App Service Plan | `asp-ivanti-dashboard-prod` | Consumption |
| Storage Account | `stivantidashprod` | Standard LRS |
| Key Vault | `kv-ivanti-dash-prod` | Standard |
| Application Insights | `ai-ivanti-dashboard-prod` | Pay-as-you-go |

**Deploy command:**

```powershell
az deployment group create `
  --resource-group rg-ivanti-dashboard-prod `
  --template-file source/ivanti-dashboard/infra/main.bicep `
  --parameters source/ivanti-dashboard/infra/main.bicepparam
```

The Bicep orchestrator (`main.bicep`) handles:

1. Application Insights + Log Analytics workspace
2. Storage Account with `ivanti-dashboard-cache` blob container
3. Key Vault with access policies
4. Function App (Consumption) with system-assigned managed identity
5. Key Vault access policy granting the Function App MI `Get` secret permission
6. Static Web App (Free tier)
7. SWA linked backend → Function App (proxies `/api/*` requests)
8. Storage Blob Data Contributor role assignment for the Function App MI

---

## 3. Populate Key Vault Secrets

After infrastructure deployment, populate the following secrets manually:

```powershell
az keyvault secret set --vault-name kv-ivanti-dash-prod --name ivanti-base-url --value "https://your-ivanti-instance.ivanticloud.com"
az keyvault secret set --vault-name kv-ivanti-dash-prod --name ivanti-api-key --value "<ivanti-api-key-or-token>"
az keyvault secret set --vault-name kv-ivanti-dash-prod --name ivanti-auth-type --value "apikey"
```

| Secret | Description |
|--------|-------------|
| `ivanti-base-url` | Ivanti Neurons API base URL |
| `ivanti-api-key` | Ivanti API key or token |
| `ivanti-auth-type` | Authentication type: `apikey`, `oauth`, or `basic` |

> These values are provided by the Ivanti system administrator. Never store them in source control.

---

## 4. Create Entra ID App Registration

Register an application in Entra ID for SWA authentication:

1. Navigate to **Azure Portal → Entra ID → App registrations → New registration**
2. **Name:** `Ivanti Dashboard SWA`
3. **Supported account types:** Single tenant (this organization only)
4. **Redirect URI:** `https://swa-ivanti-dashboard-prod.azurestaticapps.net/.auth/login/aad/callback`
5. After creation, note the **Application (client) ID** and **Directory (tenant) ID**
6. Under **Certificates & secrets**, create a client secret and save the value securely
7. Configure the SWA to use this app registration:

```powershell
az staticwebapp appsettings set `
  --name swa-ivanti-dashboard-prod `
  --setting-names `
    AZURE_CLIENT_ID=<application-client-id> `
    AZURE_CLIENT_SECRET=<client-secret-value> `
    AZURE_TENANT_ID=<directory-tenant-id>
```

---

## 5. Create Security Group

Create an Entra ID security group to control dashboard access:

1. Navigate to **Azure Portal → Entra ID → Groups → New group**
2. **Group type:** Security
3. **Group name:** `SG-IvantiDashboard-Users`
4. **Members:** Add IT Leadership, IT Service Delivery Managers, and System Administrators who need dashboard access

---

## 6. Map Security Group to SWA Custom Role

Map the security group to the `it-leadership` custom role used in `staticwebapp.config.json`:

1. In the Entra ID app registration (`Ivanti Dashboard SWA`), go to **App roles → Create app role**
2. **Display name:** `IT Leadership`
3. **Value:** `it-leadership`
4. **Allowed member types:** Users/Groups
5. Under **Enterprise applications → Ivanti Dashboard SWA → Users and groups**, assign the `SG-IvantiDashboard-Users` group to the `it-leadership` role

The SWA route rules enforce this role:

| Route | Allowed Roles |
|-------|---------------|
| `/.auth/*` | `anonymous` |
| `/api/*` | `it-leadership` |
| `/*` | `it-leadership` |

Users who authenticate but are not in the security group receive a 403 response.

---

## 7. Deploy Backend (Function App)

Publish the .NET 8 Azure Functions project to the Function App:

```powershell
cd source/ivanti-dashboard/backend/IvantiDashboard.Functions
dotnet publish -c Release -o ./publish
cd publish
Compress-Archive -Path * -DestinationPath ../deploy.zip -Force
az functionapp deployment source config-zip `
  --resource-group rg-ivanti-dashboard-prod `
  --name func-ivanti-dashboard-prod `
  --src ../deploy.zip
```

Verify the deployment:

```powershell
az functionapp function list `
  --resource-group rg-ivanti-dashboard-prod `
  --name func-ivanti-dashboard-prod `
  --output table
```

Expected functions: `GetDashboardData`, `GetRefreshStatus`, `RefreshNow`, `RefreshTimer`.

---

## 8. Deploy Frontend (Static Web App)

Build and deploy the React frontend to the SWA:

```powershell
cd source/ivanti-dashboard/frontend
npm install
npm run build
```

Deploy using SWA CLI:

```powershell
npx swa deploy ./dist `
  --deployment-token <swa-deployment-token> `
  --app-name swa-ivanti-dashboard-prod
```

Get the deployment token:

```powershell
az staticwebapp secrets list `
  --name swa-ivanti-dashboard-prod `
  --query "properties.apiKey" -o tsv
```

---

## 9. Smoke Test Checklist

After deployment, verify the application is working:

| # | Test | Expected Result |
|---|------|-----------------|
| 1 | Navigate to `https://swa-ivanti-dashboard-prod.azurestaticapps.net` | Redirects to Entra ID login |
| 2 | Sign in with an account in `SG-IvantiDashboard-Users` | Dashboard loads (503 "Data not yet available" is expected on first load before any refresh) |
| 3 | Sign in with an account NOT in the security group | 403 "You don't have access" page |
| 4 | Click the **Refresh** button | Data loads from Ivanti; timestamp updates to current time |
| 5 | Verify refresh timestamp | Displays the time of the last successful refresh |
| 6 | Verify Sev 1 Incidents table | Shows incidents with Ticket #, Title, Status, Owner, dates |
| 7 | Verify Problems table | Shows problem tickets with the same column structure |
| 8 | Check Application Insights | Telemetry events appear for the refresh function execution |
| 9 | Wait for next scheduled refresh (weekdays 6:00 AM CDT) | `RefreshTimer` fires automatically; data updates; status shows "success" |

---

## 10. Rollback Procedure

### Roll Back Code Deployment

**Function App:**

```powershell
# List deployment history
az functionapp deployment list `
  --resource-group rg-ivanti-dashboard-prod `
  --name func-ivanti-dashboard-prod `
  --output table

# Redeploy previous version
az functionapp deployment source config-zip `
  --resource-group rg-ivanti-dashboard-prod `
  --name func-ivanti-dashboard-prod `
  --src <path-to-previous-deploy.zip>
```

**Static Web App:**

SWA maintains deployment history. Redeploy the previous frontend build:

```powershell
npx swa deploy ./previous-dist `
  --deployment-token <swa-deployment-token> `
  --app-name swa-ivanti-dashboard-prod
```

### Roll Back Infrastructure

To destroy all resources and redeploy from scratch:

```powershell
az group delete --name rg-ivanti-dashboard-prod --yes --no-wait
```

> **Warning:** This deletes all resources including the Key Vault (soft-delete recovery available for 90 days). Re-run the full deployment sequence from Step 2.

### Data Recovery

The blob cache contains only ephemeral cached data from Ivanti. No data recovery is needed — the next scheduled or manual refresh repopulates the cache from the Ivanti API.

---

## Resource Summary

| Resource | Name | Purpose |
|----------|------|---------|
| Resource Group | `rg-ivanti-dashboard-prod` | Container for all resources |
| Static Web App | `swa-ivanti-dashboard-prod` | Frontend hosting + auth + API proxy |
| Function App | `func-ivanti-dashboard-prod` | Backend API + scheduled refresh |
| Storage Account | `stivantidashprod` | Blob cache + Functions runtime storage |
| Key Vault | `kv-ivanti-dash-prod` | Ivanti API credentials |
| Application Insights | `ai-ivanti-dashboard-prod` | Monitoring and telemetry |
| Entra ID App Registration | `Ivanti Dashboard SWA` | SWA authentication |
| Security Group | `SG-IvantiDashboard-Users` | Access control for IT Leadership |

# HAT Voting V3 — Infrastructure

Azure Bicep templates for deploying HAT Voting V3 (App Service + Static Web App).

---

## Prerequisites

- [Azure CLI](https://learn.microsoft.com/en-us/cli/azure/install-azure-cli) installed and logged in (`az login`)
- An existing Azure resource group, or create one below

---

## Deploy

### Step 1 — Create a resource group (if needed)

```bash
az group create --name rg-hatvoting-dev --location eastus
```

### Step 2 — Generate secrets

**Admin password hash** (SHA-256 of your chosen admin password):

```bash
node -e "const c=require('crypto');console.log(c.createHash('sha256').update('your-password').digest('hex'))"
```

**Session secret** (random 32+ character string):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Step 3 — Deploy

Run from the `source/hat-voting-v3/` directory:

```bash
az deployment group create \
  --resource-group rg-hatvoting-dev \
  --template-file infra/main.bicep \
  --parameters infra/parameters/dev.bicepparam \
  --parameters adminPasswordHash=<your-hash> sessionSecret=<your-secret>
```

Note the outputs — you will need `appServiceUrl` and `swaUrl` for step 5.

---

## Two-Pass FRONTEND_URL Update

Because the SWA URL is not known until after the first deploy, `FRONTEND_URL` on the App Service starts as an empty string. After the initial deploy:

1. Note the `swaUrl` output (e.g. `https://gentle-wave-abc123.azurestaticapps.net`)
2. Update the App Service app setting:

```bash
az webapp config appsettings set \
  --resource-group rg-hatvoting-dev \
  --name app-hatvoting-dev \
  --settings FRONTEND_URL=https://gentle-wave-abc123.azurestaticapps.net
```

This allows the backend CORS configuration to be updated to permit the SWA origin.

---

## `staticwebapp.config.json` — Tenant ID Placeholder

Before deploying the frontend, replace the `{tenantId}` placeholder in `frontend/staticwebapp.config.json` with your actual Azure AD tenant ID:

```bash
# Find your tenant ID
az account show --query tenantId -o tsv
```

Then update the file:

```json
"identityProviders": {
  "azureActiveDirectory": {
    "registration": {
      "openIdIssuer": "https://login.microsoftonline.com/<your-tenant-id>/v2.0"
    }
  }
}
```

---

## What-If (Preview Before Deploying)

Always run a what-if before any deployment to verify the expected changes:

```bash
az deployment group what-if \
  --resource-group rg-hatvoting-dev \
  --template-file infra/main.bicep \
  --parameters infra/parameters/dev.bicepparam \
  --parameters adminPasswordHash=<your-hash> sessionSecret=<your-secret>
```

---

## Resource Naming

| Resource | Name Pattern | Example (dev) |
|----------|-------------|---------------|
| App Service Plan | `asp-{project}-{env}` | `asp-hatvoting-dev` |
| App Service | `app-{project}-{env}` | `app-hatvoting-dev` |
| Static Web App | `swa-{project}-{env}` | `swa-hatvoting-dev` |

---

## Cost Notes

- **App Service F1 (Free):** $0/month — 60 CPU minutes/day cap; cold starts after idle periods are expected and acceptable by design (PLATFORM.md §Backend)
- **Static Web App Standard:** ~$9/month — required for the linked backend feature that proxies `/api/*` to App Service

# USDA Report Management — Infrastructure

> **Platform:** Azure (Bicep IaC)
> **Milestone:** M0 — Infrastructure
> **Owner:** 🏗️ Platform Engineer

Azure infrastructure for the USDA Report Management application. All resources are defined in Bicep — no manual portal clicks.

---

## Resource Inventory

| Resource | Name Pattern | SKU | Notes |
|----------|-------------|-----|-------|
| Log Analytics Workspace | `log-usda-rpt-{env}` | PerGB2018 | 30-day retention |
| Application Insights | `appi-usda-rpt-{env}` | Workspace-based | Linked to Log Analytics |
| Azure Key Vault | `kv-usda-rpt-{env}-{suffix}` | Standard | RBAC auth, soft-delete 90d, purge protection |
| Azure SQL Server | `sql-usda-rpt-{env}` | — | Entra ID-only auth, TLS 1.2 |
| Azure SQL Database | `sqldb-usda-rpt-{env}` | GP_S_Gen5_2 | Serverless, auto-pause 60 min, 32 GB |
| App Service Plan | `asp-usda-rpt-{env}` | B2 Linux | Required for .NET 8 + EF Core under concurrent load |
| App Service | `app-usda-rpt-{env}` | .NET 8 Linux | System-assigned MI, HTTPS-only, TLS 1.2 |
| Static Web App | `swa-usda-rpt-{env}` | Standard | Linked backend, SWA auth (`aad` provider) |

---

## Pre-Deploy Checklist

Complete all items before running any deploy command.

### P1 — Resource Group & Permissions (BLOCKER)

- [ ] Resource group `rg-usda-rpt-dev` exists in the target subscription
- [ ] Deploying identity (user or service principal) has **Contributor** role on the resource group
- [ ] Deploying identity has **User Access Administrator** role on the resource group (required to create RBAC role assignments for Key Vault and SQL)

```bash
# Create resource group (if not exists)
az group create --name rg-usda-rpt-dev --location eastus

# Assign roles to deploying identity
DEPLOYER_ID=$(az ad signed-in-user show --query id -o tsv)
RG_ID=$(az group show --name rg-usda-rpt-dev --query id -o tsv)

az role assignment create --assignee $DEPLOYER_ID --role Contributor --scope $RG_ID
az role assignment create --assignee $DEPLOYER_ID --role "User Access Administrator" --scope $RG_ID
```

### P2 — Parameter File Values

- [ ] `parameters/dev.bicepparam`: `sqlAdminObjectId` filled in with the deploying identity's object ID
- [ ] `parameters/dev.bicepparam`: `sqlAdminLogin` filled in with the deploying identity's display name
- [ ] If deploying via a service principal, update `principalType` in `modules/sql.bicep` from `'User'` to `'Application'`

```bash
# Get object ID of signed-in user
az ad signed-in-user show --query id -o tsv

# Get object ID of a service principal
az ad sp show --id <app-id> --query id -o tsv
```

---

## Deploy Commands

All commands run from the repo root (`source/usda-report-managment/infra/`), or use the paths shown below from the repo root.

### Step 1 — Validate Bicep compiles

```bash
az bicep build --file source/usda-report-managment/infra/main.bicep
```

### Step 2 — What-if (dry run) — ALWAYS run before live deploy

```bash
az deployment group create \
  --resource-group rg-usda-rpt-dev \
  --template-file source/usda-report-managment/infra/main.bicep \
  --parameters source/usda-report-managment/infra/parameters/dev.bicepparam \
  --what-if
```

Review the what-if output. Gate on any unexpected **deletions** — do not proceed if a resource you expect to retain is shown as deleted.

### Step 3 — Live deploy

```bash
az deployment group create \
  --resource-group rg-usda-rpt-dev \
  --template-file source/usda-report-managment/infra/main.bicep \
  --parameters source/usda-report-managment/infra/parameters/dev.bicepparam
```

### Step 4 — Capture outputs

```bash
az deployment group show \
  --resource-group rg-usda-rpt-dev \
  --name main \
  --query properties.outputs \
  -o json
```

Save the output values — you will need `appServiceName`, `swaHostname`, `sqlServerFqdn`, `keyVaultUri`, and `appServicePrincipalId` for the post-deploy steps below.

---

## Post-Deploy Steps

### 1 — Grant App Service MI database access (T-SQL)

Connect to `sqldb-usda-rpt-dev` as the Entra ID SQL admin set during deploy, then run:

```sql
-- Replace <app-service-name> with the App Service name from deployment outputs.
-- Example: app-usda-rpt-dev

CREATE USER [<app-service-name>] FROM EXTERNAL PROVIDER;
ALTER ROLE db_datareader ADD MEMBER [<app-service-name>];
ALTER ROLE db_datawriter ADD MEMBER [<app-service-name>];

-- DO NOT grant db_owner — least privilege only.
```

You can connect via Azure Portal Query Editor or Azure Data Studio using your Entra ID credentials.

### 2 — Populate Key Vault secrets

Navigate to the Key Vault in the Azure Portal, or use the CLI commands below.

**Required secrets (populate all before starting the App Service):**

| Secret Name | Value | Notes |
|-------------|-------|-------|
| `SqlConnectionString` | See format below | No credentials — Managed Identity only |
| `CorsAllowedOrigins` | `https://<swa-hostname>.azurestaticapps.net` | Use SWA hostname from deployment outputs |
| `FabricWorkspaceGuid` | `3432c18a-242c-4924-9a8d-4082c8a79b56` | Static — Fabric workspace for notebook trigger |
| `FabricNotebookId` | Placeholder (see P4) | Retrieve from Fabric workspace after notebook deploy |

**`SqlConnectionString` format:**

```
Server=tcp:<sql-fqdn>,1433;Database=sqldb-usda-rpt-dev;Authentication=Active Directory Managed Identity;Encrypt=True;
```

Replace `<sql-fqdn>` with the `sqlServerFqdn` deployment output (e.g. `sql-usda-rpt-dev.database.windows.net`).

**CLI commands to set secrets:**

```bash
KV_NAME="<keyVaultName from outputs>"
SQL_FQDN="<sqlServerFqdn from outputs>"
SWA_HOST="<swaHostname from outputs>"

az keyvault secret set --vault-name $KV_NAME \
  --name "SqlConnectionString" \
  --value "Server=tcp:${SQL_FQDN},1433;Database=sqldb-usda-rpt-dev;Authentication=Active Directory Managed Identity;Encrypt=True;"

az keyvault secret set --vault-name $KV_NAME \
  --name "CorsAllowedOrigins" \
  --value "https://${SWA_HOST}"

az keyvault secret set --vault-name $KV_NAME \
  --name "FabricWorkspaceGuid" \
  --value "3432c18a-242c-4924-9a8d-4082c8a79b56"

az keyvault secret set --vault-name $KV_NAME \
  --name "FabricNotebookId" \
  --value "PLACEHOLDER"
```

> **P4 prerequisite:** `FabricNotebookId` must be updated with the actual Fabric notebook item GUID once `nb_usda_mpr_bronze_ingest` has been deployed. See PLAN.md §1 P4.

### 3 — Verify Key Vault references resolve

After secrets are populated, check the App Service → Configuration tab in the Azure Portal. Each Key Vault reference app setting should show a green checkmark. If a setting shows a red X, verify the App Service MI has the Key Vault Secrets User role assignment (deployed by `main.bicep` as `kvAppServiceRoleAssignment`).

---

## Architecture Notes

### Circular Dependency Resolution

Key Vault and App Service have a circular dependency:
- Key Vault needs the App Service MI object ID to grant access
- App Service needs the Key Vault URI to configure Key Vault reference app settings

**Resolution in `main.bicep`:**
1. Key Vault deploys first with a placeholder MI ID (`00000000-...`). The conditional role assignment inside `keyvault.bicep` is skipped.
2. App Service deploys using the Key Vault URI from step 1.
3. A top-level `Microsoft.Authorization/roleAssignments` resource (`kvAppServiceRoleAssignment`) uses the App Service MI ID from step 2 to grant Key Vault Secrets User access — completing the second pass.

### SWA Linked Backend

The SWA is configured with a linked App Service backend. This means:
- SWA proxies all `/api/*` requests to the App Service
- SWA injects the `X-MS-CLIENT-PRINCIPAL` header (signed user identity) into every proxied request
- The browser sees a single origin — no CORS preflight to the backend

**Standard SKU is mandatory.** Free SKU does not support linked App Service backends.

### Security Posture

| Control | Implementation |
|---------|---------------|
| No SQL passwords | `azureADOnlyAuthentication: true` — Entra ID only |
| No secrets in source | All secrets in Key Vault. No `.env` files for production. |
| Least-privilege DB access | `db_datareader` + `db_datawriter` only. No `db_owner`. |
| Least-privilege KV access | Key Vault Secrets User role only. No Contributor or Owner. |
| HTTPS enforced | `httpsOnly: true` on App Service |
| TLS minimum | TLS 1.2 on App Service and SQL Server |
| Soft delete + purge protection | 90-day retention; Key Vault cannot be force-deleted |
| Audit logging | Key Vault `AuditEvent` category → Log Analytics |

---

## Module Dependency Graph

```
monitoring
  ├── keyvault (logAnalyticsWorkspaceId)
  ├── sql      (logAnalyticsWorkspaceId)
  └── appservice (logAnalyticsWorkspaceId, appInsightsInstrumentationKey)
        │
        ├── [depends on] keyvault (keyVaultUri)
        └── [output → appServiceId] swa
              └── (appServiceResourceId)

kvAppServiceRoleAssignment
  ├── [existing] existingKeyVault → keyvault module
  └── appService.outputs.appServicePrincipalId → appservice module
```

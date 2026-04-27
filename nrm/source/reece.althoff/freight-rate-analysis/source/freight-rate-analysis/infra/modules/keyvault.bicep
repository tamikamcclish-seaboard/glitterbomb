// keyvault.bicep — Azure Key Vault (Standard SKU)
// Stores application secrets. The App Service managed identity is granted secrets/get and
// secrets/list permissions so the backend can read secrets at runtime (Phase 2 wiring).
//
// Secrets to store (post-deploy, manually via portal or az keyvault secret set):
//   EIA_API_KEY                 — EIA.gov API key for the diesel price proxy endpoint
//   FabricSql:ConnectionString  — Fabric SQL Database connection string (Phase 2)
//   Graph:ClientSecret          — App Registration client secret for the Graph API proxy
//
// PoC note: For Phase 1, these secrets live in appsettings.Development.json (not committed to git).
// Key Vault wiring is a Phase 2 post-PoC action item (see PLAN.md — Pre-Production Action Items P2).
//
// NOTE: Azure Key Vault names are limited to 24 characters. If appName + environmentName exceeds
// the limit, shorten appName in the parameter file (e.g., 'frateanalysis') before deploying.

@description('Base application name used in resource naming.')
param appName string

@description('Target environment name (dev or prod).')
param environmentName string

@description('Azure region for this resource.')
param location string

@description('Object ID of the App Service system-assigned managed identity. Granted secrets/get and secrets/list.')
param appServicePrincipalId string

// ── Key Vault ─────────────────────────────────────────────────────────────────

resource keyVault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: 'kv-${appName}-${environmentName}'
  location: location
  tags: {
    environment: environmentName
    project: appName
    owner: 'platform-engineer'
  }
  properties: {
    sku: {
      family: 'A'
      name: 'standard'
    }
    tenantId: subscription().tenantId
    enableSoftDelete: true
    softDeleteRetentionInDays: 90
    // Using vault access policies (not RBAC) so the managed identity grant is self-contained in Bicep.
    enableRbacAuthorization: false
    accessPolicies: [
      {
        // App Service system-assigned managed identity — reads secrets at runtime (Phase 2).
        // Phase 1: this policy is provisioned but not actively used until Key Vault secrets are set.
        tenantId: subscription().tenantId
        objectId: appServicePrincipalId
        permissions: {
          secrets: [
            'get'
            'list'
          ]
        }
      }
    ]
  }
}

// ── Outputs ───────────────────────────────────────────────────────────────────

@description('URI of the provisioned Key Vault — used to construct Key Vault secret references.')
output keyVaultUri string = keyVault.properties.vaultUri

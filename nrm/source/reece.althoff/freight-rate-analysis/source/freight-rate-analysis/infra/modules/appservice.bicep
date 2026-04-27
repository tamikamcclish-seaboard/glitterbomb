// appservice.bicep — App Service Plan (B2 Linux) + App Service (.NET 8 backend API)
// Hosts the ASP.NET Core Minimal API with system-assigned managed identity.
// EasyAuth is configured post-deploy via Azure portal or az webapp auth set (Entra ID provider).
//
// Post-deploy manual steps:
//   1. Configure EasyAuth: az webapp auth update --enabled true --action RedirectToLoginPage
//   2. Set allowed CORS origins to the SWA default hostname (or custom domain after configuration).
//   3. Set the following app settings manually (not committed to source control):
//        EIA_API_KEY                   — EIA.gov API key
//        ENTRA_ADMIN_GROUP_OBJECT_ID   — Entra ID security group Object ID for the admin role
//        Graph:TenantId                — Entra ID tenant ID
//        Graph:ClientId                — App Registration client ID for Graph API proxy
//        Graph:ClientSecret            — App Registration client secret (Phase 2: Key Vault reference)

@description('Base application name used in resource naming.')
param appName string

@description('Target environment name (dev or prod).')
param environmentName string

@description('Azure region for these resources.')
param location string

@description('Application Insights connection string from the monitoring module.')
param appInsightsConnectionString string

@description('Allowed CORS origin URLs (SWA URL). Default is empty — set after SWA deploy. CORS restricted per NF10.')
param allowedCorsOrigins array = []

// Maps environmentName to the ASPNETCORE_ENVIRONMENT value expected by the .NET runtime.
var aspnetcoreEnvironment = environmentName == 'prod' ? 'Production' : 'Development'

// ── App Service Plan ──────────────────────────────────────────────────────────
// Linux B2 plan — 2 vCores, 3.5 GB RAM. Sufficient for PoC load; scale up pre-production if needed.

resource appServicePlan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: 'plan-${appName}-${environmentName}'
  location: location
  tags: {
    environment: environmentName
    project: appName
    owner: 'platform-engineer'
  }
  kind: 'linux'
  sku: {
    name: 'B2'
    tier: 'Basic'
    capacity: 1
  }
  properties: {
    reserved: true // required for Linux-based App Service Plans
  }
}

// ── App Service ───────────────────────────────────────────────────────────────
// .NET 8 backend API. System-assigned managed identity used for Key Vault (Phase 2)
// and Fabric SQL access (Phase 2). HTTPS enforced; FTP disabled; TLS 1.2 minimum.

resource appService 'Microsoft.Web/sites@2023-12-01' = {
  name: 'app-${appName}-api-${environmentName}'
  location: location
  tags: {
    environment: environmentName
    project: appName
    owner: 'platform-engineer'
  }
  identity: {
    type: 'SystemAssigned' // principalId output to main.bicep → keyvault.bicep access policy
  }
  properties: {
    serverFarmId: appServicePlan.id
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'DOTNETCORE|8.0'
      ftpsState: 'Disabled'
      minTlsVersion: '1.2'
      http20Enabled: true
      appSettings: [
        {
          // Wires App Insights telemetry — auto-collected request, dependency, and exception data.
          name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
          value: appInsightsConnectionString
        }
        {
          // Controls which appsettings.json overlay the .NET runtime loads (Development / Production).
          name: 'ASPNETCORE_ENVIRONMENT'
          value: aspnetcoreEnvironment
        }
        // ── Settings to configure manually post-deploy ────────────────────────────────────────────
        // The following settings are NOT included here because their values are environment-specific
        // secrets that must not appear in source control:
        //
        //   EIA_API_KEY                   — EIA diesel price API key
        //                                   (Phase 2: @Microsoft.KeyVault(SecretUri=...))
        //   ENTRA_ADMIN_GROUP_OBJECT_ID   — Object ID of the Entra ID admin security group (NF11)
        //   Graph:TenantId                — Entra ID tenant for Graph API proxy calls
        //   Graph:ClientId                — App Registration client ID for Graph API proxy
        //   Graph:ClientSecret            — App Registration client secret
        //                                   (Phase 2: @Microsoft.KeyVault(SecretUri=...))
        // ─────────────────────────────────────────────────────────────────────────────────────────
      ]
      cors: {
        // CORS restricted to SWA origin only — no wildcard (NF10, SC9).
        // Populate allowedCorsOrigins param with the SWA default hostname after first deploy.
        allowedOrigins: allowedCorsOrigins
        supportCredentials: true // required for SWA built-in auth cookie to be forwarded
      }
    }
  }
}

// ── Outputs ───────────────────────────────────────────────────────────────────

@description('Principal ID of the App Service system-assigned managed identity — passed to keyvault.bicep to create the access policy.')
output appServicePrincipalId string = appService.identity.principalId

@description('Default hostname of the App Service — used as the backend API URL in the SWA linked backend configuration.')
output appServiceDefaultHostname string = appService.properties.defaultHostName

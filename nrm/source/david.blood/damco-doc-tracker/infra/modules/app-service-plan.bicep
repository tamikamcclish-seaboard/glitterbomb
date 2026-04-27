// ────────────────────────────────────────────────────────────────────────────
// Module: Shared App Service Plan
// Provides shared compute for all backend App Services in this environment.
//
// Deployed plans:
//   plan-innovation-nonprod  (East US 2, B1)  → app-innovation-dev, app-innovation-test
//   plan-innovation-prod     (Central US, B1) → app-innovation-prod
// ────────────────────────────────────────────────────────────────────────────

@description('Project area name (e.g. innovation).')
param projectArea string

@description('Environment suffix (nonprod, prod).')
param environmentName string

@description('Azure region.')
param location string

@description('App Service Plan SKU name (B1, S1, P1v3, etc.).')
param skuName string = 'B1'

@description('Resource tags.')
param tags object = {}

// ── Naming (matches deployed resources: plan-<project>-<env>) ─────────────
var planName = 'plan-${projectArea}-${environmentName}'

// ── App Service Plan ───────────────────────────────────────────────────────
resource plan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: planName
  location: location
  tags: tags
  kind: 'app'
  sku: {
    name: skuName
  }
}

// ── Outputs ────────────────────────────────────────────────────────────────
output planId string = plan.id
output planName string = plan.name

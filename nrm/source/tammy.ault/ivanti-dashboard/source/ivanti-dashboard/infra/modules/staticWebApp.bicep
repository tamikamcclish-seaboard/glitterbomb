// ──────────────────────────────────────────────────────────────
// Module: Static Web App (Free tier)
// Hosts React frontend with Entra ID built-in auth
// ──────────────────────────────────────────────────────────────

param namePrefix string
param environment string
param location string
param tags object = {}

var swaName = 'swa-${namePrefix}-${environment}'

resource swa 'Microsoft.Web/staticSites@2023-12-01' = {
  name: swaName
  location: location
  tags: tags
  sku: {
    name: 'Free'
    tier: 'Free'
  }
  properties: {}
}

output id string = swa.id
output name string = swa.name
output defaultHostname string = swa.properties.defaultHostname

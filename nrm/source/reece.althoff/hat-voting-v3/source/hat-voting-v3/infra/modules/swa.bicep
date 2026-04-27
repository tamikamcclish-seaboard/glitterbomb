param location string
param projectName string
param environment string
param appServiceResourceId string

var swaName = 'swa-${projectName}-${environment}'

resource staticWebApp 'Microsoft.Web/staticSites@2023-01-01' = {
  name: swaName
  location: location
  sku: {
    name: 'Standard'
    tier: 'Standard'
  }
  properties: {
    buildProperties: {
      skipGithubActionWorkflowGeneration: true
    }
  }
  tags: {
    environment: environment
    project: projectName
    owner: 'hat-committee'
  }
}

// Links the App Service as the /api/* backend proxy
resource linkedBackend 'Microsoft.Web/staticSites/linkedBackends@2023-01-01' = {
  parent: staticWebApp
  name: 'backend'
  properties: {
    backendResourceId: appServiceResourceId
    region: location
  }
}

output swaUrl string = 'https://${staticWebApp.properties.defaultHostname}'
output swaName string = swaName

// openai.bicep — Azure OpenAI Service with GPT-4o deployment
// App Service MI receives Cognitive Services OpenAI User in main.bicep.

@description('Short environment name (dev or prod)')
param environmentName string

@description('Azure region for all resources')
param location string

@description('GPT-4o capacity in thousands of tokens per minute (10 dev / 40 prod)')
param gpt4oCapacity int

@description('Resource ID of the Log Analytics Workspace for diagnostics')
param logAnalyticsId string

@description('Resource tags applied to all resources')
param tags object

// ─── Azure OpenAI Account ─────────────────────────────────────────────────────

resource openAiAccount 'Microsoft.CognitiveServices/accounts@2024-04-01-preview' = {
  name: 'oai-pit-${environmentName}'
  location: location
  tags: tags
  kind: 'OpenAI'
  sku: {
    name: 'S0'
  }
  properties: {
    customSubDomainName: 'oai-pit-${environmentName}'
    publicNetworkAccess: 'Enabled'
    networkAcls: {
      defaultAction: 'Allow'
    }
    disableLocalAuth: false
  }
}

// ─── GPT-4o Deployment ───────────────────────────────────────────────────────

resource gpt4oDeployment 'Microsoft.CognitiveServices/accounts/deployments@2024-04-01-preview' = {
  parent: openAiAccount
  name: 'gpt-4o'
  sku: {
    name: 'Standard'
    capacity: gpt4oCapacity
  }
  properties: {
    model: {
      format: 'OpenAI'
      name: 'gpt-4o'
      version: '2024-11-20'
    }
    versionUpgradeOption: 'NoAutoUpgrade'
  }
}

// ─── Diagnostic Settings → LAW ───────────────────────────────────────────────

resource openAiDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'oai-pit-${environmentName}-diag'
  scope: openAiAccount
  properties: {
    workspaceId: logAnalyticsId
    logs: [
      {
        category: 'RequestResponse'
        enabled: true
      }
    ]
    metrics: [
      {
        category: 'AllMetrics'
        enabled: true
      }
    ]
  }
}

// ─── Outputs ────────────────────────────────────────────────────────────────

@description('Resource ID of the OpenAI account')
output openAiId string = openAiAccount.id

@description('Endpoint URL of the OpenAI account')
output openAiEndpoint string = openAiAccount.properties.endpoint

@description('Name of the OpenAI account')
output openAiName string = openAiAccount.name

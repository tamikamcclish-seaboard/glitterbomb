using '../main.bicep'

param environmentName = 'dev'
param location = 'eastus'
param tags = {
  environment: 'dev'
  project: 'project-issue-tracker'
  owner: 'platform-engineer'
  costCenter: 'IT-PMO'
}
param sqlAdminLogin = 'pit-sql-admin'
// TODO: Set sqlAdminObjectId to the Object ID of the Entra user or group that will be the SQL Entra admin
param sqlAdminObjectId = ''
// TODO: Set azureClientId to the Application (client) ID of the SWA Entra app registration
param azureClientId = ''
// TODO: Set azureClientSecret to the client secret of the SWA Entra app registration
param azureClientSecret = ''
// TODO: After first deploy, set corsOrigin to the SWA default hostname (e.g. 'https://swa-pit-dev.azurestaticapps.net')
// On initial provision, leave as '' — CORS will be updated on second apply
param corsOrigin = ''

param appServicePlanSku = 'B2'
param sqlDatabaseSku = 'Standard S3'
param zoneRedundant = false
param shortTermBackupRetentionDays = 7
param storageSku = 'Standard_LRS'
param blobSoftDeleteRetentionDays = 7
param softDeleteRetentionInDays = 7
param enablePurgeProtection = false
param gpt4oCapacity = 10
param retentionInDays = 30
param aspnetcoreEnvironment = 'Development'

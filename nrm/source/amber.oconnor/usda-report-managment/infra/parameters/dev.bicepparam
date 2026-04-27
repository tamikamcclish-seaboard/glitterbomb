using '../main.bicep'

param location = 'eastus'
param projectPrefix = 'usda-rpt'
param environment = 'dev'

// TODO (P1 prerequisite): Set sqlAdminObjectId to the object ID of the deploying user or service principal.
// Get it with: az ad signed-in-user show --query id -o tsv
// For a service principal: az ad sp show --id <app-id> --query id -o tsv
// Also update principalType in modules/sql.bicep to 'Application' if deploying via SP.
param sqlAdminObjectId = ''

// TODO (P1 prerequisite): Set sqlAdminLogin to the display name of the Entra ID user or SP.
// Example user: 'Amber OConnor'
// Example SP:   'sp-usda-rpt-deploy'
param sqlAdminLogin = ''

param aspNetCoreEnvironment = 'Development'

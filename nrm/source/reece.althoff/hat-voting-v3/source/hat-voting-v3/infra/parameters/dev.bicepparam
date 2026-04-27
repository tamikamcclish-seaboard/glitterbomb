using '../main.bicep'

param location = 'eastus'
param projectName = 'hatvoting'
param environment = 'dev'
// adminPasswordHash and sessionSecret are @secure() — supply via CLI:
// az deployment group create ... --parameters adminPasswordHash=<hash> sessionSecret=<secret>
// Or use a .env file approach with: az deployment group create ... --parameters @parameters/dev.json

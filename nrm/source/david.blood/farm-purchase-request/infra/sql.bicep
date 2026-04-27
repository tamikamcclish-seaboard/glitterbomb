metadata description = 'Azure SQL Server + Serverless Database module for Farm Purchase Request.'

// Parameters
@description('Location for the SQL resources.')
param location string

@description('Name for the SQL Server.')
param serverName string

@description('Name for the SQL Database.')
param databaseName string

@description('SQL Server administrator login.')
param administratorLogin string

@description('SQL Server administrator password.')
@secure()
param administratorPassword string

@description('Entra ID admin object ID for AAD authentication.')
param entraAdminObjectId string = ''

@description('Entra ID admin display name.')
param entraAdminName string = ''

@description('Tags to apply to resources.')
param tags object = {}

// SQL Server
resource sqlServer 'Microsoft.Sql/servers@2023-08-01-preview' = {
  name: serverName
  location: location
  tags: tags
  properties: {
    administratorLogin: administratorLogin
    administratorLoginPassword: administratorPassword
    minimalTlsVersion: '1.2'
    publicNetworkAccess: 'Enabled'
  }
}

// Entra ID admin (optional)
resource entraAdmin 'Microsoft.Sql/servers/administrators@2023-08-01-preview' = if (!empty(entraAdminObjectId)) {
  name: 'ActiveDirectory'
  parent: sqlServer
  properties: {
    administratorType: 'ActiveDirectory'
    login: entraAdminName
    sid: entraAdminObjectId
    tenantId: subscription().tenantId
  }
}

// Allow Azure services to connect
resource firewallAllowAzure 'Microsoft.Sql/servers/firewallRules@2023-08-01-preview' = {
  name: 'AllowAllWindowsAzureIps'
  parent: sqlServer
  properties: {
    startIpAddress: '0.0.0.0'
    endIpAddress: '0.0.0.0'
  }
}

// Serverless database (auto-pause after 1 hour)
resource sqlDatabase 'Microsoft.Sql/servers/databases@2023-08-01-preview' = {
  name: databaseName
  parent: sqlServer
  location: location
  tags: tags
  sku: {
    name: 'GP_S_Gen5_1'
    tier: 'GeneralPurpose'
  }
  properties: {
    collation: 'SQL_Latin1_General_CP1_CI_AS'
    maxSizeBytes: 1073741824 // 1 GB
    autoPauseDelay: 60 // minutes
    minCapacity: json('0.5')
    requestedBackupStorageRedundancy: 'Local'
  }
}

// Outputs
@description('SQL Server fully qualified domain name.')
output serverFqdn string = sqlServer.properties.fullyQualifiedDomainName

@description('SQL Server resource ID.')
output serverId string = sqlServer.id

@description('SQL Database resource ID.')
output databaseId string = sqlDatabase.id

@description('Connection string (without credentials ΓÇö compose at deployment time).')
output connectionStringTemplate string = 'Server=tcp:${sqlServer.properties.fullyQualifiedDomainName},1433;Initial Catalog=${databaseName};Encrypt=True;TrustServerCertificate=False;Connection Timeout=30;'

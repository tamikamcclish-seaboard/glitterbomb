// ---------------------------------------------------------------------------
// MySQL Flexible Server — Burstable B1ms, version 8.0.21
// ---------------------------------------------------------------------------

@description('Name of the MySQL Flexible Server.')
param name string

@description('Azure region for the resource.')
param location string

@description('Resource tags.')
param tags object

@description('Administrator login name.')
param administratorLogin string

@secure()
@description('Administrator login password.')
param administratorLoginPassword string

@description('Name of the database to create.')
param databaseName string = 'tasktracker'

// ---------------------------------------------------------------------------
// MySQL Flexible Server
// ---------------------------------------------------------------------------

resource mysqlServer 'Microsoft.DBforMySQL/flexibleServers@2023-12-30' = {
  name: name
  location: location
  tags: tags
  sku: {
    name: 'Standard_B1ms'
    tier: 'Burstable'
  }
  properties: {
    version: '8.0.21'
    administratorLogin: administratorLogin
    administratorLoginPassword: administratorLoginPassword
    storage: {
      storageSizeGB: 20
    }
    backup: {
      backupRetentionDays: 7
      geoRedundantBackup: 'Disabled'
    }
  }
}

// ---------------------------------------------------------------------------
// Database
// ---------------------------------------------------------------------------

resource database 'Microsoft.DBforMySQL/flexibleServers/databases@2023-12-30' = {
  parent: mysqlServer
  name: databaseName
  properties: {
    charset: 'utf8mb4'
    collation: 'utf8mb4_unicode_ci'
  }
}

// ---------------------------------------------------------------------------
// Firewall — Allow Azure Services
// ---------------------------------------------------------------------------

resource firewallAllowAzure 'Microsoft.DBforMySQL/flexibleServers/firewallRules@2023-12-30' = {
  parent: mysqlServer
  name: 'AllowAzureServices'
  properties: {
    startIpAddress: '0.0.0.0'
    endIpAddress: '0.0.0.0'
  }
}

// ---------------------------------------------------------------------------
// Server Configuration — enforce TLS
// ---------------------------------------------------------------------------

resource tlsConfig 'Microsoft.DBforMySQL/flexibleServers/configurations@2023-12-30' = {
  parent: mysqlServer
  name: 'require_secure_transport'
  properties: {
    value: 'ON'
    source: 'user-override'
  }
}

// ---------------------------------------------------------------------------
// Outputs
// ---------------------------------------------------------------------------

@description('Fully qualified domain name of the MySQL server.')
output fullyQualifiedDomainName string = mysqlServer.properties.fullyQualifiedDomainName

@description('Name of the database created.')
output databaseName string = database.name

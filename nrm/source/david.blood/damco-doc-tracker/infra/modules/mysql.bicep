// Module: mysql.bicep
// Provisions MySQL Flexible Server (Burstable B1ms) + database + firewall rules

@description('Azure region for all resources')
param location string

@description('Base name for resource naming')
param baseName string

@description('Tags to apply to all resources')
param tags object

@description('MySQL administrator login name')
@secure()
param administratorLogin string

@description('MySQL administrator login password')
@secure()
param administratorPassword string

@description('Comma-separated list of App Service outbound IP addresses')
param appServiceOutboundIps string

@description('Database name')
param databaseName string = 'damcodoctracker'

// --- MySQL Flexible Server ---
resource mysqlServer 'Microsoft.DBforMySQL/flexibleServers@2023-12-30' = {
  name: 'mysql-${baseName}'
  location: location
  tags: tags
  sku: {
    name: 'Standard_B1ms'
    tier: 'Burstable'
  }
  properties: {
    version: '8.0.21'
    administratorLogin: administratorLogin
    administratorLoginPassword: administratorPassword
    storage: {
      storageSizeGB: 20
      autoGrow: 'Enabled'
    }
    backup: {
      backupRetentionDays: 7
      geoRedundantBackup: 'Disabled'
    }
    highAvailability: {
      mode: 'Disabled'
    }
  }
}

// --- Require TLS 1.2 ---
resource mysqlTlsConfig 'Microsoft.DBforMySQL/flexibleServers/configurations@2023-12-30' = {
  parent: mysqlServer
  name: 'tls_version'
  properties: {
    value: 'TLSv1.2'
    source: 'user-override'
  }
}

// --- Require Secure Transport ---
resource mysqlRequireSecureTransport 'Microsoft.DBforMySQL/flexibleServers/configurations@2023-12-30' = {
  parent: mysqlServer
  name: 'require_secure_transport'
  properties: {
    value: 'ON'
    source: 'user-override'
  }
}

// --- Database ---
resource database 'Microsoft.DBforMySQL/flexibleServers/databases@2023-12-30' = {
  parent: mysqlServer
  name: databaseName
  properties: {
    charset: 'utf8mb4'
    collation: 'utf8mb4_unicode_ci'
  }
}

// --- Firewall Rules (one per App Service outbound IP) ---
var outboundIpArray = split(appServiceOutboundIps, ',')

@batchSize(1)
resource firewallRules 'Microsoft.DBforMySQL/flexibleServers/firewallRules@2023-12-30' = [
  for (ip, index) in outboundIpArray: {
    parent: mysqlServer
    name: 'allow-appservice-${index}'
    properties: {
      startIpAddress: trim(ip)
      endIpAddress: trim(ip)
    }
  }
]

// --- Outputs ---
@description('MySQL Flexible Server resource ID')
output mysqlServerId string = mysqlServer.id

@description('MySQL Flexible Server FQDN')
output mysqlServerFqdn string = mysqlServer.properties.fullyQualifiedDomainName

@description('MySQL Flexible Server name')
output mysqlServerName string = mysqlServer.name

@description('MySQL database name')
output mysqlDatabaseName string = database.name

@description('MySQL connection string for Key Vault storage')
#disable-next-line outputs-should-not-contain-secrets
output mysqlConnectionString string = 'Server=${mysqlServer.properties.fullyQualifiedDomainName};Database=${databaseName};Uid=${administratorLogin};Pwd=${administratorPassword};SslMode=Required;'

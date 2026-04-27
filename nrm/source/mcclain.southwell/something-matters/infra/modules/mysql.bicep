// modules/mysql.bicep
// Azure Database for MySQL Flexible Server + database

@description('Environment name (dev or prod)')
param env string

@description('Azure region for all resources')
param location string

@description('Tags to apply to all resources')
param tags object = {}

@description('MySQL administrator login name')
@secure()
param administratorLogin string

@description('MySQL administrator login password')
@secure()
param administratorLoginPassword string

@description('Log Analytics Workspace resource ID for diagnostic settings')
param logAnalyticsWorkspaceId string

// ── MySQL Flexible Server ────────────────────────────────────────────
resource mysqlServer 'Microsoft.DBforMySQL/flexibleServers@2023-12-30' = {
  name: 'mysql-guymon-visitor-${env}'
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
      autoGrow: 'Enabled'
    }
    backup: {
      backupRetentionDays: 7
      geoRedundantBackup: 'Disabled'
    }
  }
}

// ── SSL Configuration ────────────────────────────────────────────────
resource requireSecureTransport 'Microsoft.DBforMySQL/flexibleServers/configurations@2023-12-30' = {
  parent: mysqlServer
  name: 'require_secure_transport'
  properties: {
    value: 'ON'
    source: 'user-override'
  }
}

resource tlsVersion 'Microsoft.DBforMySQL/flexibleServers/configurations@2023-12-30' = {
  parent: mysqlServer
  name: 'tls_version'
  properties: {
    value: 'TLSv1.2'
    source: 'user-override'
  }
}

// ── Database ─────────────────────────────────────────────────────────
resource database 'Microsoft.DBforMySQL/flexibleServers/databases@2023-12-30' = {
  parent: mysqlServer
  name: 'guymon_visitor'
  properties: {
    charset: 'utf8mb4'
    collation: 'utf8mb4_unicode_ci'
  }
}

// ── Firewall Rule — Allow Azure Services ─────────────────────────────
resource firewallAllowAzure 'Microsoft.DBforMySQL/flexibleServers/firewallRules@2023-12-30' = {
  parent: mysqlServer
  name: 'AllowAzureServices'
  properties: {
    startIpAddress: '0.0.0.0'
    endIpAddress: '0.0.0.0'
  }
}

// ── Diagnostic Settings ──────────────────────────────────────────────
resource mysqlDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'diag-mysql'
  scope: mysqlServer
  properties: {
    workspaceId: logAnalyticsWorkspaceId
    logs: [
      {
        category: 'MySqlSlowLogs'
        enabled: true
      }
      {
        category: 'MySqlAuditLogs'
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

// ── Outputs ──────────────────────────────────────────────────────────
@description('MySQL server fully qualified domain name')
output mysqlFqdn string = mysqlServer.properties.fullyQualifiedDomainName

@description('MySQL server resource ID')
output mysqlServerId string = mysqlServer.id

@description('MySQL connection string (without password)')
output mysqlConnectionString string = 'Server=${mysqlServer.properties.fullyQualifiedDomainName};Database=guymon_visitor;Uid=${mysqlServer.properties.administratorLogin};SslMode=Required;'

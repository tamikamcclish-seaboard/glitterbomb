using 'main.bicep'

param env = 'dev'
param location = 'southcentralus'
param mysqlAdminLogin = readEnvironmentVariable('MYSQL_ADMIN_LOGIN', '')
param mysqlAdminPassword = readEnvironmentVariable('MYSQL_ADMIN_PASSWORD', '')

using './main.bicep'

// --- Environment: dev ---
param environment = 'dev'
param baseName = 'damco-doctracker'
param owner = 'Damco Document Tracker'

// Secure parameters — supply at deployment time via --parameters or pipeline variables
// param mysqlAdminLogin = '<supplied-at-deploy-time>'
// param mysqlAdminPassword = '<supplied-at-deploy-time>'

// ──────────────────────────────────────────────────────────────
// Ivanti IT Leadership Dashboard — Parameter File (Production)
// ──────────────────────────────────────────────────────────────
//
// Post-deploy manual steps:
//   1. Populate Key Vault secrets:
//      - ivanti-api-key      → Ivanti API key or token
//      - ivanti-base-url     → Ivanti Neurons API base URL
//      - ivanti-api-secret   → Ivanti API secret (if OAuth)
//   2. Create Entra ID app registration for SWA authentication
//   3. Create Entra ID security group: SG-IvantiDashboard-Users
//      - Add IT Leadership and Service Delivery Managers
//   4. Map security group to SWA custom role (it-leadership)
//      in the Entra ID app registration
//   5. Deploy frontend code to SWA and backend code to Function App
//
// ──────────────────────────────────────────────────────────────

using 'main.bicep'

param namePrefix = 'ivanti-dashboard'
param location = 'centralus'
param environment = 'prod'

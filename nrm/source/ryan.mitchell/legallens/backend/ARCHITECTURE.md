# LegalLens Backend Architecture

## Current State: Local Express Server (v1.0.0)

The current backend is a lightweight Express.js server designed for **local and LAN testing between two machines**. It avoids all cloud dependencies.

### What's Running Now

| Component | Implementation | Details |
|-----------|---------------|---------|
| HTTP Server | Express.js | HTTPS via office-addin-dev-certs |
| AI/LLM | OpenAI SDK (API key) | Direct `openai` npm package, gpt-4o |
| Clause Storage | JSON files on disk | `backend/data/clauses.json` |
| Analysis History | JSON files on disk | `backend/data/analysis-history.json` (last 100) |
| Auth | None | Not needed for 2-person testing |

### How to Run

```bash
cd backend
cp .env.example .env        # Add your OPENAI_API_KEY
npm install
npm run dev                  # tsc + node dist/server.js
```

Both machines point the add-in manifest URLs at the host machine's LAN IP:
```
https://192.168.x.x:3000/taskpane.html
https://192.168.x.x:3000/commands.html
```

### API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/analyze` | Analyze contract text, returns clause-by-clause risk |
| POST | `/api/compare` | Compare two contract versions |
| GET | `/api/library` | List clause library (optional `?category=` filter) |
| POST | `/api/library` | Create a new clause |
| GET | `/api/library/:id` | Get a single clause |
| PUT | `/api/library/:id` | Update a clause |
| DELETE | `/api/library/:id` | Delete a clause |
| GET | `/api/health` | Health check / config status |

---

## Production Target: Azure + Fabric Architecture

The long-term production architecture replaces each local component with an enterprise-grade Azure service. This is documented in the project's design docs (`01-SYSTEM-ARCHITECTURE.md`, `02-DATA-SECURITY.md`).

### Migration Path

| Local (Now) | Production (Future) | Why |
|-------------|---------------------|-----|
| Express.js | **Azure Functions** (serverless) | Auto-scaling, consumption billing, no server management |
| OpenAI API key | **Azure OpenAI** + Managed Identity | No API keys in code, SOC 2 compliant, data stays in Azure tenant |
| JSON files | **Microsoft Fabric SQL** | Relational queries, Power BI integration, audit trail, RBAC |
| No auth | **Entra ID SSO** (MSAL.js) | Enterprise SSO, role-based access, token validation |
| Self-signed certs | **Azure API Management** | Rate limiting, token validation, request routing, analytics |
| LAN access | **Azure CDN** + custom domain | Global edge caching, DDoS protection, TLS 1.3 |

### Production Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│  Word Add-in (React + Fluent UI)                            │
│  ─────────────────────────────────────────────────────────  │
│  Auth: MSAL.js → Entra ID SSO                               │
│  API:  fetch() → Azure API Management                       │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTPS + Bearer Token
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  Azure API Management                                        │
│  • Rate limiting (100 req/min per user)                      │
│  • Token validation (Entra ID)                               │
│  • Request routing to Azure Functions                        │
└──────────────────────┬──────────────────────────────────────┘
                       │
          ┌────────────┼────────────┐
          ▼            ▼            ▼
   ┌───────────┐ ┌──────────┐ ┌──────────┐
   │ /analyze  │ │ /compare │ │ /library │
   │  Function │ │ Function │ │ Function │
   └─────┬─────┘ └────┬─────┘ └────┬─────┘
         │            │             │
         └────────────┼─────────────┘
                      │
         ┌────────────┼────────────┐
         ▼            ▼            ▼
  ┌────────────┐ ┌──────────┐ ┌──────────┐
  │Azure OpenAI│ │ Fabric   │ │ Key      │
  │  (GPT-4o)  │ │ SQL      │ │ Vault    │
  │ Managed ID │ │ Endpoint │ │          │
  └────────────┘ └──────────┘ └──────────┘
```

### What Needs to Happen for Production

1. **Provision Azure Resources**
   - Azure Functions app (Node.js 20, consumption plan)
   - Azure OpenAI resource + GPT-4o deployment
   - Azure API Management (developer tier)
   - Azure Key Vault for secrets
   - Fabric workspace + Lakehouse + SQL endpoint

2. **Switch OpenAI Client**
   - Replace `openai` SDK with `@azure/openai` + `DefaultAzureCredential`
   - The existing `services/openai.ts` (Azure version) is preserved in the repo

3. **Switch Data Layer**
   - Replace `clauseStore.ts` (JSON files) with `fabric.ts` (SQL queries)
   - The existing `services/fabric.ts` (Fabric version) is preserved in the repo
   - Run the DDL scripts in `fabric.ts` to create tables

4. **Add Authentication**
   - Frontend: `authService.ts` already has MSAL.js wired up
   - Backend: Add `@azure/identity` token validation middleware
   - Extract `userId` from JWT for audit trail

5. **Deploy & Configure**
   - GitHub Actions CI/CD pipeline
   - Centralized M365 add-in deployment (admin-managed)
   - Custom domain + TLS certificate
   - Application Insights for monitoring

### Files Preserved for Production Migration

The original Azure-targeted implementations are kept alongside the local ones:

| File | Purpose |
|------|---------|
| `services/openai.ts` | Azure OpenAI with Managed Identity |
| `services/fabric.ts` | Fabric SQL with Entra ID auth |
| `functions/analyze.ts` | Azure Functions handler (analyze) |
| `functions/compare.ts` | Azure Functions handler (compare) |
| `functions/library.ts` | Azure Functions handler (library list/create) |
| `functions/libraryItem.ts` | Azure Functions handler (library CRUD) |
| `functions/health.ts` | Azure Functions health check |
| `models/types.ts` | Shared types (used by both local and production) |
| `services/prompts.ts` | System prompts (used by both local and production) |

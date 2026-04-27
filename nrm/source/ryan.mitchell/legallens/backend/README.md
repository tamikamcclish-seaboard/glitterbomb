# LegalLens Backend

Lightweight Express.js API backend for local and LAN testing of the LegalLens Word add-in. Uses **OpenAI** (API key) for contract analysis and **JSON files** for data storage.

> **Production target:** Azure Functions + Azure OpenAI + Microsoft Fabric SQL.
> See [ARCHITECTURE.md](ARCHITECTURE.md) for the full production migration plan.

## Quick Start

```bash
cd backend
cp .env.example .env        # Add your OPENAI_API_KEY
npm install
npm run dev                  # Builds TypeScript and starts the server
```

The server starts at `https://localhost:3000` with HTTPS (required by Office Add-ins).

## Two-Machine Testing

1. **Machine A** (host): Run the server
2. **Machine B** (tester): Update manifest URLs to Machine A's LAN IP
   ```xml
   <bt:Url id="Taskpane.Url" DefaultValue="https://192.168.x.x:3000/taskpane.html"/>
   ```
3. Both machines must trust the self-signed cert (or use `ngrok` for a public HTTPS URL)

## API Endpoints

```
POST /api/analyze         → Analyze contract text (calls OpenAI GPT-4o)
POST /api/compare         → Compare two contract versions
GET  /api/library         → List clause library (?category=, ?search=)
POST /api/library         → Create a new clause
GET  /api/library/:id     → Get a single clause
PUT  /api/library/:id     → Update a clause
DELETE /api/library/:id   → Delete a clause
GET  /api/health          → Health check / config status
```

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENAI_API_KEY` | **Yes** | — | Your OpenAI API key |
| `OPENAI_MODEL` | No | `gpt-4o` | Model to use |
| `PORT` | No | `3000` | Server port |
| `STATIC_DIR` | No | `../dist` | Path to built frontend |

## Data Storage

Clause library and analysis history are stored in `backend/data/`:
- `clauses.json` — Clause library (seeded with 8 default clauses on first run)
- `analysis-history.json` — Last 100 analysis audit entries

These files are gitignored. Delete them to reset to seed data.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Build and start (one step) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Start from compiled `dist/` |
| `npm run watch` | Watch mode for TypeScript |

## SSL Certificates

Office Add-ins require HTTPS. The server uses certs from `~/.office-addin-dev-certs/`.

If you don't have them:
```bash
npx office-addin-dev-certs install --days 365
```

The server falls back to HTTP if certs aren't found (works for API testing but not for the add-in).

```sql
CREATE TABLE dbo.clause_library (
  id            VARCHAR(50)   PRIMARY KEY,
  category      VARCHAR(50)   NOT NULL,
  subcategory   VARCHAR(100),
  position_tier VARCHAR(20)   NOT NULL,
  title         VARCHAR(200)  NOT NULL,
  clause_text   VARCHAR(MAX)  NOT NULL,
  summary       VARCHAR(500),
  tags          VARCHAR(500),
  usage_count   INT           DEFAULT 0,
  created_by    VARCHAR(100),
  created_at    DATETIME2     DEFAULT GETDATE(),
  updated_at    DATETIME2     DEFAULT GETDATE()
);

CREATE TABLE dbo.analysis_history (
  id              VARCHAR(50)   PRIMARY KEY,
  document_hash   VARCHAR(100)  NOT NULL,
  risk_score      INT           NOT NULL,
  risk_level      VARCHAR(20)   NOT NULL,
  clauses_analyzed INT          NOT NULL,
  clauses_flagged  INT          NOT NULL,
  result_json     VARCHAR(MAX)  NOT NULL,
  analyzed_by     VARCHAR(100),
  analyzed_at     DATETIME2     DEFAULT GETDATE()
);
```

4. Copy the **SQL connection endpoint** from Lakehouse Settings (looks like `abc123.datawarehouse.fabric.microsoft.com`)

### 3. Configure settings

Copy `.env.example` and update `local.settings.json`:

```json
{
  "Values": {
    "AZURE_OPENAI_ENDPOINT": "https://your-resource.openai.azure.com/",
    "AZURE_OPENAI_DEPLOYMENT": "gpt-4o",
    "FABRIC_SQL_SERVER": "your-workspace.datawarehouse.fabric.microsoft.com",
    "FABRIC_SQL_DATABASE": "LegalLens"
  }
}
```

### 4. Run locally

```bash
npm run dev
```

The API starts at `http://localhost:7071/api/`.

Test it:
```bash
curl http://localhost:7071/api/health
```

## Deploy to Azure

### Create the Function App

```bash
az group create --name rg-legallens --location centralus

az storage account create --name stlegallens \
  --resource-group rg-legallens --sku Standard_LRS

az functionapp create --name legallens \
  --resource-group rg-legallens \
  --storage-account stlegallens \
  --consumption-plan-location centralus \
  --runtime node --runtime-version 20 \
  --functions-version 4
```

### Enable Managed Identity

```bash
# Turn on system-assigned managed identity
az functionapp identity assign --name legallens --resource-group rg-legallens

# Grant it access to Azure OpenAI
PRINCIPAL_ID=$(az functionapp identity show --name legallens --resource-group rg-legallens --query principalId -o tsv)

az role assignment create \
  --assignee $PRINCIPAL_ID \
  --role "Cognitive Services OpenAI User" \
  --scope /subscriptions/YOUR_SUB/resourceGroups/rg-legallens/providers/Microsoft.CognitiveServices/accounts/legallens-openai
```

Then add the Function App's managed identity as a **Member** in your Fabric workspace (Workspace → Manage access → Add).

### Push app settings

```bash
az functionapp config appsettings set --name legallens \
  --resource-group rg-legallens --settings \
  AZURE_OPENAI_ENDPOINT="https://legallens-openai.openai.azure.com/" \
  AZURE_OPENAI_DEPLOYMENT="gpt-4o" \
  FABRIC_SQL_SERVER="your-workspace.datawarehouse.fabric.microsoft.com" \
  FABRIC_SQL_DATABASE="LegalLens"
```

### Deploy

```bash
npm run build
func azure functionapp publish legallens
```

### Update the frontend

In the frontend's `.env` or webpack config, set:
```
API_BASE_URL=https://legallens.azurewebsites.net/api
```

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/analyze` | Analyze contract text, returns risk assessment |
| `POST` | `/api/compare` | Compare two contract versions |
| `GET` | `/api/library` | List clause templates (optional `?category=` or `?search=`) |
| `POST` | `/api/library` | Create a new clause template |
| `GET` | `/api/library/{id}` | Get a single clause |
| `PUT` | `/api/library/{id}` | Update a clause |
| `DELETE` | `/api/library/{id}` | Delete a clause |
| `GET` | `/api/health` | Health check |

## Security Notes

- **No API keys in code** — uses `DefaultAzureCredential` (Managed Identity in Azure, CLI credentials locally)
- **Auth level** is currently `anonymous` for development — switch to Entra ID validation before production
- **CORS** is restricted to the add-in's origin
- Fabric connection uses Entra ID token auth, not SQL passwords

## Power BI Integration

Since analysis history lives in Fabric's `dbo.analysis_history` table, you can build Power BI reports directly on it:

- Contract risk score trends over time
- Most frequently flagged clause categories
- Average risk by contract type
- Escalation rates

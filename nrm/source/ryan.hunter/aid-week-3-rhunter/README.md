# Supply Allocation Guidance for Farms

A demo-ready prototype that enforces and explains supply eligibility rules, preventing farms from ordering inappropriate supplies based on farm type, equipment, and certifications.

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                   React Frontend                     │
│  ┌──────────┐ ┌──────┐ ┌────────────┐ ┌──────────┐ │
│  │ Catalog   │ │ Cart │ │ Bulk Order │ │  Admin   │ │
│  │ + Search  │ │      │ │            │ │  Panel   │ │
│  └────┬──────┘ └──┬───┘ └─────┬──────┘ └────┬─────┘ │
│       │           │           │              │       │
│  ┌────┴───────────┴───────────┴──────────────┴─────┐ │
│  │          Auth Context  |  Cart Context          │ │
│  └─────────────────────┬───────────────────────────┘ │
└────────────────────────┼─────────────────────────────┘
                         │  HTTP (REST API)
┌────────────────────────┼─────────────────────────────┐
│                Express Backend                        │
│  ┌─────────────────────┴───────────────────────────┐ │
│  │              API Routes                          │ │
│  │  /api/farms  /api/supplies  /api/orders  /admin  │ │
│  └─────────────────────┬───────────────────────────┘ │
│  ┌─────────────────────┴───────────────────────────┐ │
│  │         Eligibility Service (centralized)        │ │
│  │   Evaluates farm type, equipment, certifications │ │
│  └─────────────────────┬───────────────────────────┘ │
│  ┌─────────────────────┴───────────────────────────┐ │
│  │            JSON File Data Store                  │ │
│  │   farms.json | supplies.json | rules.json        │ │
│  └─────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

## Data Model

| Entity               | Key Fields                                                        |
|----------------------|-------------------------------------------------------------------|
| Farm                 | id, name, farmType, location, equipment[], certifications[]       |
| SupplyItem           | id, name, description, category, unit, pricePerUnit               |
| SupplyEligibilityRule| id, supplyItemId, ruleType, allowedValues/requiredValues, explanation |
| Order                | id, farmId, items[], total, status, createdAt                     |
| OrderLineItem        | supplyItemId, name, quantity, unit, pricePerUnit, lineTotal       |

## Eligibility Rule Types

| ruleType      | Logic                                                      |
|---------------|-----------------------------------------------------------|
| farmType      | Farm's type must be in `allowedValues` list                |
| equipment     | Farm must have all items in `requiredValues`               |
| certification | Farm must hold all certifications in `requiredValues`      |

## API Endpoints

| Method | Endpoint              | Description                                    |
|--------|-----------------------|------------------------------------------------|
| GET    | /api/farms            | List all farms                                 |
| GET    | /api/farms/:id        | Get farm by ID                                 |
| GET    | /api/supplies?farmId= | Get supplies with eligibility for a farm       |
| POST   | /api/orders           | Submit order (validates eligibility)           |
| GET    | /api/orders?farmId=   | Get orders for a farm                          |
| GET    | /api/admin/farms      | Admin: list farms                              |
| POST   | /api/admin/farms      | Admin: create farm                             |
| PUT    | /api/admin/farms/:id  | Admin: update farm                             |
| DELETE | /api/admin/farms/:id  | Admin: delete farm                             |
| GET    | /api/admin/supplies   | Admin: list supplies                           |
| POST   | /api/admin/supplies   | Admin: create supply                           |
| PUT    | /api/admin/supplies/:id | Admin: update supply                         |
| DELETE | /api/admin/supplies/:id | Admin: delete supply                         |
| GET    | /api/admin/rules      | Admin: list rules                              |
| POST   | /api/admin/rules      | Admin: create rule                             |
| PUT    | /api/admin/rules/:id  | Admin: update rule                             |
| DELETE | /api/admin/rules/:id  | Admin: delete rule                             |

## Running the App

```bash
# Terminal 1 — Backend
cd backend
npm install
npm run dev        # starts on http://localhost:3001

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev        # starts on http://localhost:3000 (proxies /api to backend)
```

## Demo Flow

1. **Switch farms** using the dropdown in the navbar to see different eligibility results
2. **Browse catalog** — eligible items have green borders, restricted items show red warnings
3. **Search/filter** by name or category
4. **Add to cart** only eligible items, then submit
5. **Bulk order** multiple items at once from a form
6. **Switch to Admin** role to manage farms, supplies, and eligibility rules
7. **Create a new rule** and watch the catalog update restrictions in real-time

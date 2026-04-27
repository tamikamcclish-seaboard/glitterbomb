# AD Explorer

A web application for querying Active Directory to view user accounts, group memberships, access permissions, and account status.

## Architecture

- **Server:** Node.js + Express + TypeScript with `ldapts` for LDAP queries
- **Client:** React + TypeScript with Vite

## Setup

### 1. Configure Environment

Copy `.env.example` to `server/.env` and fill in your AD/LDAP connection details:

```
LDAP_URL=ldap://your-dc.company.com
LDAP_BASE_DN=DC=company,DC=com
LDAP_BIND_DN=your-ad-username@company.com
LDAP_BIND_PASSWORD=your-password
PORT=3001
```

### 2. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Start Development

**Server** (port 3001):
```bash
cd server && npm run dev
```

**Client** (port 5173):
```bash
cd client && npm run dev
```

Open http://localhost:5173 in your browser.

## Features

- Search users by name, email, or username
- View detailed profile attributes (name, email, phone, title, department, etc.)
- View group memberships with descriptions
- View account status (enabled/disabled, locked, password expiry, last logon)

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Connection health check |
| GET | `/api/users/search?q=query` | Search users (minimum 2 characters) |
| GET | `/api/users/:samAccountName` | Get full user details |

## Security Notes

- Uses read-only LDAP bind credentials
- LDAP filter inputs are escaped to prevent injection
- Credentials are stored in `.env` (never committed)

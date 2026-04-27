# Business Process Flow Generator — Phase 2 Web UI

Local desktop deployment for generating process flow diagrams from documents, text, or chat.

## Quick Start

### Prerequisites
- Python 3.11+ (Phase 1 CLI)
- Node.js 20+
- npm 10+

### 1. Start the Backend Server

```bash
cd backend
npm install
npm start
```

Backend runs on `http://localhost:5000`

### 2. Start the Frontend Dev Server (new terminal)

```bash
cd frontend
npm install
npm start
```

Frontend runs on `http://localhost:3000`

### 3. Open in Browser

Navigate to `http://localhost:3000` and start uploading documents or describing processes.

---

## Features

- **Upload Document** — Support for .docx, .xlsx, .txt, .pdf (max 10 MB)
- **Paste Text** — Copy-paste meeting notes or process descriptions (max 5,000 chars)
- **Chat Description** — Describe your workflow in natural language
- **Diagram Preview** — Live preview of generated flow diagrams (SVG)
- **Export to Visio** — Download as .vdx file for editing in Microsoft Visio
- **Error Handling** — User-friendly error messages with retry options

---

## Project Structure

```
web/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.tsx
│   │   │   ├── FileUploader.tsx
│   │   │   ├── TextPaste.tsx
│   │   │   ├── ChatInput.tsx
│   │   │   ├── DiagramPreview.tsx
│   │   │   ├── ProcessingState.tsx
│   │   │   ├── ExportDialog.tsx
│   │   │   └── ErrorState.tsx
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── api.ts
│   │   └── styles.css
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   │   ├── upload.ts
│   │   │   ├── paste.ts
│   │   │   ├── chat.ts
│   │   │   ├── diagrams.ts
│   │   │   └── export.ts
│   │   ├── services/
│   │   │   ├── pythonCli.ts
│   │   │   ├── database.ts
│   │   │   └── fileHandler.ts
│   │   ├── utils/
│   │   │   └── errorHandler.ts
│   │   └── index.ts
│   ├── tsconfig.json
│   └── package.json
│
└── .env.local
```

---

## Environment Configuration

Create a `.env.local` file at the workspace root:

```ini
# Backend (Node.js)
BACKEND_PORT=5000
DATABASE_PATH=./data/bpfg.db
PYTHON_EXE=python
PYTHON_CLI_PATH=./src

# Frontend
VITE_API_URL=http://localhost:5000/api
```

---

## Troubleshooting

### "Python CLI not found"
Ensure Python 3.11+ is installed and `python` is in your PATH.
Test: `python --version`

### "Port :5000 already in use"
Change `BACKEND_PORT` in `.env.local` and update frontend proxy config in `vite.config.ts`

### "Cannot import src.cli"
Ensure you're running the backend from the workspace root, not from `/web/backend/`

### Diagram not generating
Check backend logs for Python errors. Re-run with `--provider none` stub mode or set valid LLM credentials.

---

## Development Commands

**Frontend:**
- `npm start` — Dev server with hot reload (port 3000)
- `npm run build` — Production build
- `npm run lint` — Type check

**Backend:**
- `npm start` — Dev server with auto-reload (port 5000)
- `npm run build` — Transpile TypeScript to JS
- `npm run dev` — Watch mode for development

---

## Success Criteria (MVP)

✅ React UI loads on http://localhost:3000
✅ Upload .txt file → processing → diagram preview
✅ Paste text → processing → diagram preview
✅ Chat description → processing → diagram preview
✅ Click export → .vdx file downloads
✅ Errors display gracefully (no 500 crashes)
✅ Backend logs show Python CLI being called

---

## Next Iteration (Post-MVP)

- [ ] Unit tests (Vitest for React, Jest for Node.js)
- [ ] Accessibility audit (WCAG 2.1 AA)
- [ ] Performance optimization (code splitting, lazy loading)
- [ ] Production build & deployment
- [ ] Database query optimization
- [ ] Responsive mobile design refinement
- [ ] Diagram history / persistence UI

---

**Built on:** React 19 + Vite + Express + SQLite (Local only, no auth)

# Setup Instructions — Business Process Flow Generator Phase 2

## ⚡ Quick Summary

**What's been built:**
- React 19 frontend (Vite + TypeScript + Tailwind CSS)
- Node.js Express backend (SQLite database)
- 3 input methods: Upload documents, Paste text, Chat descriptions
- Complete API routes for diagram generation
- Python Phase 1 CLI integration via subprocess
- Responsive error handling and processing UI

**Time to working app:** ~5-10 minutes (after Node.js install)

---

## 📋 Prerequisites

### Must Have (Not Installed Yet)
- **Node.js 20+** — https://nodejs.org/
- **Python 3.11+** — https://www.python.org/downloads/

### Already Installed
- Git
- Visual Studio Code

---

## 🔧 Installation Steps

### Step 1: Install Node.js (if not already installed)

1. Visit **https://nodejs.org/**
2. Download **Node.js 20 LTS** (not Current)
3. Run the installer:
   - ✓ Default options
   - ✓ **Important:** Check "Add to PATH" during installation
   - ✓ Complete installation
4. **Restart PowerShell** after installation
5. Verify: `node --version` and `npm --version`

### Step 2: Install Python (if not already installed)

1. Visit **https://www.python.org/downloads/**
2. Download **Python 3.11+** 
3. Run the installer:
   - ✓ Check "Add Python to PATH" (**very important**)
   - ✓ Click "Install Now"
4. **Restart PowerShell** after installation
5. Verify: `python --version`

### Step 3: Automatic Setup

**Option A: Run the setup batch file**
```bash
cd web
setup.bat
```

**Option B: Manual setup (PowerShell)**
```powershell
# Backend
cd web\backend
npm install

# Frontend (new terminal)
cd web\frontend
npm install
```

---

## ▶️ Running the Application

### Terminal 1: Start Backend (Express on :5000)
```powershell
cd web\backend
npm start
```

Expected output:
```
╔════════════════════════════════════════════════════════════╗
║ ✓ Backend Server Running                                   ║
║                                                            ║
║ 📍 http://localhost:5000                                   ║
│ 🔗 API: http://localhost:5000/api                         ║
│ 💊 Health: http://localhost:5000/health                   ║
│                                                            ║
│ Frontend should be running on http://localhost:3000       ║
╚════════════════════════════════════════════════════════════╝
```

### Terminal 2: Start Frontend (React on :3000)
```powershell
cd web\frontend
npm start
```

Expected output:
```
  ➜  Local:   http://localhost:3000/
  ➜  press q to quit
```

### Terminal 3: Open in Browser
Navigate to **http://localhost:3000**

---

## ✅ Success Checklist

After starting both servers:
- [ ] Frontend loads at http://localhost:3000
- [ ] See "Business Process Flow Generator" header
- [ ] Three tabs visible: Upload, Paste, Chat
- [ ] Backend health check works: http://localhost:5000/health

---

## 🧪 Test the MVP

### Test 1: Upload a Text File
1. Click **"Upload Document"** tab
2. Drag-drop a TXT file or click "Choose File"
3. Click **"Generate Diagram"**
4. See **Processing State** with spinner (10-20 sec)
5. See **Diagram Preview** with flow chart
6. Click **"Export to Visio (.vdx)"**
7. File downloads: `diagram-<id>.vdx`

### Test 2: Paste Text
1. Click **"Paste Text"** tab
2. Paste this example:
   ```
   HR receives new hire request from department manager.
   HR reviews qualifications and approves or rejects.
   If approved, IT provisions username and email.
   If rejected, manager is notified.
   ```
3. Click **"Generate Diagram"**
4. See diagram preview
5. Click export

### Test 3: Chat Description
1. Click **"Chat Description"** tab
2. Type:
   ```
   Vendor sends invoice. Finance checks budget. 
   If approved, payment is processed. 
   If rejected, vendor is notified.
   ```
3. Click **"Send & Generate Diagram"**
4. See diagram and export

---

## 🐳 Project Structure

```
web/
├── README.md              ← Main documentation
├── setup.bat              ← Automated setup script
├── setup.ps1              ← PowerShell setup script
├── .env.local             ← Shared configuration
│
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── api.ts         ← Backend API client
│   │   ├── styles.css     ← Tailwind + custom
│   │   └── components/
│   │       ├── Dashboard.tsx
│   │       ├── FileUploader.tsx
│   │       ├── TextPaste.tsx
│   │       ├── ChatInput.tsx
│   │       ├── DiagramPreview.tsx
│   │       ├── ProcessingState.tsx
│   │       ├── ExportDialog.tsx
│   │       └── ErrorState.tsx
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── index.ts       ← Express server entry
│   │   ├── routes/
│   │   │   ├── upload.ts  ← POST /api/upload
│   │   │   ├── paste.ts   ← POST /api/paste
│   │   │   ├── chat.ts    ← POST /api/chat
│   │   │   ├── diagrams.ts ← GET /api/diagrams
│   │   │   └── export.ts  ← POST /api/export
│   │   ├── services/
│   │   │   ├── database.ts      ← SQLite queries
│   │   │   ├── pythonCli.ts     ← Phase 1 CLI wrapper
│   │   │   └── fileHandler.ts   ← File upload handling
│   │   └── utils/
│   │       └── errorHandler.ts
│   ├── tsconfig.json
│   └── package.json
│
└── data/              ← Created at runtime
    ├── bpfg.db        ← SQLite database
    ├── uploads/       ← Uploaded files
    └── outputs/       ← Generated .vdx files
```

---

## 🐞 Troubleshooting

### "npm: The term 'npm' is not recognized"
**Solution:** Install Node.js 20+ from https://nodejs.org/ and restart PowerShell

### "Python module 'src.cli' not found"
**Solution:** Check that Python phase 1 CLI is installed (in `./src/` directory) and Python is in PATH

### "Port :5000 already in use"
**Solution:** Kill existing process or change `BACKEND_PORT` in `/web/.env.local`

### "Cannot find database at ./data/bpfg.db"
**Solution:** Backend will create it automatically on first run. Check folder permissions.

### "Diagram not generating"
**Solutions:**
1. Check backend console for Python CLI errors
2. Ensure Python 3.11+ is installed
3. Verify Phase 1 CLI in `./src/` exists
4. Try with `--provider none` (stub mode) by default

### Frontend doesn't connect to backend
**Solution:** Ensure both servers are running:
- Backend: http://localhost:5000/health should return `{"status": "ok"}`
- Frontend: Check Network tab in browser DevTools

---

## 📊 Expected Behavior

### Successful Upload Flow
```
User selects file
         ↓
Frontend calls POST /api/upload (multipart/form-data)
         ↓
Backend receives file → spawns Python CLI
         ↓
Python CLI: python -m src.cli --upload <file> --output <path>
         ↓
CLI generates diagram.vdx → written to disk
         ↓
Backend reads .vdx binary → stores in SQLite
         ↓
Backend generates preview SVG → returns to frontend
         ↓
Frontend displays DiagramPreview with export button
         ↓
User clicks "Export to Visio"
         ↓
Frontend calls POST /api/export with diagram ID
         ↓
Backend returns .vdx file as download (Content-Disposition: attachment)
         ↓
Browser saves: diagram-<id>.vdx
```

---

## 🎯 Success Criteria (MVP Complete When)

✅ React UI loads and displays 3 tabs (Upload, Paste, Chat)
✅ File upload → shows processing state → displays diagram preview
✅ Paste text → shows processing state → displays diagram preview
✅ Chat description → shows processing state → displays diagram preview
✅ Export button downloads .vdx file (can open in Visio)
✅ Errors display gracefully (no 500 crashes)
✅ Backend logs show Python CLI being invoked

---

## 📝 Environment Variables

Edit `/web/.env.local` to customize:

```ini
# Backend
BACKEND_PORT=5000                          # Express port
DATABASE_PATH=./data/bpfg.db              # SQLite location
PYTHON_EXE=python                         # Python executable
PYTHON_CLI_PATH=./src                     # Phase 1 CLI location

# Frontend
VITE_API_URL=http://localhost:5000/api    # Backend API URL

# Phase 1 CLI
LLM_PROVIDER=none                         # For MVP testing (no LLM call)
```

---

## 🚀 Next Iteration (Post-MVP)

- [ ] Unit tests (Vitest + Jest)
- [ ] Accessibility audit (WCAG 2.1 AA)
- [ ] Production builds & deployment
- [ ] Docker containerization
- [ ] CI/CD pipeline integration
- [ ] Database query optimization
- [ ] Responsive mobile refinement
- [ ] Diagram history/persistence UI
- [ ] Real LLM provider integration (Claude / Azure OpenAI)

---

## 📞 Support

For issues, check:
1. Backend console for Python CLI errors
2. Browser DevTools Network tab for API errors
3. Database file permissions
4. Node.js and Python PATH
5. Firewall blocking ports 3000/5000

**Happy diagramming! 🎉**

# Quick Start — 3 Minutes to a Working Web UI

## Prerequisites
- Install **Node.js 20+** from https://nodejs.org/
- Install **Python 3.11+** from https://www.python.org/
- **Restart PowerShell** after each install
- Verify with: `node --version` and `python --version`

## Run It (3 Terminal Windows)

### Terminal 1: Install & Start Backend
```powershell
cd C:\Users\ryan.hunter\source\repos\business-process-flow-generator\web\backend
npm install
npm start
```
👀 Wait for: `Backend Server Running — http://localhost:5000`

### Terminal 2: Install & Start Frontend
```powershell
cd C:\Users\ryan.hunter\source\repos\business-process-flow-generator\web\frontend
npm install
npm start
```
👀 Wait for: `Local: http://localhost:3000/`

### Terminal 3: Open Browser
```
http://localhost:3000
```

---

## ✅ It Works When You See

1. ✓ Page loads with blue header: "Business Process Flow Generator"
2. ✓ Three tabs: "📄 Upload Document", "📋 Paste Text", "💬 Chat Description"
3. ✓ Upload or Paste content → Click "Generate Diagram"
4. ✓ Spinner appears for 10-20 seconds
5. ✓ Diagram preview displays
6. ✓ Click "Export to Visio (.vdx)" → File downloads

---

## 🧪 Quick Test

### Paste This Text
Tab: **"Paste Text"**

```
Employee submits request for leave approval.
Manager reviews the request.
If approved, HR processes the leave and updates payroll.
If rejected, HR notifies the employee.
```

Click **"Generate Diagram"** → Watch processing → See diagram → Export .vdx

---

## 📞 Stuck?

- ❌ `npm: command not found` → Install Node.js 20+ and restart PowerShell
- ❌ Port 5000 in use → Kill other Express processes or edit `/web/.env.local`
- ❌ "Python module not found" → Install Python 3.11+ and restart

---

**Full guide:** See `/web/SETUP.md`

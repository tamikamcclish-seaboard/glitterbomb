# Linker — Personal Link & File Organizer

A desktop application for organizing links to files and web URLs in a hierarchical tree structure. Built with Electron, React, and TypeScript.

## Features

- **Hierarchical tree** — organize links in nested groups (folders) up to 4+ levels deep
- **Drag-and-drop ingest** — drag files from Explorer or URLs from your browser directly into the tree
- **Link detail panel** — editable name, tags, notes, and clickable URL with "Go to Link" button
- **Real-time search** — filter the tree by name, URL, tags, or notes as you type
- **Context menu** — right-click to create groups, rename, or delete nodes
- **Drag-and-drop reorder** — move links and groups within the tree
- **Import/Export** — save and load your link tree as JSON files
- **Auto-save** — changes are automatically persisted to a JSON file
- **OneDrive sync** — data file defaults to your OneDrive folder for cross-device sync

## Prerequisites

- [Node.js](https://nodejs.org/) 20.x or later
- npm 10.x or later

## Install

```bash
cd source/linker
npm install
```

## Development

```bash
npm run dev
```

This launches the Electron app with Vite hot module replacement for the renderer process.

## Build

```bash
npm run make
```

Produces a Windows `.exe` installer in the `out/make/` directory.

## Test

```bash
npm test
```

Runs the full Vitest test suite (unit + integration tests).

## Type Check

```bash
npm run typecheck
```

## Project Structure

```
source/linker/
├── src/
│   ├── main/               # Electron main process
│   │   ├── main.ts          # App entry point, window creation, single instance
│   │   ├── preload.ts       # contextBridge API for renderer
│   │   ├── menu.ts          # Application menu (File, Edit, View)
│   │   ├── data/
│   │   │   └── seed-data.ts # Default tree data for first launch
│   │   ├── handlers/
│   │   │   └── ipc-handlers.ts # IPC channel handlers
│   │   └── services/
│   │       ├── data-service.ts       # JSON file read/write (atomic)
│   │       ├── config-service.ts     # App configuration via electron-store
│   │       └── onedrive-resolver.ts  # OneDrive path detection
│   ├── renderer/            # React UI (renderer process)
│   │   ├── App.tsx           # Root component with full app wiring
│   │   ├── index.tsx         # React DOM entry point
│   │   ├── index.html        # HTML template
│   │   ├── components/
│   │   │   ├── GradientHeader.tsx     # App header with toolbar
│   │   │   ├── SplitLayout.tsx        # Resizable two-panel layout
│   │   │   ├── TreePanel.tsx          # Tree container with DnD
│   │   │   ├── TreeNode.tsx           # Recursive tree node
│   │   │   ├── DetailPanel.tsx        # Link metadata editor
│   │   │   ├── SearchBar.tsx          # Real-time search/filter
│   │   │   ├── ContextMenu.tsx        # Right-click menu
│   │   │   ├── EmptyState.tsx         # Placeholder when no selection
│   │   │   ├── DeleteConfirmDialog.tsx
│   │   │   ├── ImportDialog.tsx
│   │   │   └── ui/                    # Reusable UI components
│   │   ├── store/
│   │   │   ├── tree-store.ts  # Zustand state management
│   │   │   ├── selectors.ts   # Derived state selectors
│   │   │   └── tree-utils.ts  # Pure tree manipulation helpers
│   │   ├── styles/
│   │   │   └── global.css     # Design tokens and base styles
│   │   └── types/
│   │       └── linker-api.d.ts # Window.linkerAPI type declaration
│   └── shared/              # Types shared by main + renderer
│       └── types/
│           ├── linker-data.ts  # TreeNode, LinkerData interfaces
│           ├── ipc-channels.ts # IPC channel constants, LinkerAPI
│           └── index.ts        # Barrel export
├── forge.config.ts          # Electron Forge configuration
├── vitest.config.ts         # Test configuration
├── tsconfig.json            # TypeScript configuration
├── vite.main.config.ts      # Vite config for main process
├── vite.preload.config.ts   # Vite config for preload script
├── vite.renderer.config.ts  # Vite config for renderer process
└── package.json
```

## Data Storage

On first launch, Linker creates a `linker-data.json` file with sample data. The default location is:

- **OneDrive detected:** `{OneDrive}/Linker/linker-data.json`
- **No OneDrive:** `{Home}/Linker/linker-data.json`

The file is written atomically (temp file + rename) to prevent corruption.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Shell | Electron 33 |
| UI | React 19 + TypeScript 5 |
| State | Zustand 5 |
| Build | Electron Forge 7 + Vite 6 |
| Tests | Vitest 4 + React Testing Library |

## Security

- `nodeIntegration: false`, `contextIsolation: true`
- All Node.js APIs accessed through a typed `contextBridge` preload script
- URL validation before `shell.openExternal`
- Path traversal prevention on file operations
- Atomic file writes to prevent data corruption

## License

Private — personal utility.

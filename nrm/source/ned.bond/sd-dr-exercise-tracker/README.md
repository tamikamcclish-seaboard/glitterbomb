# SD DR Exercise Tracker

A Vite + React web application for initiating and tracking Solutions Delivery disaster recovery exercises from the `VPG_Layout` worksheet in `VPG_Layout.xlsx`.

## What the app does

- Imports the `VPG_Layout` worksheet and groups servers by VPG/application.
- Hides workbook rows whose notes or description indicate the server is being decommissioned.
- Identifies Solutions Delivery applications when at least one row in the VPG has `Owner/Team` matching `SD` or `Solutions Delivery`.
- Lets you define the DR readiness date, exercise start date, and exercise end date.
- Lets you select the application groups to include in the exercise.
- Shows every associated server that needs to be available in DR.
- Tracks per-application readiness status and notes in browser local storage.

## Current workbook result

The current workbook import produces:

- 20 applications after workbook exclusions
- 5 applications with at least one Solutions Delivery-owned server
- 97 associated servers after decommissioned rows are hidden

## Scripts

- `npm run dev` regenerates the workbook JSON and starts the local Vite dev server.
- `npm run build` regenerates the workbook JSON and creates the production bundle in `dist/`.
- `npm run test` regenerates the workbook JSON and runs the Vitest suite.
- `npm run import-data` reads `VPG_Layout.xlsx` and rewrites `src/data/vpgLayout.json`.

## Running locally

```bash
npm install
npm run dev
```

## Data import notes

- The workbook source file remains `VPG_Layout.xlsx` in the repository root.
- The generated JSON file is written to `src/data/vpgLayout.json` and is excluded from git because it can be regenerated.
- Rows flagged as decommissioned are excluded during import, so they do not appear in search, selection, or manifest views.
- If the workbook changes, rerun `npm run import-data` or any of the normal scripts above.

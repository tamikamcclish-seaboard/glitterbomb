import ExcelJS from 'exceljs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const workspaceRoot = path.resolve(__dirname, '..');
const workbookPath = path.join(workspaceRoot, 'VPG_Layout.xlsx');
const outputPath = path.join(workspaceRoot, 'src', 'data', 'vpgLayout.json');
const sheetName = 'VPG_Layout';
const ownerPattern = /\bsd\b|solutions delivery/i;
const decommissionPattern = /decommission|requested to be removed/i;

// Applications excluded from the tracker by name (case-insensitive, exact match after trim)
const excludedApplications = new Set([
  'ad_pki_kms',
  'auth_connectors',
  'infor_cdp',
  'bucs',
  'sql_masterdata',
  'idera',
  'idera ',   // trailing-space variant present in workbook
  'exchange',
  'finance',
  'security',
  'print',
  'sotg_wrk',
  'sailpoint',
  'ise',
  'uipath',
  'dochauler',
  '???',
]);

function normalizeValue(value) {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === 'object' && 'result' in value) {
    return normalizeValue(value.result);
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  return value;
}

function normalizeOrder(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (typeof value === 'number') {
    return value;
  }

  const numericValue = Number(String(value).trim());
  return Number.isFinite(numericValue) ? numericValue : String(value).trim();
}

function orderRank(value) {
  if (typeof value === 'number') {
    return value;
  }

  if (typeof value === 'string') {
    const numericValue = Number(value);
    if (Number.isFinite(numericValue)) {
      return numericValue;
    }
  }

  return Number.MAX_SAFE_INTEGER;
}

function createApplicationId(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function isSolutionsDeliveryOwner(owner) {
  return typeof owner === 'string' && ownerPattern.test(owner);
}

function isDecommissionedServer(record) {
  const notes = typeof record['Notes'] === 'string' ? record['Notes'] : '';
  const description = typeof record['Server Description'] === 'string' ? record['Server Description'] : '';
  return decommissionPattern.test(`${notes} ${description}`);
}

function compareApplications(left, right) {
  const leftOrder = left.vpgBootOrder ?? Number.MAX_SAFE_INTEGER;
  const rightOrder = right.vpgBootOrder ?? Number.MAX_SAFE_INTEGER;

  if (leftOrder !== rightOrder) {
    return leftOrder - rightOrder;
  }

  return left.name.localeCompare(right.name);
}

function compareServers(left, right) {
  const bootComparison = orderRank(left.serverBootOrder) - orderRank(right.serverBootOrder);
  if (bootComparison !== 0) {
    return bootComparison;
  }

  return left.serverName.localeCompare(right.serverName);
}

async function buildDataFile() {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(workbookPath);

  const worksheet = workbook.getWorksheet(sheetName);
  if (!worksheet) {
    throw new Error(`Worksheet '${sheetName}' was not found in ${workbookPath}`);
  }

  const rows = [];
  worksheet.eachRow({ includeEmpty: false }, (row) => {
    rows.push(row.values.slice(1));
  });

  const headers = rows[0]?.map((header) => normalizeValue(header));
  if (!headers) {
    throw new Error(`Worksheet '${sheetName}' does not contain a header row.`);
  }

  let currentNewVpg = null;
  let currentOldVpg = null;
  let currentVpgBootOrder = null;
  const applicationMap = new Map();

  for (const row of rows.slice(1)) {
    const record = Object.fromEntries(headers.map((header, index) => [header, normalizeValue(row[index])]));

    const rowNewVpg = record['New VPG(36)'];
    const rowOldVpg = record['Old VPG(Current)'];
    const rowVpgBootOrder = normalizeOrder(record['VPG Boot Order']);

    if (rowNewVpg) {
      currentNewVpg = rowNewVpg;
    }

    if (rowOldVpg) {
      currentOldVpg = rowOldVpg;
    }

    if (rowVpgBootOrder !== null) {
      currentVpgBootOrder = rowVpgBootOrder;
    }

    const applicationName = currentNewVpg ?? currentOldVpg;
    const serverName = record['Source Site Server(155)'];

    if (!applicationName || !serverName) {
      continue;
    }

    if (excludedApplications.has(applicationName.toLowerCase())) {
      continue;
    }

    if (isDecommissionedServer(record)) {
      continue;
    }

    const existingApplication = applicationMap.get(applicationName) ?? {
      id: createApplicationId(applicationName),
      name: applicationName,
      vpgBootOrder: typeof currentVpgBootOrder === 'number' ? currentVpgBootOrder : null,
      owners: new Set(),
      ownerSignals: new Set(),
      servers: [],
    };

    const owner = typeof record['Owner/Team'] === 'string' ? record['Owner/Team'] : 'Unassigned';
    existingApplication.owners.add(owner);

    if (isSolutionsDeliveryOwner(owner)) {
      existingApplication.ownerSignals.add(owner);
    }

    existingApplication.servers.push({
      serverName,
      description: record['Server Description'] ?? 'No description provided',
      owner,
      serverBootOrder: normalizeOrder(record['Server Boot Order']),
      notes: record['Notes'],
    });

    applicationMap.set(applicationName, existingApplication);
  }

  const applications = Array.from(applicationMap.values())
    .map((application) => {
      const servers = application.servers.sort(compareServers);
      return {
        id: application.id,
        name: application.name,
        vpgBootOrder: application.vpgBootOrder,
        serverCount: servers.length,
        owners: Array.from(application.owners).sort(),
        ownerSignals: Array.from(application.ownerSignals).sort(),
        hasCrossTeamServers: application.ownerSignals.size > 0 && application.owners.size > application.ownerSignals.size,
        isSdOwned: application.ownerSignals.size > 0,
        servers,
      };
    })
    .sort(compareApplications);

  const totalServerCount = applications.reduce((sum, application) => sum + application.serverCount, 0);

  const payload = {
    workbookFile: path.basename(workbookPath),
    sourceSheet: sheetName,
    generatedAt: new Date().toISOString(),
    detectionRule: 'All VPG applications are included except the explicit app exclusion list, and servers marked as decommissioned are hidden. Applications with at least one SD / Solutions Delivery-owned server are highlighted.',
    sdApplicationCount: applications.filter((a) => a.isSdOwned).length,
    applicationCount: applications.length,
    serverCount: totalServerCount,
    applications,
  };

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');

  console.log(`Generated ${payload.applicationCount} applications and ${payload.serverCount} servers from ${sheetName}.`);
}

buildDataFile().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
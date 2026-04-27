/**
 * Generates mock spend data for demo mode.
 * Run with: npx ts-node src/mock/generateMock.ts
 * Output is written to src/mock/mockData.json
 */
import fs from 'fs';
import path from 'path';

interface MockRecord {
  keyId: string;
  displayName: string;
  timestamp: string;
  spendUsd: number;
}

// Key IDs match spec exactly (masked IDs as returned by Anthropic)
const keys = [
  { id: 'sk-ant-\u2026xK7f', name: 'Innovation Lab' },
  { id: 'sk-ant-\u2026mP2r', name: 'AID Boot Camp A' },
  { id: 'sk-ant-\u2026bN9s', name: 'AID Boot Camp B' },
  { id: 'sk-ant-\u2026vT4q', name: 'Finance Pilot' },
  { id: 'sk-ant-\u2026cL1e', name: 'HR Chatbot' },
  { id: 'sk-ant-\u2026dR8w', name: 'IT Support Bot' },
  { id: 'sk-ant-\u2026eF5h', name: 'Exec Assistant' },
  { id: 'sk-ant-\u2026gJ3k', name: 'Unassigned Dev Key' },
];

// Base spend per key per weekday (USD)
const baseSpend: Record<string, number> = {
  'sk-ant-\u2026xK7f': 4.50,
  'sk-ant-\u2026mP2r': 3.20,
  'sk-ant-\u2026bN9s': 2.80,
  'sk-ant-\u2026vT4q': 3.60,
  'sk-ant-\u2026cL1e': 2.10,
  'sk-ant-\u2026dR8w': 1.90,
  'sk-ant-\u2026eF5h': 1.40,
  'sk-ant-\u2026gJ3k': 0.80,
};

function seededRandom(seed: number): number {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

const records: MockRecord[] = [];

const START = new Date('2024-12-10T00:00:00Z');

for (let dayOffset = 0; dayOffset < 90; dayOffset++) {
  const dayDate = new Date(START.getTime() + dayOffset * 86400 * 1000);
  const dayOfWeek = dayDate.getUTCDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const weekendMultiplier = isWeekend ? 0.3 : 1.0;

  for (let k = 0; k < keys.length; k++) {
    const key = keys[k];
    const seed = dayOffset * 100 + k;
    const jitter = seededRandom(seed) * 0.4 - 0.2;
    const base = baseSpend[key.id] ?? 1.0;
    const spend = parseFloat((base * weekendMultiplier * (1 + jitter)).toFixed(4));
    const ts = new Date(dayDate.getTime() + 14 * 3600 * 1000);
    records.push({ keyId: key.id, displayName: key.name, timestamp: ts.toISOString(), spendUsd: spend });
  }
}

// DST Spring Forward 2025-03-09: CST->CDT at 2am CST = 08:00 UTC
// 05:30Z = 11:30pm Mar 8 CST -> 2025-03-08 CT
// 07:30Z = 1:30am Mar 9 CST -> 2025-03-09 CT
// 08:30Z = 3:30am Mar 9 CDT -> 2025-03-09 CT
const dstSpringKey = keys[0];
records.push({ keyId: dstSpringKey.id, displayName: dstSpringKey.name, timestamp: '2025-03-09T05:30:00.000Z', spendUsd: 0.1200 });
records.push({ keyId: dstSpringKey.id, displayName: dstSpringKey.name, timestamp: '2025-03-09T07:30:00.000Z', spendUsd: 0.0800 });
records.push({ keyId: dstSpringKey.id, displayName: dstSpringKey.name, timestamp: '2025-03-09T08:30:00.000Z', spendUsd: 0.0900 });

// DST Fall Back 2025-11-02: CDT->CST at 2am CDT = 07:00 UTC
// 04:30Z = 11:30pm Nov 1 CDT -> 2025-11-01 CT
// 06:30Z = 1:30am CDT -> 2025-11-02 CT
// 07:30Z = 1:30am CST (post-fallback) -> 2025-11-02 CT
const dstFallKey = keys[1];
records.push({ keyId: dstFallKey.id, displayName: dstFallKey.name, timestamp: '2025-11-02T04:30:00.000Z', spendUsd: 0.1100 });
records.push({ keyId: dstFallKey.id, displayName: dstFallKey.name, timestamp: '2025-11-02T06:30:00.000Z', spendUsd: 0.0700 });
records.push({ keyId: dstFallKey.id, displayName: dstFallKey.name, timestamp: '2025-11-02T07:30:00.000Z', spendUsd: 0.0600 });

const output = { records };
const outPath = path.join(__dirname, 'mockData.json');
fs.writeFileSync(outPath, JSON.stringify(output, null, 2), 'utf8');
console.log(`Generated ${records.length} records -> ${outPath}`);

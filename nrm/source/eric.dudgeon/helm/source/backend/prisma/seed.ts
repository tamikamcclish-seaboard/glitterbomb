import { PrismaClient, Prisma } from '@prisma/client';
import * as XLSX from 'xlsx';
import * as path from 'path';

const prisma = new PrismaClient();
const EXCEL_FILE = process.env.EXCEL_FILE
  || path.resolve(__dirname, '../../Finario All Data.xlsx');

// ─── Mappings ───

const SEGMENT_COLORS: Record<string, string> = {
  'SEB': '#1E3A5F', 'Con': '#374151', 'Non-Con': '#6B7280',
  'FOODS-Con': '#EF4444', 'FOODS-CORP': '#EF4444', 'FOODS-PLANT': '#EF4444',
  'FOODS-LIVEOPS': '#EF4444', 'FOODS-RNG': '#EF4444', 'FOODS-TRANSPORT': '#EF4444',
  'FOODS-WOODCREEK': '#EF4444', 'FOODS-IOWA': '#EF4444', 'FOODS-DAILYS': '#F97316',
  'FOODS-STF': '#F97316', 'FOODS-MEXICO': '#F97316', 'SML': '#3B82F6',
  'ENERGY': '#8B5CF6', 'SERA': '#A855F7', 'SOTG-Con': '#F59E0B',
  'TCCB': '#10B981', 'BB': '#EC4899', 'SML-MDF': '#6366F1', 'CORP': '#6B7280',
};

const STATUS_MAP: Record<string, string> = {
  'unsubmitted': 'UNSUBMITTED',
  'pending': 'PENDING',
  'approved': 'APPROVED',
  'denied': 'DENIED',
  'remanded': 'REMANDED',
  'closed': 'CLOSED',
  'invalidated': 'INVALIDATED',
};

const CATEGORY_MAP: Record<string, string> = {
  'compliance': 'COMPLIANCE',
  'equity contribution/shareholder loan': 'EQUITY_CONTRIBUTION',
  'expansion': 'EXPANSION',
  'it': 'IT',
  'profit improvement': 'PROFIT_IMPROVEMENT',
  'replacement': 'REPLACEMENT',
  'unbudgeted idea': 'UNBUDGETED_IDEA',
};

const REAL_COST_CATEGORIES = [
  'Building and Improvements', 'Computer Hardware', 'Computer Software',
  'Consulting Services', 'Engineering and Design', 'Furniture and Fixtures',
  'Installation', 'Land', 'Land Improvements', 'Lease',
  'Machinery and Equipment', 'Maintenance', 'Minor Equipment < $5,000',
  'Office Equipment', 'Spare Parts (Inventory)', 'Taxes / VAT', 'Vehicles',
];

// ─── Helpers ───

function readSheet(wb: XLSX.WorkBook, name: string, skipHeader = true): unknown[][] {
  const ws = wb.Sheets[name];
  if (!ws) throw new Error(`Sheet "${name}" not found`);
  const raw: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });
  const start = skipHeader ? 1 : 0;
  return raw.slice(start).filter((row) => row.some((v) => v != null));
}

function readColumn(wb: XLSX.WorkBook, name: string, skipHeader = true): string[] {
  const rows = readSheet(wb, name, skipHeader);
  return rows
    .map((r) => r[0])
    .filter((v): v is string | number => v != null)
    .map((v) => String(v).trim())
    .filter((v) => v.length > 0);
}

function parseDollarValue(s: string): number {
  s = s.trim().replace('$', '').replace(/,/g, '');
  if (/[mM]$/.test(s)) return Math.round(parseFloat(s.slice(0, -1)) * 1_000_000);
  if (/[kK]$/.test(s)) return Math.round(parseFloat(s.slice(0, -1)) * 1_000);
  return Math.round(parseFloat(s));
}

function parseSizeAmounts(label: string): { minAmount: number; maxAmount: number | null } {
  label = label.trim();
  const nums = label.match(/\$[\d.,]+[kKmM]?/g) || [];

  if (label.startsWith('Less Than')) {
    return { minAmount: 0, maxAmount: nums.length ? parseDollarValue(nums[0]) - 1 : 0 };
  }
  if (label.startsWith('Greater Than Or Equal')) {
    return { minAmount: nums.length ? parseDollarValue(nums[0]) : 50000, maxAmount: null };
  }
  if (label.startsWith('Greater Than')) {
    return { minAmount: nums.length ? parseDollarValue(nums[0]) + 1 : 500000001, maxAmount: null };
  }
  if (nums.length >= 2) {
    return { minAmount: parseDollarValue(nums[0]), maxAmount: parseDollarValue(nums[1]) };
  }
  return { minAmount: 0, maxAmount: null };
}

function parseExcelDate(val: unknown): Date | null {
  if (val == null) return null;
  if (val instanceof Date) return val;
  if (typeof val === 'number') {
    // Excel serial date
    const d = XLSX.SSF.parse_date_code(val);
    if (d) return new Date(d.y, d.m - 1, d.d, d.H || 0, d.M || 0, d.S || 0);
    return null;
  }
  if (typeof val === 'string') {
    const s = val.trim();
    if (!s) return null;
    const d = new Date(s);
    if (!isNaN(d.getTime())) return d;
    return null;
  }
  return null;
}

function str(val: unknown): string | null {
  if (val == null) return null;
  const s = String(val).trim();
  return s.length > 0 ? s : null;
}

function strOrDefault(val: unknown, def: string): string {
  return str(val) ?? def;
}

function isYes(val: unknown): boolean {
  if (val == null) return false;
  return String(val).trim().toLowerCase() === 'yes';
}

function parseDecimal(val: unknown): Prisma.Decimal | null {
  if (val == null) return null;
  const s = String(val).trim();
  if (!s || s.toLowerCase() === 'inherit') return null;
  try {
    return new Prisma.Decimal(s);
  } catch {
    return null;
  }
}

function parseInt_(val: unknown): number | null {
  if (val == null) return null;
  const s = String(val).trim();
  if (!s || s.toLowerCase() === 'inherit') return null;
  const n = parseInt(s, 10);
  return isNaN(n) ? null : n;
}

function parseBool(val: unknown): boolean | null {
  if (val == null) return null;
  const s = String(val).trim().toLowerCase();
  if (s === 'inherit') return null;
  return ['yes', 'true', 'question'].includes(s);
}

function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function addDays(d: Date, days: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + days);
  return r;
}

// ─── Seed Steps ───

async function seed() {
  console.log(`Loading Excel: ${EXCEL_FILE}`);
  const wb = XLSX.readFile(EXCEL_FILE);

  // ── 1. General Accounts ──
  console.log('  1/14 General Accounts...');
  {
    const ws = wb.Sheets['General - Accounts'];
    if (!ws) throw new Error('Sheet "General - Accounts" not found');
    const rows: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });
    const accounts: Prisma.GeneralAccountCreateManyInput[] = [];
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      const assetName = str(row[0]);
      const expenseName = str(row[1]);
      if (assetName) {
        accounts.push({ name: assetName, accountType: 'Asset', sortOrder: r + 1 });
      }
      if (expenseName) {
        accounts.push({ name: expenseName, accountType: 'Expense', sortOrder: r + 1 });
      }
    }
    // Deduplicate by name+type
    const seen = new Set<string>();
    const unique = accounts.filter((a) => {
      const key = `${a.name}|${a.accountType}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    for (const a of unique) {
      await prisma.generalAccount.upsert({
        where: { code: `${a.accountType}-${a.sortOrder}` },
        update: {},
        create: a,
      });
    }
    // createMany doesn't have skipDuplicates on SQL Server for non-unique fields
    // Use individual creates with existence check
    const existingAccounts = await prisma.generalAccount.findMany();
    const existingKeys = new Set(existingAccounts.map((a) => `${a.name}|${a.accountType}`));
    const toCreate = unique.filter((a) => !existingKeys.has(`${a.name}|${a.accountType}`));
    if (toCreate.length > 0) {
      for (const a of toCreate) {
        await prisma.generalAccount.create({ data: a });
      }
    }
    console.log(`    ${unique.length} general accounts`);
  }

  // ── 2. Investment Sizes ──
  console.log('  2/14 Investment Sizes...');
  {
    const labels = readColumn(wb, 'Investment Sizes', false);
    for (let i = 0; i < labels.length; i++) {
      const label = labels[i];
      const existing = await prisma.investmentSize.findUnique({ where: { label } });
      if (!existing) {
        const { minAmount, maxAmount } = parseSizeAmounts(label);
        await prisma.investmentSize.create({
          data: {
            label,
            minAmount: new Prisma.Decimal(minAmount),
            maxAmount: maxAmount != null ? new Prisma.Decimal(maxAmount) : null,
            sortOrder: i,
          },
        });
      }
    }
  }

  // ── 3. Investment Rationales ──
  console.log('  3/14 Investment Rationales...');
  {
    const texts = readColumn(wb, 'Investment Rational', false);
    for (let i = 0; i < texts.length; i++) {
      const text = texts[i];
      const existing = await prisma.investmentRationale.findFirst({ where: { text } });
      if (!existing) {
        await prisma.investmentRationale.create({ data: { text, sortOrder: i } });
      }
    }
  }

  // ── 4. Attachment Types ──
  console.log('  4/14 Attachment Types...');
  {
    const names = readColumn(wb, 'Investments Attachment Types', false);
    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      const existing = await prisma.attachmentType.findUnique({ where: { name } });
      if (!existing) {
        await prisma.attachmentType.create({ data: { name, sortOrder: i } });
      }
    }
  }

  // ── 5. Cost Categories ──
  console.log('  5/14 Cost Categories...');
  {
    for (let i = 0; i < REAL_COST_CATEGORIES.length; i++) {
      const name = REAL_COST_CATEGORIES[i];
      const existing = await prisma.costCategory.findUnique({ where: { name } });
      if (!existing) {
        await prisma.costCategory.create({ data: { name, sortOrder: i } });
      }
    }
  }

  // ── 6. Custom Field Sections ──
  console.log('  6/14 Custom Field Sections...');
  {
    const names = readColumn(wb, 'Customization - Sections', false);
    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      const existing = await prisma.customFieldSection.findUnique({ where: { name } });
      if (!existing) {
        await prisma.customFieldSection.create({ data: { name, sortOrder: i } });
      }
    }
  }

  // ── 7. Custom Investment Fields ──
  console.log('  7/14 Custom Investment Fields...');
  {
    const rows = readSheet(wb, 'Customization Investment custom');
    for (const row of rows) {
      const sectionName = str(row[0]);
      const fieldName = str(row[1]);
      if (!sectionName || !fieldName) continue;

      let section = await prisma.customFieldSection.findUnique({ where: { name: sectionName } });
      if (!section) {
        section = await prisma.customFieldSection.create({
          data: { name: sectionName, sortOrder: 0 },
        });
      }

      const existing = await prisma.customInvestmentField.findFirst({
        where: { fieldName, sectionId: section.id },
      });
      if (!existing) {
        const seqVal = str(row[2]);
        await prisma.customInvestmentField.create({
          data: {
            sectionId: section.id,
            fieldName,
            sequence: seqVal && /^\d+$/.test(seqVal) ? parseInt(seqVal, 10) : 0,
            description: str(row[3]),
            isRequired: isYes(row[4]),
            requiredForApproval: isYes(row[5]),
            allowMultiple: isYes(row[6]),
            useAsFilter: isYes(row[7]),
            showInEmails: isYes(row[8]),
            fieldType: strOrDefault(row[9], 'text'),
          },
        });
      }
    }
  }

  // ── 8. Organization Hierarchy (Segments) ──
  console.log('  8/14 Organization Hierarchy...');
  {
    const orgRows = readSheet(wb, 'Organization Hier');
    const parentStack: Array<{ depth: number; id: number }> = [];

    for (const row of orgRows) {
      const rawName = str(row[0]);
      const code = str(row[1]);
      if (!rawName || !code) continue;

      // Count leading \xa0 (non-breaking space) for depth
      const rawStr = String(row[0]);
      let depth = 0;
      for (const ch of rawStr) {
        if (ch === '\u00a0') depth++;
        else break;
      }
      const name = rawStr.replace(/^\u00a0+/, '').trim();
      if (!name) continue;

      const existing = await prisma.segment.findUnique({ where: { code } });
      if (existing) {
        // Update parent stack for existing segments
        while (parentStack.length > 0 && parentStack[parentStack.length - 1].depth >= depth) {
          parentStack.pop();
        }
        parentStack.push({ depth, id: existing.id });
        continue;
      }

      // Determine parent from stack
      while (parentStack.length > 0 && parentStack[parentStack.length - 1].depth >= depth) {
        parentStack.pop();
      }
      const parentId = parentStack.length > 0 ? parentStack[parentStack.length - 1].id : null;

      const currencyVal = str(row[2]);
      const currency = currencyVal && currencyVal.toLowerCase() !== 'inherit' ? currencyVal : 'USD';
      const replacedVal = parseBool(row[9]);
      const benefitsVal = parseBool(row[10]);

      const seg = await prisma.segment.create({
        data: {
          name,
          code,
          color: SEGMENT_COLORS[code] ?? '#6B7280',
          isActive: true,
          currency,
          salesTaxRate: parseDecimal(row[3]),
          incomeTaxRate: parseDecimal(row[4]),
          discountRate: parseDecimal(row[5]),
          workingCapitalAp: parseInt_(row[6]),
          workingCapitalInventory: parseInt_(row[7]),
          workingCapitalAr: parseInt_(row[8]),
          replacedAssets: replacedVal ?? false,
          benefits: benefitsVal ?? true,
          parentId,
        },
      });

      parentStack.push({ depth, id: seg.id });
    }
  }

  // ── 9. Users ──
  console.log('  9/14 All Users (468 users)...');
  {
    const userRows = readSheet(wb, 'All Users');
    let userCount = 0;

    for (const row of userRows) {
      const email = str(row[1]);
      if (!email) continue;

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) continue;

      const statusStr = strOrDefault(row[0], 'yes').toLowerCase();
      const isActive = statusStr === 'yes';
      const firstName = strOrDefault(row[2], 'Unknown');
      const lastName = strOrDefault(row[3], 'User');
      const titleStr = str(row[12]) ?? '';
      const sysAdmin = isYes(row[9]);
      const invAdmin = isYes(row[10]);
      const extIdStr = str(row[11]);
      const extId = extIdStr && /^\d+$/.test(extIdStr) ? parseInt(extIdStr, 10) : null;

      // Access levels
      const portfolios = strOrDefault(row[5], 'None');
      const budgetsAcc = strOrDefault(row[6], 'None');
      const actualsAcc = strOrDefault(row[7], 'None');
      const reportsAcc = strOrDefault(row[8], 'None');

      // Check authority assignments from cols 13-22 (0-indexed)
      let hasAuthority = false;
      for (let slot = 0; slot < 5; slot++) {
        const nameCol = 13 + slot * 2;
        if (nameCol < row.length && row[nameCol] != null && str(row[nameCol])) {
          hasAuthority = true;
          break;
        }
      }

      // Determine role
      let role: string;
      if (sysAdmin) {
        role = 'ADMIN';
      } else if (invAdmin) {
        role = 'FINANCE';
      } else if (hasAuthority) {
        role = 'APPROVER';
      } else if ([portfolios, budgetsAcc, actualsAcc].some((a) => ['Yes', 'Full Access'].includes(a))) {
        role = 'REQUESTOR';
      } else {
        role = 'VIEWER';
      }

      const lastLogin = parseExcelDate(row[4]);

      const user = await prisma.user.create({
        data: {
          email,
          firstName,
          lastName,
          title: titleStr || undefined,
          role,
          isActive,
          externalId: extId,
          systemAdmin: sysAdmin,
          investmentAdmin: invAdmin,
          portfoliosAccess: portfolios,
          budgetsAccess: budgetsAcc,
          actualsAccess: actualsAcc,
          reportsAccess: reportsAcc,
          lastLoginAt: lastLogin,
        },
      });
      userCount++;

      // Authority links (cols 13-22, pairs of name/org)
      for (let slot = 0; slot < 5; slot++) {
        const nameCol = 13 + slot * 2;
        const orgCol = 14 + slot * 2;
        const authName = nameCol < row.length ? str(row[nameCol]) : null;
        const authOrg = orgCol < row.length ? str(row[orgCol]) : null;
        if (authName) {
          await prisma.userAuthority.create({
            data: {
              userId: user.id,
              authorityName: authName,
              authorityOrg: authOrg,
              slotNumber: slot + 1,
            },
          });
        }
      }

      // Permissions (cols 23-27)
      for (let slot = 0; slot < 5; slot++) {
        const permCol = 23 + slot;
        const perm = permCol < row.length ? str(row[permCol]) : null;
        if (perm) {
          await prisma.userPermission.create({
            data: {
              userId: user.id,
              permission: perm,
              slotNumber: slot + 1,
            },
          });
        }
      }
    }
    console.log(`    ${userCount} users created`);

    // Ensure admin account exists
    let admin = await prisma.user.findUnique({ where: { email: 'admin@seaboard.com' } });
    if (!admin) {
      admin = await prisma.user.create({
        data: {
          email: 'admin@seaboard.com',
          firstName: 'System',
          lastName: 'Administrator',
          title: 'Platform Administrator',
          role: 'ADMIN',
          systemAdmin: true,
          portfoliosAccess: 'Full Access',
          budgetsAccess: 'Full Access',
          actualsAccess: 'Full Access',
          reportsAccess: 'Full Access',
        },
      });
    }
  }

  // ── 10. Approval Routes ──
  console.log('  10/14 Approval Routes...');
  {
    const ws = wb.Sheets['Approval Routes'];
    if (!ws) throw new Error('Sheet "Approval Routes" not found');
    const rows: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });

    const allSegments = await prisma.segment.findMany();
    const segmentsByName = new Map(allSegments.map((s) => [s.name, s]));

    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const routeName = str(row[0]);
      if (!routeName) continue;

      const existing = await prisma.approvalRoute.findFirst({ where: { name: routeName } });
      if (existing) continue;

      // Read non-empty columns
      const cellValues: string[] = [];
      for (let c = 1; c < row.length; c++) {
        const v = str(row[c]);
        if (v) cellValues.push(v);
      }

      // Separate conditions from steps
      const conditions: string[] = [];
      const stepNames: string[] = [];
      for (const val of cellValues) {
        if (val.toLowerCase() === 'or') {
          conditions.push('OR');
        } else if (val.startsWith('Organization is') || val.startsWith('Total Cost is')) {
          conditions.push(val);
        } else {
          stepNames.push(val);
        }
      }

      // Extract segment from Organization conditions
      let segId: number | null = null;
      for (const cond of conditions) {
        if (cond.startsWith('Organization is')) {
          const orgName = cond.replace('Organization is', '').trim();
          const seg = segmentsByName.get(orgName);
          if (seg) {
            segId = seg.id;
            break;
          }
        }
      }

      const route = await prisma.approvalRoute.create({
        data: {
          name: routeName,
          segmentId: segId,
          isActive: true,
        },
      });

      // Create steps
      for (let stepOrder = 0; stepOrder < stepNames.length; stepOrder++) {
        await prisma.approvalRouteStep.create({
          data: {
            routeId: route.id,
            stepOrder: stepOrder + 1,
            stepName: stepNames[stepOrder],
            isRequired: true,
          },
        });
      }
    }
  }

  // ── 11. Investments ──
  console.log('  11/14 Investments (989 records)...');
  {
    const invRows = readSheet(wb, 'Investments');
    const allSegments = await prisma.segment.findMany();
    const segmentsByName = new Map(allSegments.map((s) => [s.name, s]));
    const allUsers = await prisma.user.findMany();
    const admin = await prisma.user.findUnique({ where: { email: 'admin@seaboard.com' } });
    const firstUser = allUsers[0] ?? admin!;

    function findUserByName(name: string | null) {
      if (!name) return null;
      const parts = name.split(' ', 2);
      if (parts.length === 2) {
        return allUsers.find(
          (u) => u.firstName === parts[0] && u.lastName === parts[1],
        ) ?? null;
      }
      return allUsers.find(
        (u) => u.firstName === name || u.lastName === name,
      ) ?? null;
    }

    for (let i = 0; i < invRows.length; i++) {
      const row = invRows[i];
      const title = strOrDefault(row[5], `Investment ${i + 1}`);
      const invCode = str(row[4]);

      if (invCode) {
        const existing = await prisma.investment.findUnique({ where: { investmentCode: invCode } });
        if (existing) continue;
      }

      // Extract fiscal year from investment code (format: ORG.YEAR.SEQ)
      let fiscalYear = 2026;
      if (invCode && invCode.includes('.')) {
        const parts = invCode.split('.');
        if (parts.length >= 2) {
          const yr = parseInt(parts[parts.length - 2], 10);
          if (!isNaN(yr) && yr >= 2000 && yr <= 2100) fiscalYear = yr;
        }
      }

      const ownerUser = findUserByName(str(row[9]));
      const creatorUser = findUserByName(str(row[17]));
      const modifierUser = findUserByName(str(row[18]));

      const description = str(row[2]) ?? '';
      const categoryStr = strOrDefault(row[3], 'expansion').toLowerCase();
      const category = CATEGORY_MAP[categoryStr] ?? 'EXPANSION';

      const orgName = str(row[6]);
      let segment = orgName ? segmentsByName.get(orgName) ?? null : null;
      if (!segment && orgName) {
        // Fuzzy match
        for (const [sname, sobj] of segmentsByName) {
          if (sname.includes(orgName)) {
            segment = sobj;
            break;
          }
        }
      }
      if (!segment) segment = allSegments[0];
      if (!segment) throw new Error('No segments found — cannot seed investments');

      const statusStr = strOrDefault(row[8], 'unsubmitted').toLowerCase();
      const status = STATUS_MAP[statusStr] ?? 'UNSUBMITTED';

      // Dates
      const closedAt = parseExcelDate(row[7]);
      const projectStart = parseExcelDate(row[10]);
      const inService = parseExcelDate(row[11]);
      const estCompletion = parseExcelDate(row[12]);
      const approvedAt = parseExcelDate(row[13]);
      const createdDate = parseExcelDate(row[16]);
      const lastApproved = parseExcelDate(row[19]);
      const lastForecasted = parseExcelDate(row[20]);

      // Numeric fields
      const avgDays = parseInt_(row[14]);
      const daysFirst = parseInt_(row[15]);
      const plannedMonths = parseInt_(row[21]);
      const actualMonths = parseInt_(row[22]);

      const safeDecimal = (v: unknown): Prisma.Decimal => {
        if (v == null) return new Prisma.Decimal(0);
        try {
          return new Prisma.Decimal(String(v));
        } catch {
          return new Prisma.Decimal(0);
        }
      };
      const nullableDecimal = (v: unknown): Prisma.Decimal | null => {
        if (v == null) return null;
        try {
          const d = new Prisma.Decimal(String(v));
          return d.greaterThan(0) ? d : null;
        } catch {
          return null;
        }
      };

      const budgeted = safeDecimal(row[23]);
      const approvedAmt = nullableDecimal(row[24]);
      const actualAmt = safeDecimal(row[25]);
      const forecastAmt = nullableDecimal(row[26]);

      const deptReview = str(row[27]);
      const corpReview = str(row[28]);
      const dailysDept = str(row[29]);
      const tccbDept = str(row[30]);
      const foodsLoc = row.length > 31 ? str(row[31]) : null;

      const arNumber = `AR-${fiscalYear}-${String(i + 1).padStart(4, '0')}`;

      await prisma.investment.create({
        data: {
          arNumber,
          investmentCode: invCode,
          title,
          description,
          segmentId: segment.id,
          requestorId: ownerUser?.id ?? firstUser.id,
          createdById: creatorUser?.id ?? firstUser.id,
          lastModifiedById: modifierUser?.id ?? null,
          category,
          status,
          priority: 'medium',
          requestedAmount: budgeted,
          budgetedAmount: budgeted,
          approvedAmount: approvedAmt,
          spentAmount: actualAmt,
          forecastAmount: forecastAmt,
          fiscalYear,
          requestedStartDate: projectStart,
          requestedEndDate: estCompletion,
          inServiceDate: inService,
          closedAt,
          submittedAt: createdDate,
          approvedAt,
          lastForecastedAt: lastForecasted,
          plannedDurationMonths: plannedMonths,
          actualDurationMonths: actualMonths,
          avgDaysToApprove: avgDays && avgDays > 0 ? avgDays : null,
          daysToFirstApproval: daysFirst && daysFirst > 0 ? daysFirst : null,
          departmentalReview: deptReview,
          corporateReview: corpReview,
          dailysDepartment: dailysDept,
          tccbDepartment: tccbDept,
          foodsEnergyLocation: foodsLoc,
        },
      });

      if ((i + 1) % 200 === 0) {
        console.log(`    ...${i + 1} investments`);
      }
    }
    const total = await prisma.investment.count();
    console.log(`    Total: ${total} investments`);
  }

  // ── 12. Budgets ──
  console.log('  12/14 Generating budgets from investment data...');
  {
    const topSegments = await prisma.segment.findMany({ where: { parentId: null } });

    for (const seg of topSegments) {
      const children = await prisma.segment.findMany({ where: { parentId: seg.id } });
      const childIds = [seg.id, ...children.map((c) => c.id)];

      for (const fy of [2024, 2025, 2026, 2027]) {
        const invs = await prisma.investment.findMany({
          where: { segmentId: { in: childIds }, fiscalYear: fy },
        });
        if (invs.length === 0) continue;

        const totalBudgeted = invs.reduce(
          (sum, inv) => sum + Number(inv.budgetedAmount ?? inv.requestedAmount ?? 0), 0,
        );
        const totalApproved = invs.reduce(
          (sum, inv) => sum + Number(inv.approvedAmount ?? 0), 0,
        );
        const totalSpent = invs.reduce(
          (sum, inv) => sum + Number(inv.spentAmount ?? 0), 0,
        );

        if (totalBudgeted <= 0) continue;
        const budgetTotal = totalBudgeted * 1.15;

        const existing = await prisma.budget.findUnique({
          where: { uq_budget_segment_year: { segmentId: seg.id, fiscalYear: fy } },
        });
        if (!existing) {
          await prisma.budget.create({
            data: {
              name: `${seg.name} FY${fy} Capital Budget`,
              segmentId: seg.id,
              fiscalYear: fy,
              totalAmount: new Prisma.Decimal(Math.round(budgetTotal / 1000) * 1000),
              allocatedAmount: new Prisma.Decimal(Math.round(totalApproved / 1000) * 1000),
              spentAmount: new Prisma.Decimal(Math.round(totalSpent / 1000) * 1000),
              status: 'active',
            },
          });
        }
      }
    }
  }

  // ── 13. Forecasts ──
  console.log('  13/14 Generating forecasts for FY2026...');
  {
    const admin = await prisma.user.findUnique({ where: { email: 'admin@seaboard.com' } });
    const topSegments = await prisma.segment.findMany({ where: { parentId: null } });
    const weights = [0.06, 0.07, 0.08, 0.09, 0.10, 0.11, 0.10, 0.09, 0.08, 0.08, 0.07, 0.07];

    for (const seg of topSegments) {
      const children = await prisma.segment.findMany({ where: { parentId: seg.id } });
      const childIds = [seg.id, ...children.map((c) => c.id)];

      const invs2026 = await prisma.investment.findMany({
        where: { segmentId: { in: childIds }, fiscalYear: 2026 },
      });
      if (invs2026.length === 0) continue;

      const existingForecast = await prisma.forecast.findFirst({
        where: { segmentId: seg.id, fiscalYear: 2026 },
      });
      if (existingForecast) continue;

      const totalForecast = invs2026.reduce(
        (sum, inv) => sum + Number(inv.forecastAmount ?? inv.budgetedAmount ?? 0), 0,
      );
      if (totalForecast <= 0) continue;

      const fc = await prisma.forecast.create({
        data: {
          name: `${seg.name} FY2026 Forecast`,
          segmentId: seg.id,
          fiscalYear: 2026,
          version: 1,
          isActive: true,
          createdById: admin?.id ?? undefined,
        },
      });

      for (let month = 1; month <= 12; month++) {
        const monthlyForecast = totalForecast * weights[month - 1];
        let actual: number | null = null;
        if (month <= 3) {
          actual = monthlyForecast * randomFloat(0.85, 1.15);
        }
        await prisma.forecastEntry.create({
          data: {
            forecastId: fc.id,
            month,
            year: 2026,
            forecastAmount: new Prisma.Decimal(monthlyForecast.toFixed(2)),
            actualAmount: actual != null ? new Prisma.Decimal(actual.toFixed(2)) : null,
          },
        });
      }
    }
  }

  // ── 14. Approval Workflow Histories ──
  console.log('  14/14 Generating mock approval workflow histories...');
  {
    const approverUsers = await prisma.user.findMany({
      where: { role: { in: ['ADMIN', 'APPROVER', 'FINANCE'] } },
      take: 20,
    });

    const routeCount = await prisma.approvalRoute.count();

    if (approverUsers.length > 0 && routeCount > 0) {
      // Find a route with 4+ steps
      const allRoutes = await prisma.approvalRoute.findMany({
        include: { steps: true, thresholds: true },
      });
      let route = allRoutes.find((r) => r.steps.length >= 4) ?? allRoutes[0];

      if (route) {
        // Ensure thresholds exist
        if (route.thresholds.length === 0) {
          const stepCount = route.steps.length;
          const thresholdTiers: Array<[number, number | null, number]> = [
            [0, 50000, Math.min(1, stepCount)],
            [50001, 250000, Math.min(2, stepCount)],
            [250001, 1000000, Math.min(3, stepCount)],
            [1000001, 5000000, Math.min(4, stepCount)],
            [5000001, null, stepCount],
          ];

          for (const [minAmt, maxAmt, reqStep] of thresholdTiers) {
            if (reqStep > 0) {
              await prisma.approvalThreshold.create({
                data: {
                  routeId: route.id,
                  minAmount: new Prisma.Decimal(minAmt),
                  maxAmount: maxAmt != null ? new Prisma.Decimal(maxAmt) : null,
                  requiredStep: reqStep,
                  description: `Up to step ${reqStep}`,
                },
              });
            }
          }

          // Re-fetch route with thresholds
          route = (await prisma.approvalRoute.findUnique({
            where: { id: route.id },
            include: { steps: true, thresholds: true },
          }))!;
        }

        const steps = route.steps.sort((a, b) => a.stepOrder - b.stepOrder);
        const stepCount = steps.length;
        console.log(`    Route: ${route.name} (${stepCount} steps, ${route.thresholds.length} thresholds)`);

        // Get investments that went through approval
        const workflowStatuses = ['APPROVED', 'CLOSED', 'DENIED', 'PENDING'];
        const workflowInvestments = await prisma.investment.findMany({
          where: { status: { in: workflowStatuses } },
          take: 200,
        });

        let actionsCreated = 0;

        for (const inv of workflowInvestments) {
          // Link to route
          let maxStep = 1;
          for (const threshold of route.thresholds) {
            const reqAmt = Number(inv.requestedAmount);
            const tMin = Number(threshold.minAmount);
            const tMax = threshold.maxAmount != null ? Number(threshold.maxAmount) : null;
            if (reqAmt >= tMin && (tMax == null || reqAmt <= tMax)) {
              maxStep = Math.max(maxStep, threshold.requiredStep);
            }
          }
          maxStep = Math.min(maxStep, stepCount);

          if (inv.status === 'APPROVED' || inv.status === 'CLOSED') {
            const baseDate = inv.submittedAt ?? new Date(2025, 5, 1);
            for (let si = 0; si < Math.min(maxStep, steps.length); si++) {
              const step = steps[si];
              const approver = approverUsers[si % approverUsers.length];
              await prisma.approvalAction.create({
                data: {
                  investmentId: inv.id,
                  stepOrder: step.stepOrder,
                  actorId: approver.id,
                  action: 'APPROVED',
                  comment: randomChoice([
                    'Approved. Aligns with FY capital plan.',
                    'Reviewed and approved.',
                    'Good ROI. Approved.',
                    'Approved per capital committee recommendation.',
                    'Budget confirmed. Approved.',
                    null,
                    null,
                  ]),
                  createdAt: addDays(baseDate, (si + 1) * randomInt(2, 7)),
                },
              });
              actionsCreated++;
            }

            await prisma.investment.update({
              where: { id: inv.id },
              data: {
                approvalRouteId: route.id,
                currentStep: maxStep,
                maxRequiredStep: maxStep,
                approvedAt: inv.approvedAt ?? addDays(inv.submittedAt ?? new Date(2025, 5, 1), maxStep * 5),
                avgDaysToApprove: inv.avgDaysToApprove ?? maxStep * randomInt(3, 7),
                daysToFirstApproval: inv.daysToFirstApproval ?? randomInt(1, 5),
              },
            });

          } else if (inv.status === 'PENDING') {
            const completedSteps = randomInt(1, Math.max(1, maxStep - 1));
            const baseDate = inv.submittedAt ?? new Date(2025, 7, 1);

            for (let si = 0; si < Math.min(completedSteps, steps.length); si++) {
              const step = steps[si];
              const approver = approverUsers[si % approverUsers.length];
              await prisma.approvalAction.create({
                data: {
                  investmentId: inv.id,
                  stepOrder: step.stepOrder,
                  actorId: approver.id,
                  action: 'APPROVED',
                  comment: randomChoice([
                    'Approved. Forwarding to next level.',
                    'Looks good. Approved.',
                    null,
                  ]),
                  createdAt: addDays(baseDate, (si + 1) * randomInt(2, 5)),
                },
              });
              actionsCreated++;
            }

            await prisma.investment.update({
              where: { id: inv.id },
              data: {
                approvalRouteId: route.id,
                currentStep: completedSteps + 1,
                maxRequiredStep: maxStep,
              },
            });

          } else if (inv.status === 'DENIED') {
            const rejectedAtStep = randomInt(1, Math.min(3, maxStep));
            const baseDate = inv.submittedAt ?? new Date(2025, 6, 1);

            // Approve steps before rejection
            for (let si = 0; si < rejectedAtStep - 1 && si < steps.length; si++) {
              const step = steps[si];
              const approver = approverUsers[si % approverUsers.length];
              await prisma.approvalAction.create({
                data: {
                  investmentId: inv.id,
                  stepOrder: step.stepOrder,
                  actorId: approver.id,
                  action: 'APPROVED',
                  comment: 'Approved.',
                  createdAt: addDays(baseDate, (si + 1) * 3),
                },
              });
              actionsCreated++;
            }

            // Rejection action
            const rejector = approverUsers[rejectedAtStep % approverUsers.length];
            await prisma.approvalAction.create({
              data: {
                investmentId: inv.id,
                stepOrder: rejectedAtStep,
                actorId: rejector.id,
                action: 'REJECTED',
                comment: randomChoice([
                  'Does not meet current investment criteria.',
                  'Budget constraints — deferring to next fiscal year.',
                  'ROI insufficient. Rejected.',
                  'Duplicate of existing project.',
                ]),
                createdAt: addDays(baseDate, rejectedAtStep * 4),
              },
            });
            actionsCreated++;

            await prisma.investment.update({
              where: { id: inv.id },
              data: {
                approvalRouteId: route.id,
                currentStep: rejectedAtStep,
                maxRequiredStep: maxStep,
              },
            });
          }

          // Random comments on ~30% of investments
          if (Math.random() < 0.3 && approverUsers.length > 0) {
            const commenter = randomChoice(approverUsers);
            await prisma.investmentComment.create({
              data: {
                investmentId: inv.id,
                userId: commenter.id,
                body: randomChoice([
                  'Please provide updated vendor quotes before next review.',
                  'Engineering assessment looks solid.',
                  'Can we get a breakdown by cost category?',
                  'Timeline seems aggressive — is 18 months realistic?',
                  'Confirmed budget allocation with finance team.',
                  'Procurement review complete. Three bids received.',
                ]),
              },
            });
          }
        }

        console.log(`    ${actionsCreated} approval actions across ${workflowInvestments.length} investments`);
      }
    }
  }

  // ── Summary ──
  const counts = await Promise.all([
    prisma.segment.count(),
    prisma.generalAccount.count(),
    prisma.investmentSize.count(),
    prisma.investmentRationale.count(),
    prisma.attachmentType.count(),
    prisma.costCategory.count(),
    prisma.customFieldSection.count(),
    prisma.customInvestmentField.count(),
    prisma.user.count(),
    prisma.approvalRoute.count(),
    prisma.approvalRouteStep.count(),
    prisma.investment.count(),
    prisma.budget.count(),
    prisma.forecast.count(),
    prisma.forecastEntry.count(),
  ]);

  console.log('\n' + '='.repeat(60));
  console.log('SEED COMPLETE');
  console.log('='.repeat(60));
  console.log(`  Segments:              ${counts[0]}`);
  console.log(`  General Accounts:      ${counts[1]}`);
  console.log(`  Investment Sizes:      ${counts[2]}`);
  console.log(`  Rationales:            ${counts[3]}`);
  console.log(`  Attachment Types:      ${counts[4]}`);
  console.log(`  Cost Categories:       ${counts[5]}`);
  console.log(`  Custom Field Sections: ${counts[6]}`);
  console.log(`  Custom Fields:         ${counts[7]}`);
  console.log(`  Users:                 ${counts[8]}`);
  console.log(`  Approval Routes:       ${counts[9]}`);
  console.log(`  Approval Steps:        ${counts[10]}`);
  console.log(`  Investments:           ${counts[11]}`);
  console.log(`  Budgets:               ${counts[12]}`);
  console.log(`  Forecasts:             ${counts[13]}`);
  console.log(`  Forecast Entries:      ${counts[14]}`);
  console.log();
}

seed()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

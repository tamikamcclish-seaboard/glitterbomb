import * as XLSX from 'xlsx';
import type {
  UserSummary, UserDetail, GroupSummary, GroupDetail,
  ComputerSummary, ComputerDetail,
} from './types';

const userFieldLabels: Record<string, string> = {
  userPrincipalName: 'UPN',
  givenName: 'First Name',
  surname: 'Last Name',
  telephoneNumber: 'Phone',
  mobile: 'Mobile',
  company: 'Company',
  manager: 'Manager',
  employeeID: 'Employee ID',
  streetAddress: 'Street Address',
  city: 'City',
  state: 'State',
  postalCode: 'Postal Code',
  description: 'Description',
  whenCreated: 'Created',
  whenChanged: 'Changed',
  lastLogon: 'Last Logon',
  pwdLastSet: 'Password Last Set',
  accountExpires: 'Account Expires',
  locked: 'Locked',
  passwordExpired: 'Password Expired',
  groups: 'Groups',
};

const groupFieldLabels: Record<string, string> = {
  managedBy: 'Managed By',
  whenCreated: 'Created',
  whenChanged: 'Changed',
  members: 'Members List',
};

const computerFieldLabels: Record<string, string> = {
  distinguishedName: 'Distinguished Name',
  operatingSystemServicePack: 'Service Pack',
  location: 'Location',
  managedBy: 'Managed By',
  whenCreated: 'Created',
  whenChanged: 'Changed',
  lastLogon: 'Last Logon',
  memberOf: 'Member Of',
};

function formatValue(val: unknown): string {
  if (val == null) return '';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (Array.isArray(val)) {
    return val
      .map((v) => (typeof v === 'object' && v !== null ? (v.name || v.displayName || JSON.stringify(v)) : String(v)))
      .join('; ');
  }
  return String(val);
}

export interface ExportData {
  users: UserSummary[];
  groups: GroupSummary[];
  computers: ComputerSummary[];
  userDetails?: UserDetail[];
  groupDetails?: GroupDetail[];
  computerDetails?: ComputerDetail[];
  userFields?: string[];
  groupFields?: string[];
  computerFields?: string[];
}

export function exportResultsToExcel(data: ExportData) {
  const { users, groups, computers, userDetails, groupDetails, computerDetails,
    userFields = [], groupFields = [], computerFields = [] } = data;

  const wb = XLSX.utils.book_new();

  if (users.length > 0) {
    const detailMap = new Map((userDetails || []).map((d) => [d.samAccountName, d]));
    const rows = users.map((u) => {
      const row: Record<string, string> = {
        'SAM Account': u.samAccountName,
        'Display Name': u.displayName,
        Email: u.mail,
        Department: u.department,
        Title: u.title,
        Enabled: u.enabled ? 'Yes' : 'No',
      };
      const detail = detailMap.get(u.samAccountName);
      if (detail) {
        for (const key of userFields) {
          row[userFieldLabels[key] || key] = formatValue((detail as unknown as Record<string, unknown>)[key]);
        }
      }
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Users');
  }

  if (groups.length > 0) {
    const detailMap = new Map((groupDetails || []).map((d) => [d.distinguishedName, d]));
    const rows = groups.map((g) => {
      const row: Record<string, string> = {
        Name: g.name,
        Description: g.description,
        Members: String(g.memberCount),
      };
      const detail = detailMap.get(g.distinguishedName);
      if (detail) {
        for (const key of groupFields) {
          row[groupFieldLabels[key] || key] = formatValue((detail as unknown as Record<string, unknown>)[key]);
        }
      }
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Groups');
  }

  if (computers.length > 0) {
    const detailMap = new Map((computerDetails || []).map((d) => [d.name, d]));
    const rows = computers.map((c) => {
      const row: Record<string, string> = {
        Name: c.name,
        'DNS Host Name': c.dnsHostName,
        'Operating System': c.operatingSystem,
        'OS Version': c.operatingSystemVersion,
        Description: c.description,
        Enabled: c.enabled ? 'Yes' : 'No',
      };
      const detail = detailMap.get(c.name);
      if (detail) {
        for (const key of computerFields) {
          row[computerFieldLabels[key] || key] = formatValue((detail as unknown as Record<string, unknown>)[key]);
        }
      }
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Servers');
  }

  XLSX.writeFile(wb, 'ad-search-results.xlsx');
}

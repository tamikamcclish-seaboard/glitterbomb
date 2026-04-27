import { Client } from 'ldapts';
import { config } from '../config.js';

export interface UserSummary {
  samAccountName: string;
  displayName: string;
  mail: string;
  department: string;
  title: string;
  enabled: boolean;
}

export interface UserDetail {
  samAccountName: string;
  userPrincipalName: string;
  distinguishedName: string;
  displayName: string;
  givenName: string;
  surname: string;
  mail: string;
  telephoneNumber: string;
  mobile: string;
  title: string;
  department: string;
  company: string;
  manager: string;
  employeeID: string;
  streetAddress: string;
  city: string;
  state: string;
  postalCode: string;
  description: string;
  whenCreated: string;
  whenChanged: string;
  lastLogon: string;
  pwdLastSet: string;
  accountExpires: string;
  enabled: boolean;
  locked: boolean;
  passwordExpired: boolean;
  groups: GroupInfo[];
}

export interface GroupInfo {
  name: string;
  distinguishedName: string;
  description: string;
}

export interface GroupSummary {
  name: string;
  distinguishedName: string;
  description: string;
  memberCount: number;
}

export interface GroupDetail {
  name: string;
  distinguishedName: string;
  description: string;
  managedBy: string;
  whenCreated: string;
  whenChanged: string;
  members: GroupMember[];
}

export interface GroupMember {
  samAccountName: string;
  displayName: string;
  mail: string;
  objectType: string;
}

export interface ComputerSummary {
  name: string;
  dnsHostName: string;
  operatingSystem: string;
  operatingSystemVersion: string;
  description: string;
  enabled: boolean;
}

export interface ComputerDetail {
  name: string;
  distinguishedName: string;
  dnsHostName: string;
  operatingSystem: string;
  operatingSystemVersion: string;
  operatingSystemServicePack: string;
  description: string;
  location: string;
  managedBy: string;
  whenCreated: string;
  whenChanged: string;
  lastLogon: string;
  enabled: boolean;
  memberOf: string[];
}

/** Escape special LDAP filter characters to prevent injection. */
function escapeLdapFilter(input: string): string {
  return input
    .replace(/\\/g, '\\5c')
    .replace(/\*/g, '\\2a')
    .replace(/\(/g, '\\28')
    .replace(/\)/g, '\\29')
    .replace(/\x00/g, '\\00');
}

function asString(value: unknown): string {
  if (value == null) return '';
  if (Array.isArray(value)) return value.length > 0 ? String(value[0]) : '';
  if (value instanceof Buffer) return value.toString();
  return String(value);
}

function asStringArray(value: unknown): string[] {
  if (value == null) return [];
  if (Array.isArray(value)) return value.map(String);
  return [String(value)];
}

function extractCN(dn: string): string {
  const match = dn.match(/^CN=([^,]+)/i);
  return match ? match[1] : dn;
}

/** Convert AD timestamp (100-ns intervals since 1601-01-01) to ISO string. */
function adTimestampToISO(timestamp: string): string {
  if (!timestamp || timestamp === '0' || timestamp === '9223372036854775807') return '';
  try {
    const adEpochDiff = 11644473600000n;
    const ms = BigInt(timestamp) / 10000n - adEpochDiff;
    return new Date(Number(ms)).toISOString();
  } catch {
    return '';
  }
}

function isEnabled(uac: string): boolean {
  const flags = parseInt(uac, 10);
  return isNaN(flags) ? true : (flags & 0x0002) === 0;
}

function isLocked(lockoutTime: string): boolean {
  return !!lockoutTime && lockoutTime !== '0';
}

function isPwdExpired(uac: string): boolean {
  const flags = parseInt(uac, 10);
  return isNaN(flags) ? false : (flags & 0x800000) !== 0;
}

export class ADService {
  private async withClient<T>(fn: (client: Client) => Promise<T>): Promise<T> {
    const client = new Client({
      url: config.ldap.url,
      tlsOptions: { rejectUnauthorized: false },
      timeout: 10000,
      connectTimeout: 10000,
    });

    try {
      await client.bind(config.ldap.bindDN, config.ldap.bindPassword);
      return await fn(client);
    } finally {
      await client.unbind();
    }
  }

  async searchUsers(query: string): Promise<UserSummary[]> {
    if (!query || query.trim().length < 2) return [];

    const escaped = escapeLdapFilter(query.trim());
    const filter = `(&(objectClass=user)(objectCategory=person)(|(sAMAccountName=*${escaped}*)(displayName=*${escaped}*)(mail=*${escaped}*)(givenName=*${escaped}*)(sn=*${escaped}*)))`;

    return this.searchUsersWithFilter(filter);
  }

  async searchUsersWithFilter(filter: string): Promise<UserSummary[]> {

    return this.withClient(async (client) => {
      const { searchEntries } = await client.search(config.ldap.baseDN, {
        filter,
        scope: 'sub',
        attributes: [
          'sAMAccountName', 'displayName', 'mail',
          'department', 'title', 'userAccountControl',
        ],
        sizeLimit: 50,
        timeLimit: 30,
      });

      return searchEntries.map((entry) => ({
        samAccountName: asString(entry['sAMAccountName']),
        displayName: asString(entry['displayName']),
        mail: asString(entry['mail']),
        department: asString(entry['department']),
        title: asString(entry['title']),
        enabled: isEnabled(asString(entry['userAccountControl'])),
      }));
    });
  }

  async getUserDetail(samAccountName: string): Promise<UserDetail | null> {
    const escaped = escapeLdapFilter(samAccountName);
    const filter = `(&(objectClass=user)(objectCategory=person)(sAMAccountName=${escaped}))`;

    return this.withClient(async (client) => {
      const { searchEntries } = await client.search(config.ldap.baseDN, {
        filter,
        scope: 'sub',
        attributes: [
          'sAMAccountName', 'userPrincipalName', 'distinguishedName',
          'displayName', 'givenName', 'sn', 'mail',
          'telephoneNumber', 'mobile',
          'title', 'department', 'company', 'manager',
          'employeeID', 'employeeNumber',
          'streetAddress', 'l', 'st', 'postalCode',
          'description', 'whenCreated', 'whenChanged',
          'lastLogon', 'lastLogonTimestamp', 'pwdLastSet',
          'accountExpires', 'lockoutTime', 'userAccountControl',
          'memberOf',
        ],
      });

      if (searchEntries.length === 0) return null;

      const entry = searchEntries[0];
      const uac = asString(entry['userAccountControl']);
      const lockoutTime = asString(entry['lockoutTime']);
      const memberOfDNs = asStringArray(entry['memberOf']);

      const groups = await this.resolveGroups(client, memberOfDNs);
      const managerDN = asString(entry['manager']);
      const managerName = managerDN ? await this.resolveDisplayName(client, managerDN) : '';

      return {
        samAccountName: asString(entry['sAMAccountName']),
        userPrincipalName: asString(entry['userPrincipalName']),
        distinguishedName: asString(entry['distinguishedName']),
        displayName: asString(entry['displayName']),
        givenName: asString(entry['givenName']),
        surname: asString(entry['sn']),
        mail: asString(entry['mail']),
        telephoneNumber: asString(entry['telephoneNumber']),
        mobile: asString(entry['mobile']),
        title: asString(entry['title']),
        department: asString(entry['department']),
        company: asString(entry['company']),
        manager: managerName,
        employeeID: asString(entry['employeeID']) || asString(entry['employeeNumber']),
        streetAddress: asString(entry['streetAddress']),
        city: asString(entry['l']),
        state: asString(entry['st']),
        postalCode: asString(entry['postalCode']),
        description: asString(entry['description']),
        whenCreated: asString(entry['whenCreated']),
        whenChanged: asString(entry['whenChanged']),
        lastLogon: adTimestampToISO(asString(entry['lastLogonTimestamp']) || asString(entry['lastLogon'])),
        pwdLastSet: adTimestampToISO(asString(entry['pwdLastSet'])),
        accountExpires: adTimestampToISO(asString(entry['accountExpires'])),
        enabled: isEnabled(uac),
        locked: isLocked(lockoutTime),
        passwordExpired: isPwdExpired(uac),
        groups,
      };
    });
  }

  private async resolveDisplayName(client: Client, dn: string): Promise<string> {
    try {
      const { searchEntries } = await client.search(dn, {
        filter: '(objectClass=*)',
        scope: 'base',
        attributes: ['displayName'],
      });
      if (searchEntries.length > 0) {
        const name = asString(searchEntries[0]['displayName']);
        if (name) return name;
      }
    } catch {
      // fall through
    }
    return extractCN(dn);
  }

  private async resolveGroups(client: Client, groupDNs: string[]): Promise<GroupInfo[]> {
    const groups: GroupInfo[] = [];

    for (const dn of groupDNs) {
      try {
        const { searchEntries } = await client.search(dn, {
          filter: '(objectClass=group)',
          scope: 'base',
          attributes: ['cn', 'description', 'distinguishedName'],
        });

        if (searchEntries.length > 0) {
          groups.push({
            name: asString(searchEntries[0]['cn']),
            distinguishedName: asString(searchEntries[0]['distinguishedName']),
            description: asString(searchEntries[0]['description']),
          });
        }
      } catch {
        groups.push({
          name: extractCN(dn),
          distinguishedName: dn,
          description: '',
        });
      }
    }

    return groups.sort((a, b) => a.name.localeCompare(b.name));
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.withClient(async () => {});
      return true;
    } catch {
      return false;
    }
  }

  async searchGroups(query: string): Promise<GroupSummary[]> {
    if (!query || query.trim().length < 2) return [];

    const escaped = escapeLdapFilter(query.trim());
    const filter = `(&(objectClass=group)(|(cn=*${escaped}*)(description=*${escaped}*)))`;

    return this.searchGroupsWithFilter(filter);
  }

  async searchGroupsWithFilter(filter: string): Promise<GroupSummary[]> {
    return this.withClient(async (client) => {
      const { searchEntries } = await client.search(config.ldap.baseDN, {
        filter,
        scope: 'sub',
        attributes: ['cn', 'distinguishedName', 'description', 'member'],
        sizeLimit: 50,
        timeLimit: 30,
      });

      return searchEntries.map((entry) => ({
        name: asString(entry['cn']),
        distinguishedName: asString(entry['distinguishedName']),
        description: asString(entry['description']),
        memberCount: asStringArray(entry['member']).length,
      }));
    });
  }

  async getGroupDetail(groupDN: string): Promise<GroupDetail | null> {
    const escaped = escapeLdapFilter(groupDN);
    const filter = `(&(objectClass=group)(distinguishedName=${escaped}))`;

    return this.withClient(async (client) => {
      const { searchEntries } = await client.search(config.ldap.baseDN, {
        filter,
        scope: 'sub',
        attributes: [
          'cn', 'distinguishedName', 'description', 'managedBy',
          'whenCreated', 'whenChanged', 'member',
        ],
      });

      if (searchEntries.length === 0) return null;

      const entry = searchEntries[0];
      const memberDNs = asStringArray(entry['member']);
      const managedByDN = asString(entry['managedBy']);

      const members = await this.resolveMembers(client, memberDNs);

      return {
        name: asString(entry['cn']),
        distinguishedName: asString(entry['distinguishedName']),
        description: asString(entry['description']),
        managedBy: managedByDN ? extractCN(managedByDN) : '',
        whenCreated: asString(entry['whenCreated']),
        whenChanged: asString(entry['whenChanged']),
        members,
      };
    });
  }

  async searchComputers(query: string): Promise<ComputerSummary[]> {
    if (!query || query.trim().length < 2) return [];

    const escaped = escapeLdapFilter(query.trim());
    const filter = `(&(objectClass=computer)(|(cn=*${escaped}*)(dNSHostName=*${escaped}*)(description=*${escaped}*)(operatingSystem=*${escaped}*)))`;

    return this.searchComputersWithFilter(filter);
  }

  async searchComputersWithFilter(filter: string): Promise<ComputerSummary[]> {
    return this.withClient(async (client) => {
      const { searchEntries } = await client.search(config.ldap.baseDN, {
        filter,
        scope: 'sub',
        attributes: [
          'cn', 'dNSHostName', 'operatingSystem', 'operatingSystemVersion',
          'description', 'userAccountControl',
        ],
        sizeLimit: 50,
        timeLimit: 30,
      });

      return searchEntries.map((entry) => ({
        name: asString(entry['cn']),
        dnsHostName: asString(entry['dNSHostName']),
        operatingSystem: asString(entry['operatingSystem']),
        operatingSystemVersion: asString(entry['operatingSystemVersion']),
        description: asString(entry['description']),
        enabled: isEnabled(asString(entry['userAccountControl'])),
      }));
    });
  }

  async getComputerDetail(computerName: string): Promise<ComputerDetail | null> {
    const escaped = escapeLdapFilter(computerName);
    const filter = `(&(objectClass=computer)(cn=${escaped}))`;

    return this.withClient(async (client) => {
      const { searchEntries } = await client.search(config.ldap.baseDN, {
        filter,
        scope: 'sub',
        attributes: [
          'cn', 'distinguishedName', 'dNSHostName',
          'operatingSystem', 'operatingSystemVersion', 'operatingSystemServicePack',
          'description', 'location', 'managedBy',
          'whenCreated', 'whenChanged', 'lastLogonTimestamp', 'lastLogon',
          'userAccountControl', 'memberOf',
        ],
      });

      if (searchEntries.length === 0) return null;

      const entry = searchEntries[0];
      const managedByDN = asString(entry['managedBy']);
      const memberOfDNs = asStringArray(entry['memberOf']);

      return {
        name: asString(entry['cn']),
        distinguishedName: asString(entry['distinguishedName']),
        dnsHostName: asString(entry['dNSHostName']),
        operatingSystem: asString(entry['operatingSystem']),
        operatingSystemVersion: asString(entry['operatingSystemVersion']),
        operatingSystemServicePack: asString(entry['operatingSystemServicePack']),
        description: asString(entry['description']),
        location: asString(entry['location']),
        managedBy: managedByDN ? extractCN(managedByDN) : '',
        whenCreated: asString(entry['whenCreated']),
        whenChanged: asString(entry['whenChanged']),
        lastLogon: adTimestampToISO(asString(entry['lastLogonTimestamp']) || asString(entry['lastLogon'])),
        enabled: isEnabled(asString(entry['userAccountControl'])),
        memberOf: memberOfDNs.map(extractCN),
      };
    });
  }

  private async resolveMembers(client: Client, memberDNs: string[]): Promise<GroupMember[]> {
    const members: GroupMember[] = [];

    for (const dn of memberDNs) {
      try {
        const { searchEntries } = await client.search(dn, {
          filter: '(|(objectClass=user)(objectClass=group))',
          scope: 'base',
          attributes: ['sAMAccountName', 'displayName', 'mail', 'objectClass'],
        });

        if (searchEntries.length > 0) {
          const e = searchEntries[0];
          const classes = asStringArray(e['objectClass']);
          const objectType = classes.includes('group') ? 'group' : 'user';
          members.push({
            samAccountName: asString(e['sAMAccountName']),
            displayName: asString(e['displayName']),
            mail: asString(e['mail']),
            objectType,
          });
        }
      } catch {
        members.push({
          samAccountName: extractCN(dn),
          displayName: extractCN(dn),
          mail: '',
          objectType: 'unknown',
        });
      }
    }

    return members.sort((a, b) => a.displayName.localeCompare(b.displayName));
  }
}

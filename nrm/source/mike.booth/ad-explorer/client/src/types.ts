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

export interface NLSearchResponse {
  filter: string;
  type: 'users' | 'groups';
  description: string;
  users: UserSummary[];
  groups: GroupSummary[];
}

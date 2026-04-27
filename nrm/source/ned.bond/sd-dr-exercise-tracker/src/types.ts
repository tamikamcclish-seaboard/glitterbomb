export type ReadinessStatus = 'Planned' | 'Requested' | 'Ready in DR' | 'Validated';

export interface ServerRecord {
  serverName: string;
  description: string;
  owner: string;
  serverBootOrder: number | string | null;
  notes: string | null;
}

export interface ApplicationRecord {
  id: string;
  name: string;
  vpgBootOrder: number | null;
  serverCount: number;
  owners: string[];
  ownerSignals: string[];
  hasCrossTeamServers: boolean;
  isSdOwned: boolean;
  servers: ServerRecord[];
}

export interface WorkbookData {
  workbookFile: string;
  sourceSheet: string;
  generatedAt: string;
  detectionRule: string;
  applicationCount: number;
  sdApplicationCount: number;
  serverCount: number;
  applications: ApplicationRecord[];
}

export interface ADUser {
  displayName: string;
  username: string;
  email: string;
}

export interface ExercisePlan {
  name: string;
  coordinator: string[];
  startDate: string;
  endDate: string;
  readyByDate: string;
  notes: string;
  selectedApplications: string[];
  selectedServers: Record<string, string[]>;
  applicationStatuses: Record<string, ReadinessStatus>;
  applicationNotes: Record<string, string>;
}

export interface ExerciseSummary {
  id: number;
  name: string;
  coordinator: string;
  startDate: string;
  endDate: string;
  readyByDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExercisePlanWithId extends ExercisePlan {
  id: number;
  createdAt: string;
  updatedAt: string;
}
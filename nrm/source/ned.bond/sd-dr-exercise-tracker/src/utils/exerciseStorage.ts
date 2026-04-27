import type { ExercisePlan, ReadinessStatus } from '../types';

const STORAGE_KEY = 'sd-dr-exercise-tracker/exercise-plan';

export function createEmptyExercisePlan(): ExercisePlan {
  return {
    name: '',
    coordinator: [],
    startDate: '',
    endDate: '',
    readyByDate: '',
    notes: '',
    selectedApplications: [],
    selectedServers: {},
    applicationStatuses: {},
    applicationNotes: {},
  };
}

export function loadExercisePlan(validApplicationIds: string[]): ExercisePlan {
  if (typeof window === 'undefined') {
    return createEmptyExercisePlan();
  }

  const rawValue = window.localStorage.getItem(STORAGE_KEY);
  if (!rawValue) {
    return createEmptyExercisePlan();
  }

  try {
    const parsedValue = JSON.parse(rawValue) as Partial<ExercisePlan>;
    return sanitizeExercisePlan(parsedValue, validApplicationIds);
  } catch {
    return createEmptyExercisePlan();
  }
}

export function saveExercisePlan(plan: ExercisePlan): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
}

export function clearExercisePlan(): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.removeItem(STORAGE_KEY);
}

function sanitizeExercisePlan(plan: Partial<ExercisePlan>, validApplicationIds: string[]): ExercisePlan {
  const validIdSet = new Set(validApplicationIds);
  const selectedApplications = Array.isArray(plan.selectedApplications)
    ? plan.selectedApplications.filter((applicationId): applicationId is string => typeof applicationId === 'string' && validIdSet.has(applicationId))
    : [];

  const applicationStatuses = sanitizeRecord(plan.applicationStatuses, validIdSet) as Record<string, ReadinessStatus>;
  const applicationNotes = sanitizeRecord(plan.applicationNotes, validIdSet);
  const selectedServers = sanitizeSelectedServers(plan.selectedServers, validIdSet);

  return {
    name: typeof plan.name === 'string' ? plan.name : '',
    coordinator: Array.isArray(plan.coordinator) ? plan.coordinator.filter((c): c is string => typeof c === 'string') : [],
    startDate: typeof plan.startDate === 'string' ? plan.startDate : '',
    endDate: typeof plan.endDate === 'string' ? plan.endDate : '',
    readyByDate: typeof plan.readyByDate === 'string' ? plan.readyByDate : '',
    notes: typeof plan.notes === 'string' ? plan.notes : '',
    selectedApplications,
    selectedServers,
    applicationStatuses,
    applicationNotes,
  };
}

function sanitizeRecord(record: unknown, validIdSet: Set<string>): Record<string, string> {
  if (!record || typeof record !== 'object') {
    return {};
  }

  return Object.entries(record).reduce<Record<string, string>>((accumulator, [key, value]) => {
    if (validIdSet.has(key) && typeof value === 'string') {
      accumulator[key] = value;
    }

    return accumulator;
  }, {});
}

function sanitizeSelectedServers(servers: unknown, validIdSet: Set<string>): Record<string, string[]> {
  if (!servers || typeof servers !== 'object') {
    return {};
  }

  return Object.entries(servers).reduce<Record<string, string[]>>((accumulator, [key, value]) => {
    if (validIdSet.has(key) && Array.isArray(value)) {
      accumulator[key] = value.filter((item): item is string => typeof item === 'string');
    }

    return accumulator;
  }, {});
}
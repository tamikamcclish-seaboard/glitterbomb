import { useCallback, useEffect, useMemo, useState } from 'react';
import { useWorkbookData } from '../context/WorkbookDataContext';
import type { ApplicationRecord, ExercisePlan, ReadinessStatus, ServerRecord, WorkbookData } from '../types';
import { fetchExercise } from '../utils/api';
import { useAutoSave } from './useAutoSave';
import type { SaveStatus } from './useAutoSave';

export const readinessOptions: ReadinessStatus[] = ['Planned', 'Requested', 'Ready in DR', 'Validated'];

export function formatBootOrder(order: number | string | null): string {
  if (order === null || order === undefined || order === '') {
    return 'N/A';
  }

  return String(order);
}

function sortApplications(left: ApplicationRecord, right: ApplicationRecord): number {
  const leftOrder = left.vpgBootOrder ?? Number.MAX_SAFE_INTEGER;
  const rightOrder = right.vpgBootOrder ?? Number.MAX_SAFE_INTEGER;

  if (leftOrder !== rightOrder) {
    return leftOrder - rightOrder;
  }

  return left.name.localeCompare(right.name);
}

export function sortServers(left: ServerRecord, right: ServerRecord): number {
  const leftOrder = typeof left.serverBootOrder === 'number' ? left.serverBootOrder : Number.MAX_SAFE_INTEGER;
  const rightOrder = typeof right.serverBootOrder === 'number' ? right.serverBootOrder : Number.MAX_SAFE_INTEGER;

  if (leftOrder !== rightOrder) {
    return leftOrder - rightOrder;
  }

  return left.serverName.localeCompare(right.serverName);
}

function buildSelectedApplicationMap(selectedIds: string[]): Map<string, number> {
  return selectedIds.reduce((map, applicationId, index) => {
    map.set(applicationId, index + 1);
    return map;
  }, new Map<string, number>());
}

function buildTimelineMessage(exercisePlan: ExercisePlan): string | null {
  if (exercisePlan.startDate && exercisePlan.endDate && exercisePlan.endDate < exercisePlan.startDate) {
    return 'The exercise end date is earlier than the start date.';
  }

  if (exercisePlan.readyByDate && exercisePlan.startDate && exercisePlan.readyByDate > exercisePlan.startDate) {
    return 'The ready-by date should be on or before the exercise start date.';
  }

  return null;
}

function createEmptyExercisePlan(): ExercisePlan {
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

export function useExercisePlan(exerciseId: number) {
  const { workbookData } = useWorkbookData();
  const [exercisePlan, setExercisePlan] = useState<ExercisePlan>(createEmptyExercisePlan);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const { saveStatus, lastSavedAt, resetSaveState } = useAutoSave(exerciseId, exercisePlan);

  const loadExercise = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchExercise(exerciseId);
      setExercisePlan({
        name: data.name,
        coordinator: Array.isArray(data.coordinator) ? data.coordinator : (data.coordinator ? [data.coordinator] : []),
        startDate: data.startDate,
        endDate: data.endDate,
        readyByDate: data.readyByDate,
        notes: data.notes,
        selectedApplications: data.selectedApplications,
        selectedServers: data.selectedServers,
        applicationStatuses: data.applicationStatuses,
        applicationNotes: data.applicationNotes,
      });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load exercise');
    } finally {
      setLoading(false);
    }
  }, [exerciseId]);

  // Load exercise from API on mount or when exerciseId changes
  useEffect(() => {
    resetSaveState();
    loadExercise();
  }, [loadExercise, resetSaveState]);

  const setExerciseField = <T extends keyof ExercisePlan>(field: T, value: ExercisePlan[T]) => {
    setExercisePlan((currentPlan) => ({
      ...currentPlan,
      [field]: value,
    }));
  };

  const toggleApplication = (applicationId: string) => {
    setExercisePlan((currentPlan) => {
      const isSelected = currentPlan.selectedApplications.includes(applicationId);
      let selectedApplications = isSelected
        ? currentPlan.selectedApplications.filter((selectedId) => selectedId !== applicationId)
        : [...currentPlan.selectedApplications, applicationId];

      const nextSelectedServers = { ...currentPlan.selectedServers };

      if (!isSelected) {
        const application = workbookData.applications.find((a) => a.id === applicationId);
        if (application) {
          nextSelectedServers[applicationId] = application.servers.map((s) => s.serverName);
        }

        // Auto-select SQL_GenPRD when Informatica is selected
        if (applicationId === 'informatica' && !selectedApplications.includes('sql-genprd')) {
          selectedApplications = [...selectedApplications, 'sql-genprd'];
          const sqlGenPrd = workbookData.applications.find((a) => a.id === 'sql-genprd');
          if (sqlGenPrd) {
            nextSelectedServers['sql-genprd'] = sqlGenPrd.servers.map((s) => s.serverName);
          }
        }

        return {
          ...currentPlan,
          selectedApplications,
          selectedServers: nextSelectedServers,
        };
      }

      const nextStatuses = { ...currentPlan.applicationStatuses };
      const nextNotes = { ...currentPlan.applicationNotes };
      delete nextStatuses[applicationId];
      delete nextNotes[applicationId];
      delete nextSelectedServers[applicationId];

      return {
        ...currentPlan,
        selectedApplications,
        selectedServers: nextSelectedServers,
        applicationStatuses: nextStatuses,
        applicationNotes: nextNotes,
      };
    });
  };

  const toggleServer = (applicationId: string, serverName: string) => {
    setExercisePlan((currentPlan) => {
      const nextSelectedServers = { ...currentPlan.selectedServers };
      const appServers = nextSelectedServers[applicationId] ?? [];
      const isSelected = appServers.includes(serverName);

      if (isSelected) {
        nextSelectedServers[applicationId] = appServers.filter((s) => s !== serverName);
      } else {
        nextSelectedServers[applicationId] = [...appServers, serverName];
      }

      return {
        ...currentPlan,
        selectedServers: nextSelectedServers,
      };
    });
  };

  const selectAllApplications = () => {
    setExercisePlan((currentPlan) => {
      const allIds = workbookData.applications.map((a) => a.id);
      const allServers: Record<string, string[]> = {};
      for (const application of workbookData.applications) {
        allServers[application.id] = application.servers.map((s) => s.serverName);
      }
      return {
        ...currentPlan,
        selectedApplications: allIds,
        selectedServers: allServers,
      };
    });
  };

  const clearSelectedApplications = () => {
    setExercisePlan((currentPlan) => ({
      ...currentPlan,
      selectedApplications: [],
      selectedServers: {},
      applicationStatuses: {},
      applicationNotes: {},
    }));
  };

  const selectedApplications = useMemo(() => {
    const applicationLookup = new Map(workbookData.applications.map((application) => [application.id, application]));
    return exercisePlan.selectedApplications
      .map((applicationId) => applicationLookup.get(applicationId))
      .filter((application): application is ApplicationRecord => Boolean(application))
      .sort(sortApplications);
  }, [exercisePlan.selectedApplications, workbookData.applications]);

  const selectedApplicationCount = selectedApplications.length;
  const selectedServerCount = selectedApplications.reduce((sum, application) => {
    const appServers = exercisePlan.selectedServers[application.id] ?? [];
    return sum + appServers.length;
  }, 0);

  const selectedOrderMap = useMemo(() => buildSelectedApplicationMap(exercisePlan.selectedApplications), [exercisePlan.selectedApplications]);
  const timelineMessage = useMemo(() => buildTimelineMessage(exercisePlan), [exercisePlan]);

  return {
    exercisePlan,
    loading,
    loadError,
    saveStatus,
    lastSavedAt,
    selectedApplications,
    selectedApplicationCount,
    selectedServerCount,
    selectedOrderMap,
    timelineMessage,
    setExerciseField,
    toggleApplication,
    toggleServer,
    selectAllApplications,
    clearSelectedApplications,
    refetchExercise: loadExercise,
  };
}

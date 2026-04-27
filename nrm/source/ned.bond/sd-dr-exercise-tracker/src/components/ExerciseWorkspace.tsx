import { Box, Button, CircularProgress, Alert, Stack } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { useCallback } from 'react';
import type { ReadinessStatus } from '../types';
import ApplicationCatalog from './ApplicationCatalog';
import ExerciseDetailsPanel from './ExerciseDetailsPanel';
import ExerciseTracker from './ExerciseTracker';
import HeroPanel from './HeroPanel';
import SaveIndicator from './SaveIndicator';
import ServerManifest from './ServerManifest';
import { useApplicationSearch } from '../hooks/useApplicationSearch';
import { useExercisePlan } from '../hooks/useExercisePlan';
import { useWorkbookData } from '../context/WorkbookDataContext';
import { refreshData } from '../utils/api';

interface ExerciseWorkspaceProps {
  exerciseId: number;
  onBack: () => void;
}

export default function ExerciseWorkspace({ exerciseId, onBack }: ExerciseWorkspaceProps) {
  const {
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
    refetchExercise,
  } = useExercisePlan(exerciseId);

  const { refetchWorkbookData } = useWorkbookData();
  const { searchText, setSearchText, filteredApplications } = useApplicationSearch();

  const handleRefreshData = useCallback(async () => {
    await refreshData();
    await refetchWorkbookData();
    await refetchExercise();
  }, [refetchWorkbookData, refetchExercise]);

  const handleStatusChange = (applicationId: string, status: ReadinessStatus) => {
    setExerciseField('applicationStatuses', {
      ...exercisePlan.applicationStatuses,
      [applicationId]: status,
    });
  };

  const handleNotesChange = (applicationId: string, notes: string) => {
    setExerciseField('applicationNotes', {
      ...exercisePlan.applicationNotes,
      [applicationId]: notes,
    });
  };

  if (loading) {
    return (
      <Box className="app-shell" sx={{ display: 'flex', justifyContent: 'center', pt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (loadError) {
    return (
      <Box className="app-shell">
        <Alert severity="error" sx={{ mb: 2 }}>{loadError}</Alert>
        <Button startIcon={<ArrowBackRoundedIcon />} onClick={onBack}>Back to exercises</Button>
      </Box>
    );
  }

  return (
    <Box className="app-shell">
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Button startIcon={<ArrowBackRoundedIcon />} onClick={onBack}>
          Back to exercises
        </Button>
        <SaveIndicator saveStatus={saveStatus} lastSavedAt={lastSavedAt} />
      </Stack>

      <HeroPanel
        selectedApplicationCount={selectedApplicationCount}
        selectedServerCount={selectedServerCount}
        onRefreshData={handleRefreshData}
      />

      <Box className="workspace-grid">
        <ExerciseDetailsPanel
          exercisePlan={exercisePlan}
          selectedApplicationCount={selectedApplicationCount}
          selectedServerCount={selectedServerCount}
          timelineMessage={timelineMessage}
          onFieldChange={setExerciseField}
        />

        <Box className="panel-stack">
          <ApplicationCatalog
            filteredApplications={filteredApplications}
            selectedApplicationIds={exercisePlan.selectedApplications}
            selectedServers={exercisePlan.selectedServers}
            searchText={searchText}
            onSearchChange={setSearchText}
            onSelectAll={selectAllApplications}
            onClearSelection={clearSelectedApplications}
            onToggleApplication={toggleApplication}
            onToggleServer={toggleServer}
          />

          <ExerciseTracker
            selectedApplications={selectedApplications}
            selectedOrderMap={selectedOrderMap}
            exercisePlan={exercisePlan}
            onStatusChange={handleStatusChange}
            onNotesChange={handleNotesChange}
          />
        </Box>
      </Box>

      <ServerManifest
        selectedApplications={selectedApplications}
        exercisePlan={exercisePlan}
      />
    </Box>
  );
}

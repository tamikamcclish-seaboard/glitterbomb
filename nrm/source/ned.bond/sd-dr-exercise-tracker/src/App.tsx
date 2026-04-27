import { useState } from 'react';
import ExerciseManager from './components/ExerciseManager';
import ExerciseWorkspace from './components/ExerciseWorkspace';
import { WorkbookDataProvider } from './context/WorkbookDataContext';
import { useExercises } from './hooks/useExercises';

type AppView = { view: 'list' } | { view: 'exercise'; id: number };

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>({ view: 'list' });
  const { exercises, loading, error, createExercise, removeExercise, refresh } = useExercises();

  const handleCreateExercise = async (name: string) => {
    const id = await createExercise(name);
    setCurrentView({ view: 'exercise', id });
    return id;
  };

  const handleBack = () => {
    refresh();
    setCurrentView({ view: 'list' });
  };

  const content = currentView.view === 'list' ? (
    <ExerciseManager
      exercises={exercises}
      loading={loading}
      error={error}
      onCreateExercise={handleCreateExercise}
      onDeleteExercise={removeExercise}
      onSelectExercise={(id) => setCurrentView({ view: 'exercise', id })}
    />
  ) : (
    <ExerciseWorkspace
      exerciseId={currentView.id}
      onBack={handleBack}
    />
  );

  return <WorkbookDataProvider>{content}</WorkbookDataProvider>;
}

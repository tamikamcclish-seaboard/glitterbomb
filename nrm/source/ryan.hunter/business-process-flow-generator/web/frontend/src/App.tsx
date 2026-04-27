import { useState } from 'react';
import Dashboard from './components/Dashboard';

type AppState = 'dashboard' | 'processing' | 'preview' | 'error';

export interface DiagramData {
  id: string;
  svg: string;
  vdx?: string;
  inputType: 'upload' | 'paste' | 'chat';
  inputPreview: string;
}

function App() {
  const [appState, setAppState] = useState<AppState>('dashboard');
  const [currentDiagram, setCurrentDiagram] = useState<DiagramData | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  const handleProcessStart = () => {
    setAppState('processing');
    setErrorMessage('');
  };

  const handleProcessSuccess = (diagram: DiagramData) => {
    setCurrentDiagram(diagram);
    setAppState('preview');
    setErrorMessage('');
  };

  const handleProcessError = (error: string) => {
    setErrorMessage(error);
    setAppState('error');
  };

  const handleReset = () => {
    setAppState('dashboard');
    setCurrentDiagram(null);
    setErrorMessage('');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-brand-primary">
            ◆ Business Process Flow Generator
          </h1>
          <p className="text-gray-600 mt-1">
            Transform documents, text, and chat into executable flow diagrams
          </p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {appState === 'dashboard' && (
          <Dashboard
            onProcessStart={handleProcessStart}
            onProcessSuccess={handleProcessSuccess}
            onProcessError={handleProcessError}
          />
        )}

        {appState === 'processing' && (
          <ProcessingState onCancel={handleReset} />
        )}

        {appState === 'preview' && currentDiagram && (
          <DiagramPreview
            diagram={currentDiagram}
            onBack={handleReset}
            onError={handleProcessError}
          />
        )}

        {appState === 'error' && (
          <ErrorState message={errorMessage} onRetry={handleReset} />
        )}
      </main>
    </div>
  );
}

// Import components (will be created next)
import ProcessingState from './components/ProcessingState';
import DiagramPreview from './components/DiagramPreview';
import ErrorState from './components/ErrorState';

export default App;

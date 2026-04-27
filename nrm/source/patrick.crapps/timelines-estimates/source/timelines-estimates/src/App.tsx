import { useReducer, useState, useCallback } from 'react';
import type { Assumptions } from './engine/types';
import { formReducer } from './state/formReducer';
import { useEstimate } from './hooks/useEstimate';
import {
  loadInitialFormState,
  loadInitialAssumptions,
  useFormPersistence,
  useAssumptionsPersistence,
} from './hooks/useLocalStorage';
import { generateMarkdown, copyToClipboard, exportMarkdown } from './utils/export';

import { Header } from './components/shared/Header/Header';
import { Toast } from './components/shared/Toast/Toast';
import { ConfirmDialog } from './components/shared/ConfirmDialog/ConfirmDialog';
import { MobileSummaryBar } from './components/shared/MobileSummaryBar/MobileSummaryBar';
import { EstimatePanel } from './components/EstimatePanel/EstimatePanel';

import { ProjectIdentitySection } from './components/sections/ProjectIdentitySection/ProjectIdentitySection';
import { ScopeSection } from './components/sections/ScopeSection/ScopeSection';
import { ArchitectureSection } from './components/sections/ArchitectureSection/ArchitectureSection';
import { IntegrationSection } from './components/sections/IntegrationSection/IntegrationSection';
import { QualitySection } from './components/sections/QualitySection/QualitySection';
import { WorkflowSection } from './components/sections/WorkflowSection/WorkflowSection';
import { DeploymentSection } from './components/sections/DeploymentSection/DeploymentSection';
import { DocumentationSection } from './components/sections/DocumentationSection/DocumentationSection';
import { AssumptionsSection } from './components/sections/AssumptionsSection/AssumptionsSection';

import './App.css';

type AssumptionsAction =
  | { type: 'SET_ASSUMPTION'; field: keyof Assumptions; value: number }
  | { type: 'RESET' }
  | { type: 'LOAD'; state: Assumptions };

function assumptionsReducer(state: Assumptions, action: AssumptionsAction): Assumptions {
  switch (action.type) {
    case 'SET_ASSUMPTION':
      return { ...state, [action.field]: action.value };
    case 'RESET':
      return loadInitialAssumptions();
    case 'LOAD':
      return action.state;
    default:
      return state;
  }
}

const DEFAULT_SECTIONS_OPEN: Record<string, boolean> = {
  projectIdentity: true,
  scope: true,
  architecture: true,
  integration: true,
  quality: true,
  workflow: true,
  deployment: true,
  documentation: true,
  assumptions: false,
};

function App() {
  const [formState, formDispatch] = useReducer(formReducer, undefined, loadInitialFormState);
  const [assumptions, assumptionsDispatch] = useReducer(assumptionsReducer, undefined, loadInitialAssumptions);
  const estimate = useEstimate(formState, assumptions);

  useFormPersistence(formState);
  useAssumptionsPersistence(assumptions);

  const [sectionsOpen, setSectionsOpen] = useState<Record<string, boolean>>(DEFAULT_SECTIONS_OPEN);
  const [toast, setToast] = useState<{ message: string } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const toggleSection = useCallback((key: string) => {
    setSectionsOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleCopyToClipboard = useCallback(async () => {
    try {
      const markdown = generateMarkdown(formState, assumptions, estimate);
      await copyToClipboard(markdown);
      setToast({ message: 'Copied to clipboard!' });
    } catch {
      setToast({ message: 'Failed to copy to clipboard' });
    }
  }, [formState, assumptions, estimate]);

  const handleExportMarkdown = useCallback(() => {
    exportMarkdown(formState, assumptions, estimate);
    setToast({ message: 'Estimate exported!' });
  }, [formState, assumptions, estimate]);

  const handleReset = useCallback(() => {
    setConfirmOpen(true);
  }, []);

  const handleConfirmReset = useCallback(() => {
    formDispatch({ type: 'RESET' });
    assumptionsDispatch({ type: 'RESET' });
    setConfirmOpen(false);
    setToast({ message: 'Form reset' });
  }, []);

  const handleLoadExample = useCallback(() => {
    formDispatch({ type: 'LOAD_EXAMPLE' });
    setToast({ message: 'Example project loaded' });
  }, []);

  const handleAssumptionsChange = useCallback((field: keyof Assumptions, value: number) => {
    assumptionsDispatch({ type: 'SET_ASSUMPTION', field, value });
  }, []);

  const handleDismissToast = useCallback(() => {
    setToast(null);
  }, []);

  return (
    <>
      <Header
        onReset={handleReset}
        onLoadExample={handleLoadExample}
        onCopy={handleCopyToClipboard}
        onExport={handleExportMarkdown}
      />

      <main className="app-layout">
        <div className="form-column">
          <ProjectIdentitySection
            formState={formState}
            dispatch={formDispatch}
            isOpen={sectionsOpen.projectIdentity}
            onToggle={() => toggleSection('projectIdentity')}
          />
          <ScopeSection
            formState={formState}
            dispatch={formDispatch}
            isOpen={sectionsOpen.scope}
            onToggle={() => toggleSection('scope')}
          />
          <ArchitectureSection
            formState={formState}
            dispatch={formDispatch}
            isOpen={sectionsOpen.architecture}
            onToggle={() => toggleSection('architecture')}
          />
          <IntegrationSection
            formState={formState}
            dispatch={formDispatch}
            isOpen={sectionsOpen.integration}
            onToggle={() => toggleSection('integration')}
          />
          <QualitySection
            formState={formState}
            dispatch={formDispatch}
            isOpen={sectionsOpen.quality}
            onToggle={() => toggleSection('quality')}
          />
          <WorkflowSection
            formState={formState}
            dispatch={formDispatch}
            isOpen={sectionsOpen.workflow}
            onToggle={() => toggleSection('workflow')}
          />
          <DeploymentSection
            formState={formState}
            dispatch={formDispatch}
            isOpen={sectionsOpen.deployment}
            onToggle={() => toggleSection('deployment')}
          />
          <DocumentationSection
            formState={formState}
            dispatch={formDispatch}
            isOpen={sectionsOpen.documentation}
            onToggle={() => toggleSection('documentation')}
          />
          <AssumptionsSection
            assumptions={assumptions}
            onAssumptionsChange={handleAssumptionsChange}
            isOpen={sectionsOpen.assumptions}
            onToggle={() => toggleSection('assumptions')}
          />
        </div>

        <div className="panel-column">
          <EstimatePanel estimate={estimate} />
        </div>
      </main>

      <MobileSummaryBar totalHours={estimate.totalHours} calendarDays={estimate.calendarDays} />

      {toast && <Toast message={toast.message} onDismiss={handleDismissToast} />}

      <ConfirmDialog
        message="Reset all fields? This cannot be undone."
        isOpen={confirmOpen}
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}

export default App;

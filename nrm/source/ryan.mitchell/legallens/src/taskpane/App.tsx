/**
 * Main App component — routes between views
 */

import React, { useEffect } from 'react';
import { useAppStore } from '../store/store';
import { Header } from './components/Header';
import { RiskSummary } from './components/RiskSummary';
import { FlaggedClauseList } from './components/FlaggedClauseList';
import { ClauseDetail } from './components/ClauseDetail';
import { SettingsPanel } from './components/SettingsPanel';
import { LoadingState } from './components/LoadingState';
import { ErrorState } from './components/ErrorState';
import { QuickActions } from './components/QuickActions';
import { ClauseLibrary } from './components/ClauseLibrary';
import { CompareView } from './components/CompareView';
import { documentService, analyzeDocument } from '../services';
import { telemetryService } from '../services/telemetryService';

export const App: React.FC = () => {
  const {
    view,
    isAnalyzing,
    analysisResult,
    analysisError,
    selectedClause,
    setAnalyzing,
    setAnalysisResult,
    setAnalysisError,
    setUser,
  } = useAppStore();

  useEffect(() => {
    // Initialize services
    documentService.initialize().then(() => {
      setUser('developer@seaboard.com', 'Legal Admin');
    });
    telemetryService.trackEvent('app_initialized');
  }, []);

  // Track view changes
  useEffect(() => {
    telemetryService.trackPageView(view);
  }, [view]);

  const handleAnalyze = async () => {
    const stopTimer = telemetryService.trackAnalysisStarted();
    try {
      // Clear previous results before starting new analysis
      setAnalysisResult(null);
      setAnalyzing(true, 'Extracting document content...');

      let content;
      try {
        content = await documentService.getDocumentContent();
      } catch (docError) {
        throw new Error(
          'Could not read the document. Make sure a contract is open in Word and the add-in is loaded properly.'
        );
      }

      if (!content.text || content.text.trim().length < 50) {
        throw new Error(
          'The document appears to be empty or too short. Open a contract and try again.'
        );
      }

      setAnalyzing(true, 'Sending to Claude for analysis...');
      const result = await analyzeDocument(content.text);

      setAnalysisResult(result);
      stopTimer();
      telemetryService.trackAnalysisCompleted(
        result.summary.clausesAnalyzed,
        result.summary.clausesFlagged
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Analysis failed';
      setAnalysisError(msg);
      telemetryService.trackAnalysisFailed(msg);
    }
  };

  const renderContent = () => {
    if (view === 'settings') {
      return <SettingsPanel />;
    }

    if (view === 'library') {
      return <ClauseLibrary />;
    }

    if (view === 'compare') {
      return <CompareView />;
    }


    if (view === 'clause-detail' && selectedClause) {
      return <ClauseDetail clause={selectedClause} />;
    }

    if (isAnalyzing) {
      return <LoadingState />;
    }

    if (analysisError) {
      return <ErrorState error={analysisError} onRetry={handleAnalyze} />;
    }

    if (!analysisResult) {
      return <EmptyState onAnalyze={handleAnalyze} />;
    }

    // Check if the document was identified as NOT a contract
    if ((analysisResult as any).documentType === 'non-contract') {
      return (
        <NonContractState
          description={(analysisResult as any).documentDescription}
          explanation={analysisResult.summary.explanation}
          onRetry={handleAnalyze}
        />
      );
    }

    return (
      <>
        <RiskSummary summary={analysisResult.summary} />
        <FlaggedClauseList clauses={analysisResult.clauses} />
        <QuickActions />
      </>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Header onAnalyze={handleAnalyze} />
      <div className="app-content">{renderContent()}</div>
      <div className="app-footer">
        {analysisResult && (
          <>
            <span>
              Last analyzed:{' '}
              {new Date(analysisResult.timestamp).toLocaleTimeString()}
            </span>
            <button
              onClick={handleAnalyze}
              style={{
                background: 'none',
                border: 'none',
                color: '#0078D4',
                cursor: 'pointer',
                fontSize: '11px',
              }}
            >
              Refresh
            </button>
          </>
        )}
      </div>
    </div>
  );
};

const EmptyState: React.FC<{ onAnalyze: () => void }> = ({ onAnalyze }) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      padding: '24px',
      textAlign: 'center',
    }}
  >
    <div style={{ fontSize: '48px', marginBottom: '16px' }}>📋</div>
    <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>
      Ready to Analyze
    </h2>
    <p
      style={{
        color: '#616161',
        fontSize: '13px',
        marginBottom: '24px',
        maxWidth: '280px',
      }}
    >
      Open a contract in Word and click Analyze to identify risks, deviations,
      and suggested improvements.
    </p>
    <button
      onClick={onAnalyze}
      style={{
        background: '#0078D4',
        color: '#fff',
        border: 'none',
        borderRadius: '4px',
        padding: '10px 24px',
        fontSize: '14px',
        fontWeight: 600,
        cursor: 'pointer',
      }}
    >
      Analyze Document
    </button>
  </div>
);

interface NonContractStateProps {
  description?: string;
  explanation?: string;
  onRetry: () => void;
}

const NonContractState: React.FC<NonContractStateProps> = ({ description, explanation, onRetry }) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      padding: '24px',
      textAlign: 'center',
    }}
  >
    <div style={{ fontSize: '48px', marginBottom: '16px' }}>📄</div>
    <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px', color: '#0078D4' }}>
      Not a Contract
    </h2>
    {description && (
      <p style={{ color: '#323130', fontSize: '14px', fontWeight: 500, marginBottom: '8px' }}>
        This document appears to be: <strong>{description}</strong>
      </p>
    )}
    <p
      style={{
        color: '#616161',
        fontSize: '13px',
        marginBottom: '24px',
        maxWidth: '320px',
        lineHeight: '1.5',
      }}
    >
      {explanation || 'LegalLens is designed to analyze commercial contracts such as MSAs, NDAs, vendor agreements, and similar legal documents. Open a contract and try again.'}
    </p>
    <button
      onClick={onRetry}
      style={{
        background: '#0078D4',
        color: '#fff',
        border: 'none',
        borderRadius: '4px',
        padding: '10px 24px',
        fontSize: '14px',
        fontWeight: 600,
        cursor: 'pointer',
      }}
    >
      Try Another Document
    </button>
  </div>
);

/**
 * CompareView — side-by-side document version comparison
 */

import React, { useState, useRef } from 'react';
import {
  Button,
  Badge,
  Tooltip,
  Card,
  Spinner,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
} from '@fluentui/react-components';
import {
  ArrowLeftRegular,
  DocumentArrowUpRegular,
  ArrowSyncRegular,
  CheckmarkCircleRegular,
  DismissCircleRegular,
  SubtractCircleRegular,
  AddCircleRegular,
} from '@fluentui/react-icons';
import { useAppStore } from '../../store/store';
import { documentService } from '../../services';
import {
  compareService,
  ComparisonResult,
  ChangeType,
  RiskImpact,
  ClauseChange,
} from '../../services/compareService';

const changeIcons: Record<ChangeType, { icon: React.ReactNode; label: string; color: string }> = {
  [ChangeType.Added]: { icon: <AddCircleRegular />, label: 'Added', color: '#107C10' },
  [ChangeType.Removed]: { icon: <DismissCircleRegular />, label: 'Removed', color: '#D13438' },
  [ChangeType.Modified]: { icon: <ArrowSyncRegular />, label: 'Modified', color: '#0078D4' },
  [ChangeType.Unchanged]: { icon: <SubtractCircleRegular />, label: 'Unchanged', color: '#919191' },
};

const riskImpactConfig: Record<RiskImpact, { emoji: string; label: string; color: string }> = {
  [RiskImpact.Improved]: { emoji: '↗️', label: 'Risk Improved', color: '#107C10' },
  [RiskImpact.Neutral]: { emoji: '➡️', label: 'No Impact', color: '#919191' },
  [RiskImpact.Worsened]: { emoji: '↘️', label: 'Risk Worsened', color: '#D13438' },
};

const significanceColors: Record<string, string> = {
  minor: '#919191',
  moderate: '#CA5010',
  major: '#D13438',
};

export const CompareView: React.FC = () => {
  const { setView } = useAppStore();
  const [comparing, setComparing] = useState(false);
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showUnchanged, setShowUnchanged] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleCompare = async (file: File) => {
    try {
      setComparing(true);
      setError(null);

      // Get current document
      const currentDoc = await documentService.getDocumentContent();
      const uploadedText = await compareService.readFileText(file);

      // Run comparison
      const compResult = await compareService.compareDocuments(
        currentDoc.text,
        uploadedText,
        'Current Document',
        file.name
      );

      setResult(compResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Comparison failed');
    } finally {
      setComparing(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleCompare(file);
    }
  };

  const filteredChanges = result
    ? showUnchanged
      ? result.changes
      : result.changes.filter((c) => c.changeType !== ChangeType.Unchanged)
    : [];

  if (comparing) {
    return (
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
        <Spinner size="large" />
        <p style={{ marginTop: '16px', fontSize: '14px', fontWeight: 600 }}>
          Comparing Documents
        </p>
        <p style={{ color: '#616161', fontSize: '13px' }}>
          Analyzing differences in clauses and risk impact...
        </p>
      </div>
    );
  }

  if (!result) {
    return (
      <div style={{ padding: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
          <Button
            appearance="subtle"
            icon={<ArrowLeftRegular />}
            size="small"
            onClick={() => setView('summary')}
          />
          <span style={{ fontWeight: 600, fontSize: '14px' }}>Compare Versions</span>
        </div>

        {error && (
          <MessageBar intent="error" style={{ marginBottom: '12px' }}>
            <MessageBarBody>
              <MessageBarTitle>Comparison Failed</MessageBarTitle>
              {error}
            </MessageBarBody>
          </MessageBar>
        )}

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '40px 24px',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔄</div>
          <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>
            Compare Document Versions
          </h2>
          <p
            style={{
              color: '#616161',
              fontSize: '13px',
              marginBottom: '24px',
              maxWidth: '300px',
              lineHeight: 1.5,
            }}
          >
            Upload a previous version of the contract to detect changes in
            clauses, terms, and risk profiles. The current document in Word
            will be used as the base.
          </p>

          <input
            ref={fileRef}
            type="file"
            accept=".txt,.doc,.docx"
            aria-label="Upload previous contract version"
            style={{ display: 'none' }}
            onChange={handleFileSelect}
          />

          <Button
            appearance="primary"
            size="large"
            icon={<DocumentArrowUpRegular />}
            onClick={() => fileRef.current?.click()}
          >
            Upload Previous Version
          </Button>

          <p style={{ color: '#919191', fontSize: '11px', marginTop: '12px' }}>
            Supports .txt, .doc, .docx files
          </p>
        </div>
      </div>
    );
  }

  // Results view
  return (
    <div style={{ padding: '12px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
        <Button
          appearance="subtle"
          icon={<ArrowLeftRegular />}
          size="small"
          onClick={() => {
            setResult(null);
            setView('summary');
          }}
        />
        <span style={{ fontWeight: 600, fontSize: '14px' }}>Comparison Results</span>
      </div>

      {/* Summary Card */}
      <Card style={{ padding: '12px', marginBottom: '12px' }}>
        <div style={{ fontSize: '12px', color: '#616161', marginBottom: '8px' }}>
          <strong>{result.baseVersion.name}</strong> vs{' '}
          <strong>{result.compareVersion.name}</strong>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <StatBadge label="Changes" value={result.summary.totalChanges} color="#0078D4" />
          <StatBadge label="Added" value={result.summary.added} color="#107C10" />
          <StatBadge label="Removed" value={result.summary.removed} color="#D13438" />
          <StatBadge label="Modified" value={result.summary.modified} color="#CA5010" />
        </div>

        <div style={{ display: 'flex', gap: '12px', marginBottom: '8px' }}>
          <span style={{ fontSize: '12px' }}>
            <span style={{ color: '#107C10' }}>↗ {result.summary.riskImproved} improved</span>
          </span>
          <span style={{ fontSize: '12px' }}>
            <span style={{ color: '#D13438' }}>↘ {result.summary.riskWorsened} worsened</span>
          </span>
        </div>

        <p style={{ fontSize: '12px', color: '#424242', lineHeight: 1.5 }}>
          {result.summary.overallAssessment}
        </p>
      </Card>

      {/* Filter */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '8px',
        }}
      >
        <div className="section-header" style={{ marginBottom: 0 }}>
          CLAUSE CHANGES
        </div>
        <Button
          appearance="subtle"
          size="small"
          onClick={() => setShowUnchanged(!showUnchanged)}
        >
          {showUnchanged ? 'Hide Unchanged' : 'Show All'}
        </Button>
      </div>

      {/* Change Cards */}
      {filteredChanges.map((change) => (
        <ChangeCard key={change.id} change={change} />
      ))}

      {/* Actions */}
      <div style={{ marginTop: '16px' }} className="action-row">
        <Button
          appearance="secondary"
          size="small"
          icon={<DocumentArrowUpRegular />}
          onClick={() => {
            setResult(null);
          }}
        >
          Compare Another
        </Button>
      </div>
    </div>
  );
};

const ChangeCard: React.FC<{ change: ClauseChange }> = ({ change }) => {
  const [expanded, setExpanded] = useState(change.changeType !== ChangeType.Unchanged);
  const typeConfig = changeIcons[change.changeType];
  const impactConfig = riskImpactConfig[change.riskImpact];

  return (
    <Card
      style={{
        padding: '10px 12px',
        marginBottom: '8px',
        borderLeft: `3px solid ${typeConfig.color}`,
        cursor: 'pointer',
      }}
      onClick={() => setExpanded(!expanded)}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ color: typeConfig.color }}>{typeConfig.icon}</span>
          <span style={{ fontSize: '13px', fontWeight: 600 }}>
            §{change.sectionNumber} — {change.sectionTitle}
          </span>
        </div>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <Badge
            appearance="outline"
            size="small"
            style={{ color: significanceColors[change.significance] }}
          >
            {change.significance}
          </Badge>
          <Tooltip content={impactConfig.label} relationship="label">
            <span style={{ fontSize: '14px' }}>{impactConfig.emoji}</span>
          </Tooltip>
        </div>
      </div>

      {expanded && (
        <div style={{ marginTop: '8px' }}>
          <p style={{ fontSize: '12px', color: '#424242', marginBottom: '8px', lineHeight: 1.5 }}>
            {change.explanation}
          </p>

          {/* Side-by-side diff */}
          {change.changeType === ChangeType.Modified && (
            <div style={{ display: 'flex', gap: '8px', fontSize: '11px' }}>
              <div
                style={{
                  flex: 1,
                  background: '#FDE7E9',
                  padding: '8px',
                  borderRadius: '4px',
                  lineHeight: 1.5,
                }}
              >
                <div style={{ fontWeight: 600, color: '#D13438', marginBottom: '4px' }}>
                  Previous
                </div>
                {change.baseText}
              </div>
              <div
                style={{
                  flex: 1,
                  background: '#DFF6DD',
                  padding: '8px',
                  borderRadius: '4px',
                  lineHeight: 1.5,
                }}
              >
                <div style={{ fontWeight: 600, color: '#107C10', marginBottom: '4px' }}>
                  Current
                </div>
                {change.compareText}
              </div>
            </div>
          )}

          {change.changeType === ChangeType.Added && (
            <div
              style={{
                background: '#DFF6DD',
                padding: '8px',
                borderRadius: '4px',
                fontSize: '11px',
                lineHeight: 1.5,
              }}
            >
              <div style={{ fontWeight: 600, color: '#107C10', marginBottom: '4px' }}>Added</div>
              {change.compareText}
            </div>
          )}

          {change.changeType === ChangeType.Removed && (
            <div
              style={{
                background: '#FDE7E9',
                padding: '8px',
                borderRadius: '4px',
                fontSize: '11px',
                lineHeight: 1.5,
              }}
            >
              <div style={{ fontWeight: 600, color: '#D13438', marginBottom: '4px' }}>Removed</div>
              {change.baseText}
            </div>
          )}
        </div>
      )}
    </Card>
  );
};

const StatBadge: React.FC<{ label: string; value: number; color: string }> = ({
  label,
  value,
  color,
}) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '4px 12px',
      background: '#fff',
      border: '1px solid #E1DFDD',
      borderRadius: '4px',
      minWidth: '50px',
    }}
  >
    <span style={{ fontSize: '16px', fontWeight: 700, color }}>{value}</span>
    <span style={{ fontSize: '9px', color: '#616161', textTransform: 'uppercase' }}>{label}</span>
  </div>
);

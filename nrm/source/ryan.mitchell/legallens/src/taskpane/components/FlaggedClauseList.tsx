/**
 * List of flagged clauses from analysis
 */

import React from 'react';
import { Badge, Button, Tooltip } from '@fluentui/react-components';
import { EyeRegular, WrenchRegular } from '@fluentui/react-icons';
import {
  ClauseAnalysis,
  RiskLevel,
  RecommendedAction,
} from '../../models/analysis';
import { useAppStore } from '../../store/store';
import { documentService } from '../../services';

interface FlaggedClauseListProps {
  clauses: ClauseAnalysis[];
}

const riskEmoji: Record<RiskLevel, string> = {
  [RiskLevel.Low]: '🟢',
  [RiskLevel.Medium]: '🟡',
  [RiskLevel.High]: '🔴',
  [RiskLevel.Critical]: '⚫',
};

const actionLabel: Record<RecommendedAction, string> = {
  [RecommendedAction.Accept]: 'Accept',
  [RecommendedAction.Review]: 'Review',
  [RecommendedAction.Escalate]: 'Escalate',
  [RecommendedAction.Reject]: 'Reject',
};

export const FlaggedClauseList: React.FC<FlaggedClauseListProps> = ({
  clauses,
}) => {
  const { selectClause, acceptedClauseIds } = useAppStore();

  // Show flagged clauses first, then OK ones
  const flagged = clauses.filter((c) => c.riskLevel !== RiskLevel.Low);
  const ok = clauses.filter((c) => c.riskLevel === RiskLevel.Low);

  return (
    <div>
      {flagged.length > 0 && (
        <>
          <div className="section-header">FLAGGED CLAUSES</div>
          {flagged.map((clause) => (
            <ClauseCard
              key={clause.id}
              clause={clause}
              onSelect={() => selectClause(clause)}
              accepted={acceptedClauseIds.has(clause.id)}
            />
          ))}
        </>
      )}

      {ok.length > 0 && (
        <>
          <div className="section-header" style={{ marginTop: '16px' }}>
            CONFORMING CLAUSES ({ok.length})
          </div>
          {ok.map((clause) => (
            <ClauseCard
              key={clause.id}
              clause={clause}
              onSelect={() => selectClause(clause)}
              compact
              accepted={acceptedClauseIds.has(clause.id)}
            />
          ))}
        </>
      )}
    </div>
  );
};

const ClauseCard: React.FC<{
  clause: ClauseAnalysis;
  onSelect: () => void;
  compact?: boolean;
  accepted?: boolean;
}> = ({ clause, onSelect, compact, accepted }) => {
  const [viewStatus, setViewStatus] = React.useState<'idle' | 'not-found'>('idle');

  const handleView = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setViewStatus('idle');
    const found = await documentService.navigateToText(clause.text.substring(0, 60));
    if (!found) {
      setViewStatus('not-found');
      setTimeout(() => setViewStatus('idle'), 3000);
    }
  };

  return (
    <div
      className="card"
      onClick={onSelect}
      style={{
        padding: compact ? '8px 12px' : '12px',
        borderLeft: compact
          ? undefined
          : `3px solid ${accepted ? '#A19F9D' : getRiskColor(clause.riskLevel)}`,
        opacity: accepted ? 0.6 : 1,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '8px',
        }}
      >
        <div style={{ flex: 1 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              marginBottom: compact ? '0' : '4px',
            }}
          >
            <span style={{ fontSize: '14px' }}>
              {riskEmoji[clause.riskLevel]}
            </span>
            <span
              style={{
                fontSize: '13px',
                fontWeight: 600,
                color: accepted ? '#A19F9D' : undefined,
              }}
            >
              Section {clause.sectionNumber} — {clause.sectionTitle}
            </span>
            {accepted && (
              <Badge
                appearance="filled"
                color="success"
                size="small"
                style={{ marginLeft: '4px', fontSize: '10px' }}
              >
                Accepted
              </Badge>
            )}
          </div>

          {!compact && (
            <p
              style={{
                fontSize: '12px',
                color: accepted ? '#A19F9D' : '#616161',
                margin: '4px 0',
                lineHeight: 1.4,
              }}
            >
              {clause.explanation.length > 120
                ? clause.explanation.substring(0, 120) + '...'
                : clause.explanation}
            </p>
          )}
        </div>
      </div>

      {!compact && (
        <div className="action-row">
          <Tooltip
            content={viewStatus === 'not-found' ? 'Text not found in document' : 'Navigate to clause in document'}
            relationship="label"
          >
            <Button
              appearance="subtle"
              size="small"
              icon={<EyeRegular />}
              onClick={handleView}
              style={viewStatus === 'not-found' ? { color: '#D13438' } : undefined}
            >
              {viewStatus === 'not-found' ? 'Not Found' : 'View'}
            </Button>
          </Tooltip>
          <Tooltip
            content="View suggested alternative language"
            relationship="label"
          >
            <Button
              appearance="subtle"
              size="small"
              icon={<WrenchRegular />}
              onClick={(e) => {
                e.stopPropagation();
                onSelect();
              }}
            >
              Suggest Fix
            </Button>
          </Tooltip>
          {clause.recommendedAction === RecommendedAction.Escalate && (
            <span
              style={{
                fontSize: '10px',
                color: '#D13438',
                fontWeight: 600,
                alignSelf: 'center',
                textTransform: 'uppercase',
              }}
            >
              Escalation Required
            </span>
          )}
        </div>
      )}
    </div>
  );
};

function getRiskColor(level: RiskLevel): string {
  switch (level) {
    case RiskLevel.Low:
      return '#107C10';
    case RiskLevel.Medium:
      return '#FFB900';
    case RiskLevel.High:
      return '#D13438';
    case RiskLevel.Critical:
      return '#6E0811';
  }
}

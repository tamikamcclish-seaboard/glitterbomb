/**
 * Risk Summary card — top-level risk overview
 */

import React from 'react';
import { Badge } from '@fluentui/react-components';
import { RiskSummary as RiskSummaryType, RiskLevel } from '../../models/analysis';

interface RiskSummaryProps {
  summary: RiskSummaryType;
}

const riskConfig: Record<
  RiskLevel,
  { label: string; emoji: string; color: string; badgeColor: 'success' | 'warning' | 'danger' | 'important' }
> = {
  [RiskLevel.Low]: { label: 'LOW RISK', emoji: '🟢', color: '#107C10', badgeColor: 'success' },
  [RiskLevel.Medium]: { label: 'MEDIUM RISK', emoji: '🟡', color: '#FFB900', badgeColor: 'warning' },
  [RiskLevel.High]: { label: 'HIGH RISK', emoji: '🔴', color: '#D13438', badgeColor: 'danger' },
  [RiskLevel.Critical]: { label: 'CRITICAL RISK', emoji: '⚫', color: '#6E0811', badgeColor: 'important' },
};

export const RiskSummary: React.FC<RiskSummaryProps> = ({ summary }) => {
  const config = riskConfig[summary.overall];
  const riskClass = summary.overall.toString();

  return (
    <div style={{ marginBottom: '12px' }}>
      <div className="section-header">RISK SUMMARY</div>

      {/* Overall score card */}
      <div className="card" style={{ borderLeft: `4px solid ${config.color}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <span style={{ fontSize: '20px' }}>{config.emoji}</span>
          <span style={{ fontSize: '16px', fontWeight: 700, color: config.color }}>
            {config.label}
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '13px',
            color: '#616161',
            marginBottom: '8px',
          }}
        >
          <span>Risk Score: {summary.score}/100</span>
          <span>{summary.clausesAnalyzed} clauses analyzed</span>
        </div>

        <div
          style={{
            fontSize: '10px',
            color: '#8A8886',
            marginBottom: '8px',
            fontStyle: 'italic',
          }}
        >
          Higher score = greater risk
        </div>

        {summary.clausesFlagged > 0 && (
          <Badge color={config.badgeColor} appearance="filled" size="small">
            {summary.clausesFlagged} require{summary.clausesFlagged === 1 ? 's' : ''} attention
          </Badge>
        )}
      </div>

      {/* Risk dimension breakdown */}
      <div className="card">
        <div className="section-header" style={{ marginBottom: '12px' }}>
          Risk Breakdown
        </div>
        {summary.dimensions.map((dim) => {
          const level =
            dim.score >= 75
              ? 'critical'
              : dim.score >= 50
                ? 'high'
                : dim.score >= 25
                  ? 'medium'
                  : 'low';
          const levelLabel =
            dim.score >= 75
              ? 'Critical'
              : dim.score >= 50
                ? 'High'
                : dim.score >= 25
                  ? 'Medium'
                  : 'Low';
          return (
            <div key={dim.name} style={{ marginBottom: '8px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '12px',
                  marginBottom: '2px',
                }}
              >
                <span style={{ fontWeight: 500 }}>{dim.name}</span>
                <span style={{ color: '#616161' }}>
                  {dim.score} — {levelLabel}
                </span>
              </div>
              <div className="risk-bar">
                <div
                  className={`risk-bar-fill ${level}`}
                  style={{ width: `${dim.score}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Clause count summary */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          justifyContent: 'center',
          padding: '8px 0',
        }}
      >
        <CountBadge label="Total" count={summary.clausesAnalyzed} color="#0078D4" />
        <CountBadge
          label="OK"
          count={summary.clausesAnalyzed - summary.clausesFlagged}
          color="#107C10"
        />
        <CountBadge label="Flagged" count={summary.clausesFlagged} color="#D13438" />
      </div>
    </div>
  );
};

const CountBadge: React.FC<{ label: string; count: number; color: string }> = ({
  label,
  count,
  color,
}) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '6px 16px',
      background: '#fff',
      border: '1px solid #E1DFDD',
      borderRadius: '6px',
      minWidth: '60px',
    }}
  >
    <span style={{ fontSize: '18px', fontWeight: 700, color }}>{count}</span>
    <span style={{ fontSize: '10px', color: '#616161', textTransform: 'uppercase' }}>
      {label}
    </span>
  </div>
);

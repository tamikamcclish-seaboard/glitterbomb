/**
 * Clause detail panel — shown when a flagged clause is selected
 */

import React, { useState } from 'react';
import {
  Button,
  Badge,
  RadioGroup,
  Radio,
  Tooltip,
  Textarea,
  Dropdown,
  Option,
  MessageBar,
  MessageBarBody,
} from '@fluentui/react-components';
import {
  ArrowLeftRegular,
  ChevronUpRegular,
  ChevronDownRegular,
  CommentRegular,
  CopyRegular,
  ArrowUpRegular,
  CheckmarkRegular,
  ThumbLikeRegular,
  ThumbDislikeRegular,
  ThumbLikeFilled,
  ThumbDislikeFilled,
  SendRegular,
} from '@fluentui/react-icons';
import { ClauseAnalysis, RiskLevel, ApprovalLevel } from '../../models/analysis';
import { useAppStore } from '../../store/store';
import { documentService } from '../../services';
import { feedbackService, ClauseFeedback } from '../../services/feedbackService';

interface ClauseDetailProps {
  clause: ClauseAnalysis;
}

const riskConfig: Record<RiskLevel, { emoji: string; label: string; color: string }> = {
  [RiskLevel.Low]: { emoji: '🟢', label: 'LOW', color: '#107C10' },
  [RiskLevel.Medium]: { emoji: '🟡', label: 'MEDIUM', color: '#FFB900' },
  [RiskLevel.High]: { emoji: '🔴', label: 'HIGH', color: '#D13438' },
  [RiskLevel.Critical]: { emoji: '⚫', label: 'CRITICAL', color: '#6E0811' },
};

const approvalLabel: Record<ApprovalLevel, string> = {
  [ApprovalLevel.None]: 'No approval needed',
  [ApprovalLevel.LegalLead]: 'Legal Lead approval',
  [ApprovalLevel.GC]: 'General Counsel approval',
  [ApprovalLevel.Executive]: 'Executive approval',
};

export const ClauseDetail: React.FC<ClauseDetailProps> = ({ clause }) => {
  const { selectClause, analysisResult, markClauseAccepted } = useAppStore();
  const config = riskConfig[clause.riskLevel];
  const [selectedFallback, setSelectedFallback] = useState<string | undefined>();
  const [copied, setCopied] = useState(false);
  const [commentInserted, setCommentInserted] = useState(false);
  const [navigateStatus, setNavigateStatus] = useState<'idle' | 'not-found'>('idle');

  // Feedback state
  const [feedbackRating, setFeedbackRating] = useState<'accurate' | 'partially-accurate' | 'inaccurate' | null>(null);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [showEscalateForm, setShowEscalateForm] = useState(false);
  const [escalateTo, setEscalateTo] = useState('legal-lead');
  const [escalateNote, setEscalateNote] = useState('');
  const [escalated, setEscalated] = useState(false);

  // Build ordered list of flagged clauses for prev/next navigation
  const flaggedClauses = (analysisResult?.clauses || []).filter(
    (c) => c.riskLevel !== RiskLevel.Low
  );
  const currentIndex = flaggedClauses.findIndex((c) => c.id === clause.id);
  const prevClause = currentIndex > 0 ? flaggedClauses[currentIndex - 1] : null;
  const nextClause = currentIndex < flaggedClauses.length - 1 ? flaggedClauses[currentIndex + 1] : null;

  const handleBack = () => selectClause(null);

  const handleInsertComment = async () => {
    const commentText = `${config.emoji} LegalLens: ${config.label}\n\n${clause.explanation}\n\nSuggested Action: ${clause.recommendedAction.toUpperCase()}${clause.suggestedClauseId ? `\nPreferred: ${clause.suggestedClauseId}` : ''}\n\n[Analyzed ${new Date().toLocaleDateString()}]`;

    const success = await documentService.insertComment(
      clause.text.substring(0, 60),
      commentText
    );
    if (success) {
      setCommentInserted(true);
      setTimeout(() => setCommentInserted(false), 3000);
    }
  };

  const handleCopy = async () => {
    const textToCopy = clause.suggestedLanguage || '';
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNavigate = async () => {
    setNavigateStatus('idle');
    const found = await documentService.navigateToText(clause.text.substring(0, 60));
    if (!found) {
      setNavigateStatus('not-found');
      setTimeout(() => setNavigateStatus('idle'), 3000);
    }
  };

  const handleMarkAcceptable = async () => {
    await documentService.markAsReviewed(clause.text.substring(0, 60), 'approved');
    markClauseAccepted(clause.id);
  };

  return (
    <div>
      {/* Navigation bar: Back + Prev/Next */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '8px',
        }}
      >
        <Button
          appearance="subtle"
          icon={<ArrowLeftRegular />}
          onClick={handleBack}
          size="small"
        >
          Back
        </Button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Tooltip content={prevClause ? `Prev: ${prevClause.sectionNumber}` : 'No previous clause'} relationship="label">
            <Button
              appearance="subtle"
              icon={<ChevronUpRegular />}
              onClick={() => prevClause && selectClause(prevClause)}
              size="small"
              disabled={!prevClause}
            />
          </Tooltip>
          <span style={{ fontSize: '11px', color: '#616161', minWidth: '36px', textAlign: 'center' }}>
            {currentIndex >= 0 ? `${currentIndex + 1}/${flaggedClauses.length}` : ''}
          </span>
          <Tooltip content={nextClause ? `Next: ${nextClause.sectionNumber}` : 'No next clause'} relationship="label">
            <Button
              appearance="subtle"
              icon={<ChevronDownRegular />}
              onClick={() => nextClause && selectClause(nextClause)}
              size="small"
              disabled={!nextClause}
            />
          </Tooltip>
        </div>
      </div>

      {/* Header */}
      <div style={{ marginBottom: '12px' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '4px' }}>
          Section {clause.sectionNumber} — {clause.sectionTitle}
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>Risk: {config.emoji} {config.label}</span>
          <span style={{ color: '#616161', fontSize: '12px' }}>
            Confidence: {Math.round(clause.confidence * 100)}%
          </span>
        </div>
      </div>

      <hr className="divider" />

      {/* Document text */}
      <div className="section-header">DOCUMENT TEXT</div>
      <div
        className="clause-text"
        onClick={handleNavigate}
        style={{ cursor: 'pointer' }}
        title="Click to navigate to this clause"
      >
        &ldquo;{clause.text}&rdquo;
      </div>
      {navigateStatus === 'not-found' && (
        <div style={{ fontSize: '11px', color: '#D13438', margin: '4px 0 8px', fontStyle: 'italic' }}>
          Could not find this text in the document.
        </div>
      )}

      {/* Issues */}
      {clause.issues.length > 0 && (
        <>
          <div className="section-header" style={{ marginTop: '12px' }}>
            ISSUES IDENTIFIED
          </div>
          <ul
            style={{
              paddingLeft: '16px',
              fontSize: '13px',
              lineHeight: 1.6,
              margin: '4px 0 12px',
            }}
          >
            {clause.issues.map((issue, i) => (
              <li key={i} style={{ color: '#424242' }}>
                {issue}
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Preferred language */}
      {clause.suggestedLanguage && (
        <>
          <div className="section-header">OUR PREFERRED LANGUAGE</div>
          <div className="clause-text preferred">
            &ldquo;{clause.suggestedLanguage}&rdquo;
            {clause.suggestedClauseId && (
              <div
                style={{
                  textAlign: 'right',
                  fontSize: '11px',
                  color: '#616161',
                  marginTop: '4px',
                }}
              >
                [{clause.suggestedClauseId}]
              </div>
            )}
          </div>
        </>
      )}

      {/* Fallback options */}
      {clause.fallbackOptions && clause.fallbackOptions.length > 0 && (
        <>
          <div className="section-header" style={{ marginTop: '12px' }}>
            FALLBACK OPTIONS
          </div>
          <RadioGroup
            value={selectedFallback}
            onChange={(_, data) => setSelectedFallback(data.value)}
          >
            {clause.fallbackOptions.map((fb) => (
              <div key={fb.clauseId} className="fallback-option">
                <Radio value={fb.clauseId} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '13px', fontWeight: 500 }}>
                    Tier {fb.tier}: {fb.text}{' '}
                    <span style={{ color: '#616161', fontSize: '11px' }}>
                      [{fb.clauseId}]
                    </span>
                  </div>
                  <div style={{ fontSize: '11px', color: '#616161' }}>
                    {approvalLabel[fb.approvalRequired]}
                  </div>
                </div>
              </div>
            ))}
          </RadioGroup>
        </>
      )}

      <hr className="divider" />

      {/* Action buttons */}
      <div className="action-row">
        <Tooltip content="Add analysis as Word comment" relationship="label">
          <Button
            appearance="primary"
            size="small"
            icon={<CommentRegular />}
            onClick={handleInsertComment}
          >
            {commentInserted ? 'Inserted!' : 'Insert Comment'}
          </Button>
        </Tooltip>

        {clause.suggestedLanguage && (
          <Tooltip
            content="Copy preferred language to clipboard"
            relationship="label"
          >
            <Button
              appearance="secondary"
              size="small"
              icon={<CopyRegular />}
              onClick={handleCopy}
            >
              {copied ? 'Copied!' : 'Copy Preferred'}
            </Button>
          </Tooltip>
        )}

        <Tooltip content="Escalate to legal lead" relationship="label">
          <Button
            appearance="subtle"
            size="small"
            icon={<ArrowUpRegular />}
            onClick={() => setShowEscalateForm(true)}
            disabled={escalated}
          >
            {escalated ? 'Escalated' : 'Escalate'}
          </Button>
        </Tooltip>

        <Tooltip
          content="Accept this clause as-is"
          relationship="label"
        >
          <Button
            appearance="subtle"
            size="small"
            icon={<CheckmarkRegular />}
            onClick={handleMarkAcceptable}
          >
            Mark Acceptable
          </Button>
        </Tooltip>
      </div>

      {/* Escalation Form */}
      {showEscalateForm && !escalated && (
        <div className="card" style={{ marginTop: '12px', border: '1px solid #FFB900' }}>
          <div className="section-header">ESCALATE FOR REVIEW</div>
          <div style={{ marginBottom: '8px' }}>
            <label style={{ fontSize: '12px', fontWeight: 500, display: 'block', marginBottom: '4px' }}>
              Escalate To
            </label>
            <Dropdown
              value={escalateTo === 'legal-lead' ? 'Legal Lead' : escalateTo === 'gc' ? 'General Counsel' : 'Executive'}
              onOptionSelect={(_, d) => setEscalateTo(d.optionValue || 'legal-lead')}
              size="small"
              style={{ width: '100%' }}
            >
              <Option value="legal-lead">Legal Lead</Option>
              <Option value="gc">General Counsel</Option>
              <Option value="executive">Executive</Option>
            </Dropdown>
          </div>
          <div style={{ marginBottom: '8px' }}>
            <label style={{ fontSize: '12px', fontWeight: 500, display: 'block', marginBottom: '4px' }}>
              Note
            </label>
            <Textarea
              value={escalateNote}
              onChange={(_, d) => setEscalateNote(d.value)}
              placeholder="Reason for escalation..."
              rows={2}
              resize="vertical"
              style={{ width: '100%' }}
            />
          </div>
          <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
            <Button size="small" appearance="secondary" onClick={() => setShowEscalateForm(false)}>Cancel</Button>
            <Button
              size="small"
              appearance="primary"
              icon={<SendRegular />}
              onClick={async () => {
                await feedbackService.escalate(
                  clause.id,
                  analysisResult?.id || '',
                  escalateTo,
                  escalateNote
                );
                setEscalated(true);
                setShowEscalateForm(false);
              }}
            >
              Submit Escalation
            </Button>
          </div>
        </div>
      )}

      <hr className="divider" />

      {/* Feedback Section */}
      <div style={{ marginTop: '4px' }}>
        <div className="section-header">ANALYSIS FEEDBACK</div>
        {feedbackSubmitted ? (
          <MessageBar intent="success" style={{ marginTop: '4px' }}>
            <MessageBarBody>Thank you for your feedback!</MessageBarBody>
          </MessageBar>
        ) : (
          <div style={{ marginTop: '4px' }}>
            <p style={{ fontSize: '12px', color: '#605E5C', margin: '0 0 8px 0' }}>
              Was this analysis accurate?
            </p>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
              <Tooltip content="Accurate analysis" relationship="label">
                <Button
                  appearance={feedbackRating === 'accurate' ? 'primary' : 'subtle'}
                  size="small"
                  icon={feedbackRating === 'accurate' ? <ThumbLikeFilled /> : <ThumbLikeRegular />}
                  onClick={() => setFeedbackRating('accurate')}
                  style={feedbackRating === 'accurate' ? { background: '#107C10' } : {}}
                />
              </Tooltip>
              <Tooltip content="Partially accurate" relationship="label">
                <Button
                  appearance={feedbackRating === 'partially-accurate' ? 'primary' : 'subtle'}
                  size="small"
                  onClick={() => setFeedbackRating('partially-accurate')}
                  style={feedbackRating === 'partially-accurate' ? { background: '#FFB900' } : {}}
                >
                  ~
                </Button>
              </Tooltip>
              <Tooltip content="Inaccurate analysis" relationship="label">
                <Button
                  appearance={feedbackRating === 'inaccurate' ? 'primary' : 'subtle'}
                  size="small"
                  icon={feedbackRating === 'inaccurate' ? <ThumbDislikeFilled /> : <ThumbDislikeRegular />}
                  onClick={() => setFeedbackRating('inaccurate')}
                  style={feedbackRating === 'inaccurate' ? { background: '#D13438' } : {}}
                />
              </Tooltip>
            </div>
            {feedbackRating && (
              <>
                <Textarea
                  value={feedbackComment}
                  onChange={(_, d) => setFeedbackComment(d.value)}
                  placeholder="Optional: add details about this analysis..."
                  rows={2}
                  resize="vertical"
                  style={{ width: '100%', marginBottom: '8px' }}
                />
                <Button
                  appearance="primary"
                  size="small"
                  icon={<SendRegular />}
                  onClick={async () => {
                    await feedbackService.submit({
                      clauseId: clause.id,
                      analysisId: analysisResult?.id || '',
                      rating: feedbackRating,
                      comment: feedbackComment,
                    });
                    setFeedbackSubmitted(true);
                  }}
                >
                  Submit Feedback
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

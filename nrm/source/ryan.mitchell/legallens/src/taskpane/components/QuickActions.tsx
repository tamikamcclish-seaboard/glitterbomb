/**
 * Quick actions bar for bulk operations
 */

import React, { useState } from 'react';
import { Button, Menu, MenuTrigger, MenuList, MenuItem, MenuPopover } from '@fluentui/react-components';
import {
  CommentMultipleRegular,
  ArrowDownloadRegular,
  CheckmarkCircleRegular,
  HighlightRegular,
} from '@fluentui/react-icons';
import { useAppStore } from '../../store/store';
import { documentService } from '../../services';
import { exportService, ExportFormat } from '../../services/exportService';
import { RiskLevel } from '../../models/analysis';

export const QuickActions: React.FC = () => {
  const { analysisResult } = useAppStore();
  const [inserting, setInserting] = useState(false);
  const [insertCount, setInsertCount] = useState<number | null>(null);
  const [markingReviewed, setMarkingReviewed] = useState(false);
  const [highlighting, setHighlighting] = useState(false);
  const [highlightCount, setHighlightCount] = useState<number | null>(null);

  if (!analysisResult) return null;

  const flaggedClauses = analysisResult.clauses.filter(
    (c) => c.riskLevel !== RiskLevel.Low
  );

  const handleAddAllComments = async () => {
    setInserting(true);
    const comments = flaggedClauses.map((clause) => {
      const emoji =
        clause.riskLevel === RiskLevel.Critical
          ? '⚫'
          : clause.riskLevel === RiskLevel.High
            ? '🔴'
            : '🟡';
      return {
        searchText: clause.text.substring(0, 60),
        commentText: `${emoji} LegalLens: ${clause.riskLevel.toUpperCase()}\n\n${clause.explanation}\n\nSuggested Action: ${clause.recommendedAction.toUpperCase()}\n\n[Analyzed ${new Date().toLocaleDateString()}]`,
      };
    });

    const count = await documentService.insertAllComments(comments);
    setInsertCount(count);
    setInserting(false);
    setTimeout(() => setInsertCount(null), 3000);
  };

  const handleExport = (format: ExportFormat) => {
    exportService.download(analysisResult, {
      format,
      includeAccepted: false,
      includeSummary: true,
      includeMetadata: true,
    });
  };

  const handleMarkAllReviewed = async () => {
    setMarkingReviewed(true);
    for (const clause of analysisResult.clauses) {
      await documentService.markAsReviewed(clause.text.substring(0, 60), 'approved');
    }
    setMarkingReviewed(false);
  };

  const handleHighlightAll = async () => {
    setHighlighting(true);
    const count = await documentService.highlightAllClauses(analysisResult.clauses);
    setHighlightCount(count);
    setHighlighting(false);
    setTimeout(() => setHighlightCount(null), 3000);
  };

  return (
    <div style={{ marginTop: '12px' }}>
      <div className="section-header">QUICK ACTIONS</div>
      <div className="action-row">
        <Button
          appearance="secondary"
          size="small"
          icon={<CommentMultipleRegular />}
          onClick={handleAddAllComments}
          disabled={inserting || flaggedClauses.length === 0}
        >
          {insertCount !== null
            ? `${insertCount} Added`
            : inserting
              ? 'Adding...'
              : 'Add All Comments'}
        </Button>

        <Menu>
          <MenuTrigger disableButtonEnhancement>
            <Button
              appearance="secondary"
              size="small"
              icon={<ArrowDownloadRegular />}
            >
              Export Report
            </Button>
          </MenuTrigger>
          <MenuPopover>
            <MenuList>
              <MenuItem onClick={() => handleExport('text')}>Plain Text (.txt)</MenuItem>
              <MenuItem onClick={() => handleExport('html')}>HTML Report (.html)</MenuItem>
              <MenuItem onClick={() => handleExport('csv')}>CSV Spreadsheet (.csv)</MenuItem>
              <MenuItem onClick={() => handleExport('json')}>JSON Data (.json)</MenuItem>
            </MenuList>
          </MenuPopover>
        </Menu>

        <Button
          appearance="secondary"
          size="small"
          icon={<CheckmarkCircleRegular />}
          onClick={handleMarkAllReviewed}
          disabled={markingReviewed}
        >
          {markingReviewed ? 'Marking...' : 'Mark Reviewed'}
        </Button>

        <Button
          appearance="secondary"
          size="small"
          icon={<HighlightRegular />}
          onClick={handleHighlightAll}
          disabled={highlighting || flaggedClauses.length === 0}
        >
          {highlightCount !== null
            ? `${highlightCount} Highlighted`
            : highlighting
              ? 'Highlighting...'
              : 'Highlight in Doc'}
        </Button>
      </div>
    </div>
  );
};

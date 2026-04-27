/**
 * Header component with app title and navigation
 */

import React from 'react';
import {
  Button,
  Tooltip,
} from '@fluentui/react-components';
import {
  DocumentSearchRegular,
  SettingsRegular,
  LibraryRegular,
  ArrowSyncRegular,
} from '@fluentui/react-icons';
import { useAppStore } from '../../store/store';

interface HeaderProps {
  onAnalyze: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onAnalyze }) => {
  const { view, setView, isAnalyzing } = useAppStore();

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '8px 12px',
        borderBottom: '1px solid #E1DFDD',
        background: '#ffffff',
      }}
    >
      <div
        style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
        onClick={() => setView('summary')}
      >
        <span style={{ fontSize: '16px', fontWeight: 700, color: '#0078D4' }}>
          LegalLens
        </span>
        <span style={{ fontSize: '10px', color: '#A19F9D', fontWeight: 400 }}>v1.0</span>
      </div>

      <div style={{ display: 'flex', gap: '4px' }}>
        <Tooltip content="Analyze Document" relationship="label">
          <Button
            appearance="subtle"
            icon={isAnalyzing ? <ArrowSyncRegular /> : <DocumentSearchRegular />}
            onClick={onAnalyze}
            disabled={isAnalyzing}
            size="small"
          />
        </Tooltip>
        <Tooltip content="Compare Versions" relationship="label">
          <Button
            appearance={view === 'compare' ? 'primary' : 'subtle'}
            icon={<ArrowSyncRegular />}
            onClick={() => setView(view === 'compare' ? 'summary' : 'compare')}
            size="small"
          />
        </Tooltip>
        <Tooltip content="Clause Library" relationship="label">
          <Button
            appearance={view === 'library' ? 'primary' : 'subtle'}
            icon={<LibraryRegular />}
            onClick={() => setView(view === 'library' ? 'summary' : 'library')}
            size="small"
          />
        </Tooltip>
        <Tooltip content="Settings" relationship="label">
          <Button
            appearance={view === 'settings' ? 'primary' : 'subtle'}
            icon={<SettingsRegular />}
            onClick={() =>
              setView(view === 'settings' ? 'summary' : 'settings')
            }
            size="small"
          />
        </Tooltip>
      </div>
    </div>
  );
};

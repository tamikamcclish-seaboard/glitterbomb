/**
 * Loading state during document analysis
 */

import React from 'react';
import { Spinner } from '@fluentui/react-components';
import { useAppStore } from '../../store/store';

export const LoadingState: React.FC = () => {
  const { analysisProgress } = useAppStore();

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
      <Spinner size="large" label="" />
      <div style={{ marginTop: '16px' }}>
        <h3
          style={{ fontSize: '15px', fontWeight: 600, marginBottom: '8px' }}
        >
          Analyzing Document
        </h3>
        <p
          className="loading-pulse"
          style={{ color: '#616161', fontSize: '13px' }}
        >
          {analysisProgress || 'Processing...'}
        </p>
      </div>

      <div
        style={{
          marginTop: '24px',
          fontSize: '11px',
          color: '#919191',
          maxWidth: '240px',
        }}
      >
        Classifying contract type → selecting review playbook → AI analysis
      </div>
    </div>
  );
};

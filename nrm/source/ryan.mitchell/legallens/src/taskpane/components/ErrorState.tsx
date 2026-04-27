/**
 * Error state display
 */

import React from 'react';
import { Button } from '@fluentui/react-components';

interface ErrorStateProps {
  error: string;
  onRetry: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({ error, onRetry }) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      textAlign: 'center',
    }}
  >
    <div style={{ fontSize: '36px', marginBottom: '12px' }}>⚠️</div>
    <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '8px' }}>
      Analysis Error
    </h3>
    <p
      style={{
        color: '#616161',
        fontSize: '13px',
        marginBottom: '16px',
        maxWidth: '280px',
      }}
    >
      Unable to complete document analysis.
    </p>
    <p
      style={{
        color: '#D13438',
        fontSize: '12px',
        marginBottom: '20px',
        fontFamily: 'monospace',
        background: '#FDE7E9',
        padding: '8px 12px',
        borderRadius: '4px',
      }}
    >
      {error}
    </p>
    <div style={{ display: 'flex', gap: '8px' }}>
      <Button appearance="primary" onClick={onRetry}>
        Retry
      </Button>
    </div>
  </div>
);

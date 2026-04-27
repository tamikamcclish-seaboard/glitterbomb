/**
 * Task pane entry point
 * Uses static imports (reliable in Office webview) with error handling.
 */

import React from 'react';
import { createRoot } from 'react-dom/client';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { App } from './App';
import { useAppStore } from '../store/store';
import './styles.css';

// Show a visible error in the loading indicator
function showError(msg: string) {
  const el = document.getElementById('loading-indicator');
  if (el) {
    el.innerHTML = `<div style="color:#D13438;padding:20px;text-align:center;font-size:13px;word-break:break-word">
      <b>Render Error:</b><br>${msg}</div>`;
  }
  console.error('LegalLens render error:', msg);
}

try {
  // Parse URL query params to determine initial view (used by dialog popups)
  const params = new URLSearchParams(window.location.search);
  const viewParam = params.get('view');

  const container = document.getElementById('root');
  if (!container) {
    showError('No #root element found');
  } else {
    // Set initial view from URL params if present
    if (viewParam && ['summary', 'library', 'compare', 'settings'].includes(viewParam)) {
      useAppStore.getState().setView(viewParam as any);
    }

    const root = createRoot(container);
    root.render(
      <FluentProvider theme={webLightTheme}>
        <App />
      </FluentProvider>
    );
  }
} catch (err: any) {
  showError(String(err?.message || err));
}

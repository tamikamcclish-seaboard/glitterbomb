/**
 * Export service — generates structured reports from analysis results.
 * Supports plain text, CSV, and structured JSON exports.
 */

import { AnalysisResult, RiskLevel, ClauseAnalysis } from '../models/analysis';

export type ExportFormat = 'text' | 'csv' | 'json' | 'html';

export interface ExportOptions {
  format: ExportFormat;
  includeAccepted: boolean;
  includeSummary: boolean;
  includeMetadata: boolean;
}

const DEFAULT_OPTIONS: ExportOptions = {
  format: 'text',
  includeAccepted: false,
  includeSummary: true,
  includeMetadata: true,
};

class ExportService {
  /**
   * Generate and download a report file.
   */
  download(result: AnalysisResult, options: Partial<ExportOptions> = {}): void {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    let content: string;
    let mimeType: string;
    let extension: string;

    switch (opts.format) {
      case 'csv':
        content = this.generateCSV(result, opts);
        mimeType = 'text/csv';
        extension = 'csv';
        break;
      case 'json':
        content = this.generateJSON(result, opts);
        mimeType = 'application/json';
        extension = 'json';
        break;
      case 'html':
        content = this.generateHTML(result, opts);
        mimeType = 'text/html';
        extension = 'html';
        break;
      default:
        content = this.generateText(result, opts);
        mimeType = 'text/plain';
        extension = 'txt';
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `legallens-report-${new Date().toISOString().slice(0, 10)}.${extension}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  generateText(result: AnalysisResult, opts: ExportOptions): string {
    const lines: string[] = [
      '═══════════════════════════════════════════════════',
      '  LEGALLENS ANALYSIS REPORT',
      `  Generated: ${new Date().toLocaleString()}`,
      '═══════════════════════════════════════════════════',
      '',
    ];

    if (opts.includeSummary) {
      lines.push(
        `Overall Risk: ${result.summary.overall.toUpperCase()} (${result.summary.score}/100)`,
        `Clauses Analyzed: ${result.summary.clausesAnalyzed}`,
        `Clauses Flagged: ${result.summary.clausesFlagged}`,
        '',
        '───────────────────────────────────────────────────',
        '  RISK DIMENSIONS',
        '───────────────────────────────────────────────────',
        ''
      );
      for (const dim of result.summary.dimensions) {
        lines.push(`${dim.name}: ${dim.score}/100`);
        lines.push(`  Factors: ${dim.factors.join(', ')}`);
        lines.push('');
      }
    }

    lines.push(
      '───────────────────────────────────────────────────',
      '  FLAGGED CLAUSES',
      '───────────────────────────────────────────────────',
      ''
    );

    const clauses = opts.includeAccepted
      ? result.clauses
      : result.clauses.filter((c) => c.riskLevel !== RiskLevel.Low);

    for (const clause of clauses) {
      lines.push(
        `[${clause.riskLevel.toUpperCase()}] Section ${clause.sectionNumber} — ${clause.sectionTitle}`
      );
      lines.push(`Text: "${clause.text}"`);
      lines.push(`Analysis: ${clause.explanation}`);
      if (clause.issues.length > 0) {
        lines.push('Issues:');
        clause.issues.forEach((issue) => lines.push(`  • ${issue}`));
      }
      lines.push(`Recommended Action: ${clause.recommendedAction.toUpperCase()}`);
      if (clause.suggestedClauseId) {
        lines.push(`Suggested Alternative: ${clause.suggestedClauseId}`);
      }
      if (clause.suggestedLanguage) {
        lines.push(`Preferred Language: "${clause.suggestedLanguage}"`);
      }
      lines.push('');
    }

    if (opts.includeMetadata) {
      lines.push(
        '───────────────────────────────────────────────────',
        '  PARTIES',
        '───────────────────────────────────────────────────'
      );
      for (const party of result.metadata.parties) {
        lines.push(`${party.role}: ${party.name}`);
      }
      lines.push('');

      if (result.metadata.amounts.length > 0) {
        lines.push('  KEY AMOUNTS');
        for (const amt of result.metadata.amounts) {
          lines.push(`${amt.label}: ${amt.currency} ${amt.value.toLocaleString()} (${amt.context})`);
        }
        lines.push('');
      }
    }

    return lines.join('\n');
  }

  generateCSV(result: AnalysisResult, opts: ExportOptions): string {
    const headers = [
      'Section',
      'Title',
      'Category',
      'Risk Level',
      'Confidence',
      'Action',
      'Issues',
      'Text',
      'Suggested Clause',
    ];

    const rows: string[][] = [];
    const clauses = opts.includeAccepted
      ? result.clauses
      : result.clauses.filter((c) => c.riskLevel !== RiskLevel.Low);

    for (const clause of clauses) {
      rows.push([
        clause.sectionNumber,
        clause.sectionTitle,
        clause.category,
        clause.riskLevel.toUpperCase(),
        `${Math.round(clause.confidence * 100)}%`,
        clause.recommendedAction.toUpperCase(),
        clause.issues.join('; '),
        clause.text,
        clause.suggestedClauseId || '',
      ]);
    }

    const csvEscape = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const csvRows = [headers.map(csvEscape).join(',')];
    for (const row of rows) {
      csvRows.push(row.map(csvEscape).join(','));
    }
    return csvRows.join('\n');
  }

  generateJSON(result: AnalysisResult, opts: ExportOptions): string {
    const output: Record<string, unknown> = {
      generatedAt: new Date().toISOString(),
      reportVersion: '1.0',
    };

    if (opts.includeSummary) {
      output.summary = result.summary;
    }

    output.clauses = opts.includeAccepted
      ? result.clauses
      : result.clauses.filter((c) => c.riskLevel !== RiskLevel.Low);

    if (opts.includeMetadata) {
      output.metadata = result.metadata;
    }

    return JSON.stringify(output, null, 2);
  }

  generateHTML(result: AnalysisResult, opts: ExportOptions): string {
    const riskColors: Record<string, string> = {
      low: '#107C10',
      medium: '#FFB900',
      high: '#D13438',
      critical: '#6E0811',
    };

    const clauses = opts.includeAccepted
      ? result.clauses
      : result.clauses.filter((c) => c.riskLevel !== RiskLevel.Low);

    let html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>LegalLens Analysis Report</title>
<style>
  body { font-family: Segoe UI, Arial, sans-serif; max-width: 800px; margin: 20px auto; color: #323130; }
  h1 { color: #0078D4; }
  .summary { background: #F3F2F1; padding: 16px; border-radius: 8px; margin-bottom: 24px; }
  .clause { border-left: 4px solid #ccc; padding: 12px 16px; margin-bottom: 16px; background: #fafafa; border-radius: 0 8px 8px 0; }
  .risk-badge { display: inline-block; padding: 2px 8px; border-radius: 4px; color: white; font-size: 11px; font-weight: 600; }
  .issues li { margin-bottom: 4px; }
  .preferred { background: #E7F4E4; padding: 8px 12px; border-radius: 4px; font-style: italic; margin-top: 8px; }
  table { border-collapse: collapse; width: 100%; margin-bottom: 16px; }
  th, td { text-align: left; padding: 6px 10px; border-bottom: 1px solid #E1DFDD; font-size: 13px; }
  th { background: #F3F2F1; font-weight: 600; }
</style>
</head>
<body>
<h1>LegalLens Analysis Report</h1>
<p>Generated: ${new Date().toLocaleString()}</p>`;

    if (opts.includeSummary) {
      html += `
<div class="summary">
  <h2 style="margin-top:0">Risk Summary</h2>
  <p><strong>Overall Risk:</strong> <span class="risk-badge" style="background:${riskColors[result.summary.overall]}">${result.summary.overall.toUpperCase()}</span> &mdash; Score: ${result.summary.score}/100</p>
  <p>Clauses Analyzed: ${result.summary.clausesAnalyzed} | Flagged: ${result.summary.clausesFlagged}</p>
  <table>
    <tr><th>Dimension</th><th>Score</th><th>Factors</th></tr>
    ${result.summary.dimensions.map((d) => `<tr><td>${d.name}</td><td>${d.score}/100</td><td>${d.factors.join(', ')}</td></tr>`).join('\n    ')}
  </table>
</div>`;
    }

    html += `<h2>Flagged Clauses (${clauses.length})</h2>`;

    for (const clause of clauses) {
      html += `
<div class="clause" style="border-left-color: ${riskColors[clause.riskLevel]}">
  <div style="display:flex;justify-content:space-between;align-items:center">
    <strong>Section ${clause.sectionNumber} — ${clause.sectionTitle}</strong>
    <span class="risk-badge" style="background:${riskColors[clause.riskLevel]}">${clause.riskLevel.toUpperCase()}</span>
  </div>
  <p style="font-size:13px;color:#605E5C">${clause.explanation}</p>
  <blockquote style="border-left:2px solid #ccc;margin:8px 0;padding-left:12px;color:#424242;font-size:13px">"${clause.text}"</blockquote>`;
      if (clause.issues.length > 0) {
        html += `<ul class="issues">${clause.issues.map((i) => `<li>${i}</li>`).join('')}</ul>`;
      }
      if (clause.suggestedLanguage) {
        html += `<div class="preferred"><strong>Preferred:</strong> "${clause.suggestedLanguage}"</div>`;
      }
      html += `</div>`;
    }

    if (opts.includeMetadata) {
      html += `<h2>Document Metadata</h2>
<table>
  <tr><th>Party</th><th>Role</th></tr>
  ${result.metadata.parties.map((p) => `<tr><td>${p.name}</td><td>${p.role}</td></tr>`).join('\n  ')}
</table>`;
    }

    html += `</body></html>`;
    return html;
  }
}

export const exportService = new ExportService();

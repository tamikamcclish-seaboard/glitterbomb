# UX Design

## Design Principles

1. **Office-Native** — Use Fluent UI, match Word's visual language
2. **Non-Intrusive** — Augment workflow, don't interrupt it
3. **Progressive Disclosure** — Show summary first, details on demand
4. **Actionable Results** — Every flag includes clear next steps
5. **In-Document Feedback** — Annotations where lawyers already work

## UI Components

### Ribbon Commands

```
┌─────────────────────────────────────────────────────────────────────┐
│  Home  │  Insert  │  Design  │  Layout  │  LegalLens  │  Review  │  │
├─────────────────────────────────────────────────────────────────────┤
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐    │
│  │  Analyze   │  │  Compare   │  │  Library   │  │  Settings  │    │
│  │  Document  │  │  Versions  │  │            │  │            │    │
│  │     📊     │  │     📑     │  │     📚     │  │     ⚙️     │    │
│  └────────────┘  └────────────┘  └────────────┘  └────────────┘    │
└─────────────────────────────────────────────────────────────────────┘
```

**Button Functions:**

| Button | Action | Keyboard Shortcut |
|--------|--------|-------------------|
| Analyze Document | Open task pane, start analysis | Ctrl+Shift+A |
| Compare Versions | Open version comparison dialog | Ctrl+Shift+C |
| Library | Browse clause library | Ctrl+Shift+L |
| Settings | Open settings panel | — |

### Task Pane Layout

```
┌─────────────────────────────────────────┐
│  LegalLens                    ☰  ✕     │
├─────────────────────────────────────────┤
│  ┌─────────────────────────────────────┐│
│  │  RISK SUMMARY                       ││
│  │  ┌─────────────────────────────────┐││
│  │  │  🟡 MEDIUM RISK                 │││
│  │  │  Score: 47/100                  │││
│  │  │  12 clauses analyzed            │││
│  │  │  3 require attention            │││
│  │  └─────────────────────────────────┘││
│  └─────────────────────────────────────┘│
│                                         │
│  ┌─────────────────────────────────────┐│
│  │  FLAGGED CLAUSES                    ││
│  │  ─────────────────────────────────  ││
│  │  🔴 Section 8.1 - Liability        ││
│  │     Cap below minimum ($50K)        ││
│  │     [View] [Suggest Fix]            ││
│  │  ─────────────────────────────────  ││
│  │  🟡 Section 5.2 - Indemnification  ││
│  │     Missing mutual protection       ││
│  │     [View] [Suggest Fix]            ││
│  │  ─────────────────────────────────  ││
│  │  🟡 Section 12 - Termination       ││
│  │     Short notice period (15 days)   ││
│  │     [View] [Suggest Fix]            ││
│  └─────────────────────────────────────┘│
│                                         │
│  ┌─────────────────────────────────────┐│
│  │  QUICK ACTIONS                      ││
│  │  [Add All Comments] [Export Report] ││
│  │  [Mark as Reviewed]                 ││
│  └─────────────────────────────────────┘│
│                                         │
│  ─────────────────────────────────────  │
│  Last analyzed: 2 min ago   [Refresh]   │
└─────────────────────────────────────────┘
```

### Clause Detail Panel

When user clicks a flagged clause:

```
┌─────────────────────────────────────────┐
│  ← Back                                 │
├─────────────────────────────────────────┤
│  Section 8.1 - Limitation of Liability  │
│  Risk: 🔴 HIGH                          │
│  Confidence: 85%                        │
├─────────────────────────────────────────┤
│  DOCUMENT TEXT                          │
│  ┌─────────────────────────────────────┐│
│  │ "Provider's total liability under   ││
│  │  this Agreement shall not exceed    ││
│  │  fifty thousand dollars ($50,000)." ││
│  └─────────────────────────────────────┘│
│                                         │
│  ISSUES IDENTIFIED                      │
│  • Cap at $50K is below minimum ($500K) │
│  • No carve-out for gross negligence    │
│  • Missing mutual limitation            │
│                                         │
│  OUR PREFERRED LANGUAGE                 │
│  ┌─────────────────────────────────────┐│
│  │ "Each party's total liability...    ││
│  │  shall not exceed the greater of    ││
│  │  $500,000 or 12 months of fees..."  ││
│  │                        [LIA-001-v2] ││
│  └─────────────────────────────────────┘│
│                                         │
│  FALLBACK OPTIONS                       │
│  ○ Tier 1: 24-month cap [LIA-002-v1]   │
│  ○ Tier 2: Uncap data breach [LIA-003] │
│  ○ Tier 3: Uncap gross neg. [LIA-004]  │
│                                         │
│  ┌─────────────────────────────────────┐│
│  │ [Insert Comment] [Copy Preferred]   ││
│  │ [Escalate] [Mark Acceptable]        ││
│  └─────────────────────────────────────┘│
└─────────────────────────────────────────┘
```

### Risk Summary Card

```
┌─────────────────────────────────────────────────────────────────┐
│  CONTRACT RISK SUMMARY                                          │
│  Vendor Services Agreement - Acme Corp                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Overall Risk Score                                             │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │                                                           │ │
│  │    🟢 LOW     🟡 MEDIUM     🔴 HIGH     ⚫ CRITICAL       │ │
│  │    ────────────────█─────────────────────────────         │ │
│  │                    47                                     │ │
│  │                                                           │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│  Risk Breakdown                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │ Financial      ████████████████░░░░░░░░ 65  High         │ │
│  │ Regulatory     ████████░░░░░░░░░░░░░░░░ 32  Low          │ │
│  │ Operational    ██████████████░░░░░░░░░░ 55  Medium       │ │
│  │ Deviation      ██████████░░░░░░░░░░░░░░ 42  Medium       │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│  Clause Summary                                                 │
│  ┌────────────┬────────────┬────────────┬────────────┐        │
│  │ Total: 24  │ 🟢 18      │ 🟡 4       │ 🔴 2       │        │
│  └────────────┴────────────┴────────────┴────────────┘        │
│                                                                 │
│  [View All Clauses]  [Export PDF]  [Share Summary]             │
└─────────────────────────────────────────────────────────────────┘
```

## In-Document Annotations

### Word Comments

LegalLens uses Word's native comment system for annotations:

```typescript
async function insertAnalysisComment(
  range: Word.Range,
  analysis: ClauseAnalysis
): Promise<void> {
  await Word.run(async (context) => {
    // Format comment text
    const commentText = formatComment(analysis);
    
    // Insert comment on the flagged range
    const comment = range.insertComment(commentText);
    
    await context.sync();
  });
}

function formatComment(analysis: ClauseAnalysis): string {
  const emoji = getRiskEmoji(analysis.riskLevel);
  return `${emoji} LegalLens: ${analysis.riskLevel.toUpperCase()}

${analysis.explanation}

Suggested Action: ${analysis.recommendedAction}
${analysis.suggestedClauseId ? `\nPreferred: ${analysis.suggestedClauseId}` : ''}

[Analyzed ${new Date().toLocaleDateString()}]`;
}
```

**Comment Example:**

```
┌─────────────────────────────────────────────────────────┐
│  🔴 LegalLens: HIGH                                     │
│                                                         │
│  Liability cap of $50,000 is significantly below our   │
│  minimum acceptable threshold of $500,000. This        │
│  creates material financial exposure.                   │
│                                                         │
│  Suggested Action: ESCALATE                            │
│  Preferred: LIA-001-v2                                  │
│                                                         │
│  [Analyzed 3/3/2026]                                   │
│                                               ── Legal │
└─────────────────────────────────────────────────────────┘
```

### Content Controls

For tracking reviewed sections:

```typescript
async function markAsReviewed(
  range: Word.Range,
  status: ReviewStatus
): Promise<void> {
  await Word.run(async (context) => {
    // Wrap range in content control
    const control = range.insertContentControl();
    control.tag = `legallens-reviewed-${Date.now()}`;
    control.title = `Reviewed: ${status}`;
    
    // Visual styling based on status
    control.appearance = Word.ContentControlAppearance.boundingBox;
    control.color = getStatusColor(status);
    
    // Prevent accidental editing of approved language
    if (status === 'approved') {
      control.cannotEdit = true;
    }
    
    await context.sync();
  });
}

function getStatusColor(status: ReviewStatus): string {
  switch (status) {
    case 'approved': return '#107C10';  // Green
    case 'pending': return '#FFB900';   // Yellow
    case 'rejected': return '#D13438';  // Red
    default: return '#0078D4';          // Blue
  }
}
```

## Version Comparison View

### Side-by-Side Comparison

```
┌─────────────────────────────────────────────────────────────────────┐
│  VERSION COMPARISON                                          ✕     │
├─────────────────────────────────────────────────────────────────────┤
│  Version A (Original)      │      Version B (Revised)              │
│  Uploaded: Feb 15, 2026    │      Uploaded: Mar 1, 2026            │
├─────────────────────────────┼───────────────────────────────────────┤
│                             │                                       │
│  Section 5.2               │  Section 5.2                          │
│  ──────────────────────     │  ──────────────────────               │
│  ...indemnify and hold     │  ...indemnify and hold                │
│  harmless from all         │  harmless from all                    │
│  claims...                 │  [third-party] claims...              │
│                             │  ▲ ADDED: "third-party"               │
│                             │                                       │
│  Section 8.1               │  Section 8.1                          │
│  ──────────────────────     │  ──────────────────────               │
│  ...not exceed [$500,000]  │  ...not exceed [$50,000]              │
│                             │  ▲ CHANGED: $500K → $50K              │
│                             │  🔴 HIGH RISK: Cap reduced 90%        │
│                             │                                       │
├─────────────────────────────┴───────────────────────────────────────┤
│  CHANGE SUMMARY                                                     │
│  • 12 total changes detected                                        │
│  • 3 substantive changes (affect legal meaning)                     │
│  • 9 formatting/minor changes                                       │
│                                                                     │
│  [Export Redline]  [Generate Report]  [Close]                      │
└─────────────────────────────────────────────────────────────────────┘
```

## Settings Panel

```
┌─────────────────────────────────────────┐
│  Settings                        ✕     │
├─────────────────────────────────────────┤
│                                         │
│  ANALYSIS PREFERENCES                   │
│  ─────────────────────────────────────  │
│                                         │
│  Risk Tolerance Profile                 │
│  ┌─────────────────────────────────────┐│
│  │  ○ Conservative (flag more)        ││
│  │  ● Standard                        ││
│  │  ○ Permissive (flag less)          ││
│  └─────────────────────────────────────┘│
│                                         │
│  Contract Type Default                  │
│  [▼ Master Services Agreement    ]      │
│                                         │
│  Deal Side Default                      │
│  [▼ Customer-facing              ]      │
│                                         │
│  NOTIFICATION PREFERENCES               │
│  ─────────────────────────────────────  │
│                                         │
│  ☑ Auto-analyze on document open        │
│  ☑ Show desktop notifications           │
│  ☐ Email summary after analysis         │
│                                         │
│  CLAUSE LIBRARY                         │
│  ─────────────────────────────────────  │
│                                         │
│  [Manage Playbooks]                     │
│  [Import Clauses]                       │
│  [Export Library]                       │
│                                         │
│  ACCOUNT                                │
│  ─────────────────────────────────────  │
│                                         │
│  Signed in as: nathan@seaboard.com      │
│  Role: Legal Admin                      │
│  [Sign Out]                             │
│                                         │
│  ─────────────────────────────────────  │
│  [Save Settings]  [Reset to Defaults]   │
└─────────────────────────────────────────┘
```

## Interaction Flows

### Primary Flow: Analyze Document

```
┌──────────────────────────────────────────────────────────────────┐
│                                                                  │
│  1. User opens contract in Word                                  │
│     │                                                            │
│     ▼                                                            │
│  2. Clicks "Analyze Document" (or auto-analyze on open)          │
│     │                                                            │
│     ▼                                                            │
│  3. Task pane opens, shows loading state                         │
│     "Analyzing 24 clauses..."                                    │
│     │                                                            │
│     ▼                                                            │
│  4. Risk summary appears                                         │
│     Overall score, breakdown, flagged clause count               │
│     │                                                            │
│     ▼                                                            │
│  5. User reviews flagged clauses                                 │
│     │                                                            │
│     ├──► Click "View" → Navigate to clause in document           │
│     │                                                            │
│     ├──► Click "Suggest Fix" → Show preferred language           │
│     │                                                            │
│     ├──► Click "Insert Comment" → Add annotation to document     │
│     │                                                            │
│     └──► Click "Escalate" → Create escalation request            │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

### Secondary Flow: Review Suggestion

```
┌──────────────────────────────────────────────────────────────────┐
│                                                                  │
│  1. User views flagged clause                                    │
│     │                                                            │
│     ▼                                                            │
│  2. Reviews preferred language suggestion                        │
│     │                                                            │
│     ├──► "Copy to Clipboard" → Paste into document/email         │
│     │                                                            │
│     ├──► "Insert Comment" → Add suggestion as comment            │
│     │                                                            │
│     ├──► "View Fallbacks" → See alternative positions            │
│     │    │                                                       │
│     │    └──► Select fallback → Copy or insert                   │
│     │                                                            │
│     └──► "Mark Acceptable" → Accept as-is with documentation     │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

## Responsive Design

Task pane adapts to available width:

| Width | Layout |
|-------|--------|
| < 300px | Single column, collapsed cards |
| 300-400px | Standard layout (default) |
| > 400px | Expanded cards with more detail |

## Accessibility

- **Keyboard Navigation:** All actions accessible via keyboard
- **Screen Reader Support:** ARIA labels on all interactive elements
- **Color Contrast:** WCAG AA compliant (4.5:1 minimum)
- **Focus Indicators:** Visible focus states for all controls
- **Reduced Motion:** Respect `prefers-reduced-motion` setting

## Error States

### Analysis Failed

```
┌─────────────────────────────────────────┐
│  ⚠️ Analysis Error                      │
│                                         │
│  Unable to complete document analysis.  │
│                                         │
│  Error: Connection timeout              │
│                                         │
│  [Retry]  [Contact Support]             │
└─────────────────────────────────────────┘
```

### No Clauses Found

```
┌─────────────────────────────────────────┐
│  ℹ️ No Flagged Clauses                  │
│                                         │
│  This document appears to conform to    │
│  your organization's standards.         │
│                                         │
│  24 clauses analyzed                    │
│  0 issues detected                      │
│                                         │
│  [View All Clauses]  [Export Report]    │
└─────────────────────────────────────────┘
```

## Fluent UI Components Used

| Component | Usage |
|-----------|-------|
| `Button` | Actions throughout |
| `Card` | Risk summary, clause details |
| `Badge` | Risk level indicators |
| `ProgressBar` | Analysis loading state |
| `List` | Flagged clauses |
| `Dialog` | Confirmations, settings |
| `Tooltip` | Contextual help |
| `Accordion` | Collapsible sections |
| `Dropdown` | Settings selections |
| `Checkbox` | Preference toggles |

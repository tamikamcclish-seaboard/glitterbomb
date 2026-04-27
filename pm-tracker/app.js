const STORAGE_KEY = 'pm-tracker-data';

const defaultChecklistItems = [
  { key: 'ppmCreated', label: 'PPM Created', completed: false, completionDate: '', notes: '' },
  { key: 'charterApproved', label: 'Charter Approved', completed: false, completionDate: '', notes: '' },
  { key: 'governanceArtifacts', label: 'Governance artifacts created', completed: false, completionDate: '', notes: '' },
  { key: 'weeklyStatusMeeting', label: 'Weekly Status Meeting/Chat Created', completed: false, completionDate: '', notes: '' },
  { key: 'itTeamIdentified', label: 'IT Team Identified', completed: false, completionDate: '', notes: '' },
  { key: 'stakeholdersDefined', label: 'Stakeholders Defined', completed: false, completionDate: '', notes: '' },
  { key: 'projectPlanDefined', label: 'Project Plan/Schedule Defined', completed: false, completionDate: '', notes: '' },
  { key: 'lessonsLearned', label: 'Lessons Learned Documented', completed: false, completionDate: '', notes: '' },
  { key: 'projectCompletedEmail', label: 'Project Completed Email Sent', completed: false, completionDate: '', notes: '' },
];

const sampleProjects = [
  {
    id: '1453',
    name: '1453 - SBF Absorb LMS APIs',
    status: 'On Track',
    lifecycle: 'Active',
    phase: 'Initiation',
    approvedHours: 0,
    actualHours: 0,
    targetDate: '4/1/26',
    notes: '',
    milestones: [
      { title: 'Requirements Gathering', start: '2026-01-01', finish: '2026-01-15', due: '2026-01-15', completed: true },
      { title: 'API Design', start: '2026-01-16', finish: '2026-02-01', due: '2026-02-01', completed: false },
      { title: 'Implementation', start: '2026-02-02', finish: '2026-03-01', due: '2026-03-01', completed: false }
    ],
    timeEntries: [
      { date: '2026-01-10', hours: 8, note: 'Completed requirements analysis' },
      { date: '2026-01-11', hours: 6, note: 'Reviewed API specifications' }
    ],
    checklist: defaultChecklistItems.map((item) => ({ ...item })),
    statusSummary: '',
    weeklyPortfolioUpdated: false,
    weeklyStatusEmailSent: false,
    closureConfirmed: false,
    closeDate: '',
    closedBy: '',
    closureStatement: '',
  },
  {
    id: '1329',
    name: '1329 - Plant DownTime in P2P',
    status: 'On Track',
    lifecycle: 'Active',
    phase: 'Warranty',
    approvedHours: 424,
    actualHours: 243,
    targetDate: '',
    notes: '',
    milestones: [],
    timeEntries: [],
    checklist: defaultChecklistItems.map((item) => ({ ...item })),
    statusSummary: '',
    weeklyPortfolioUpdated: false,
    weeklyStatusEmailSent: false,
    closureConfirmed: false,
    closeDate: '',
    closedBy: '',
    closureStatement: '',
  },
  {
    id: '1452',
    name: '1452 - Dailys Integration of FSQA SharePoint',
    status: 'On Track',
    lifecycle: 'Active',
    phase: 'Requirements',
    approvedHours: 143,
    actualHours: 51,
    targetDate: '',
    notes: '',
    milestones: [],
    timeEntries: [],
    checklist: defaultChecklistItems.map((item) => ({ ...item })),
    statusSummary: '',
    weeklyPortfolioUpdated: false,
    weeklyStatusEmailSent: false,
    closureConfirmed: false,
    closeDate: '',
    closedBy: '',
    closureStatement: '',
  },
  {
    id: '1359',
    name: '1359 - JDE Maintenance Set Up Enhancements',
    status: 'Not Started',
    lifecycle: 'Active',
    phase: 'Not Started',
    approvedHours: 281.5,
    actualHours: 0,
    targetDate: '',
    notes: '',
    milestones: [],
    timeEntries: [],
    checklist: defaultChecklistItems.map((item) => ({ ...item })),
    statusSummary: '',
    weeklyPortfolioUpdated: false,
    weeklyStatusEmailSent: false,
    closureConfirmed: false,
    closeDate: '',
    closedBy: '',
    closureStatement: '',
  },
  {
    id: '1454',
    name: '1454 - Downtime App Data Warehouse',
    status: 'On Track',
    lifecycle: 'Active',
    phase: 'Design',
    approvedHours: 412,
    actualHours: 72.5,
    targetDate: '',
    notes: '',
    milestones: [],
    timeEntries: [],
    checklist: defaultChecklistItems.map((item) => ({ ...item })),
    statusSummary: '',
    weeklyPortfolioUpdated: false,
    weeklyStatusEmailSent: false,
    closureConfirmed: false,
    closeDate: '',
    closedBy: '',
    closureStatement: '',
  },
  {
    id: '1456',
    name: 'SDN 1456 - Orderful B2B EDI Managed Service Implementation',
    status: 'On Track',
    lifecycle: 'Active',
    phase: 'Initiation',
    approvedHours: 1625,
    actualHours: 237.25,
    targetDate: '',
    notes: '',
    milestones: [],
    timeEntries: [],
    checklist: defaultChecklistItems.map((item) => ({ ...item })),
    statusSummary: '',
    weeklyPortfolioUpdated: false,
    weeklyStatusEmailSent: false,
    closureConfirmed: false,
    closeDate: '',
    closedBy: '',
    closureStatement: '',
  },
  {
    id: '1402',
    name: 'SDD 1402 - Documenting Fresh Test Order Entry Process for EDI',
    status: 'On Track',
    lifecycle: 'Active',
    phase: 'Initiation',
    approvedHours: 780,
    actualHours: 30,
    targetDate: '',
    notes: '',
    milestones: [],
    timeEntries: [],
    checklist: defaultChecklistItems.map((item) => ({ ...item })),
    statusSummary: '',
    weeklyPortfolioUpdated: false,
    weeklyStatusEmailSent: false,
    closureConfirmed: false,
    closeDate: '',
    closedBy: '',
    closureStatement: '',
  },
  {
    id: '1462',
    name: "Daily's AP OCR Automation-Medius (Assessment and Implementation)",
    status: 'Not Started',
    lifecycle: 'Active',
    phase: 'Not Started',
    approvedHours: 331,
    actualHours: 331,
    targetDate: '',
    notes: '',
    milestones: [],
    timeEntries: [],
    checklist: defaultChecklistItems.map((item) => ({ ...item })),
    statusSummary: '',
    weeklyPortfolioUpdated: false,
    weeklyStatusEmailSent: false,
    closureConfirmed: false,
    closeDate: '',
    closedBy: '',
    closureStatement: '',
  },
  {
    id: '1463',
    name: 'SBE AP OCR Automation-Medius (Assessment and Implementation)',
    status: 'Not Started',
    lifecycle: 'Active',
    phase: 'Not Started',
    approvedHours: 148,
    actualHours: 0,
    targetDate: '',
    notes: '',
    milestones: [],
    timeEntries: [],
    checklist: defaultChecklistItems.map((item) => ({ ...item })),
    statusSummary: '',
    weeklyPortfolioUpdated: false,
    weeklyStatusEmailSent: false,
    closureConfirmed: false,
    closeDate: '',
    closedBy: '',
    closureStatement: '',
  },
];

const state = {
  projects: [],
  selectedProjectId: null,
  currentStatusDraft: null,
};

const elements = {
  navDashboard: document.getElementById('nav-dashboard'),
  navProjects: document.getElementById('nav-projects'),
  dashboardView: document.getElementById('dashboard-view'),
  projectsView: document.getElementById('projects-view'),
  detailView: document.getElementById('detail-view'),
  projectTableBody: document.getElementById('project-table-body'),
  budgetHealthList: document.getElementById('budget-health-list'),
  milestonesList: document.getElementById('milestones-list'),
  cardActiveCount: document.getElementById('card-active-count'),
  cardClosedCount: document.getElementById('card-closed-count'),
  cardWarningCount: document.getElementById('card-warning-count'),
  cardExceededCount: document.getElementById('card-exceeded-count'),
  searchProjects: document.getElementById('search-projects'),
  addProjectButton: document.getElementById('add-project-button'),
  detailProjectName: document.getElementById('detail-project-name'),
  detailStatus: document.getElementById('detail-status'),
  detailLifecycle: document.getElementById('detail-lifecycle'),
  detailPhase: document.getElementById('detail-phase'),
  detailApprovedHours: document.getElementById('detail-approved-hours'),
  detailActualHours: document.getElementById('detail-actual-hours'),
  detailBudgetConsumption: document.getElementById('detail-budget-consumption'),
  detailBack: document.getElementById('detail-back'),
  budgetWarning: document.getElementById('budget-warning'),
  timeEntriesBody: document.getElementById('time-entries-body'),
  timeEntryForm: document.getElementById('time-entry-form'),
  entryDate: document.getElementById('entry-date'),
  entryHours: document.getElementById('entry-hours'),
  entryNote: document.getElementById('entry-note'),
  checklistBody: document.getElementById('checklist-body'),
  editProjectButton: document.getElementById('edit-project-button'),
  saveProjectButton: document.getElementById('save-project-button'),
  cancelProjectButton: document.getElementById('cancel-project-button'),
  projectEditForm: document.getElementById('project-edit-form'),
  editProjectName: document.getElementById('edit-project-name'),
  editProjectStatus: document.getElementById('edit-project-status'),
  editProjectPhase: document.getElementById('edit-project-phase'),
  editProjectApprovedHours: document.getElementById('edit-project-approved-hours'),
  editProjectActualHours: document.getElementById('edit-project-actual-hours'),
  editProjectLifecycle: document.getElementById('edit-project-lifecycle'),
  editProjectTargetDate: document.getElementById('edit-project-target-date'),
  editProjectNotes: document.getElementById('edit-project-notes'),
  thursdayReadyIndicator: document.getElementById('thursday-ready-indicator'),
  compliancePortfolioCount: document.getElementById('compliance-portfolio-count'),
  complianceEmailCount: document.getElementById('compliance-email-count'),
  detailProjectSummary: document.getElementById('detail-project-summary'),
  detailSummaryPanel: document.querySelector('.project-summary-panel'),
  generateStatusButton: document.getElementById('generate-status-button'),
  focusView: document.getElementById('focus-view'),
  focusBack: document.getElementById('focus-back'),
  focusProjectName: document.getElementById('focus-project-name'),
  focusProjectDate: document.getElementById('focus-project-date'),
  focusProjectTitle: document.getElementById('focus-project-title'),
  focusProjectStatus: document.getElementById('focus-project-status'),
  focusProjectPhase: document.getElementById('focus-project-phase'),
  focusApprovedHours: document.getElementById('focus-approved-hours'),
  focusActualHours: document.getElementById('focus-actual-hours'),
  focusSummary: document.getElementById('focus-summary'),
  focusGenerateStatusButton: document.getElementById('focus-generate-status-button'),
  focusSaveSummaryButton: document.getElementById('focus-save-summary-button'),
  focusCompletedTextarea: document.getElementById('focus-completed-textarea'),
  focusPlannedTextarea: document.getElementById('focus-planned-textarea'),
  focusMilestonesBody: document.getElementById('focus-milestones-body'),
  focusBudgetSnapshot: document.getElementById('focus-budget-snapshot'),
  statusHistoryList: document.getElementById('status-history-list'),
  statusHistoryDetail: document.getElementById('status-history-detail'),
  projectReadyIndicator: document.getElementById('project-ready-indicator'),
  projectReadyMissing: document.getElementById('project-ready-missing'),
  weeklyComplianceSection: document.getElementById('weekly-compliance-section'),
  projectPortfolioCheck: document.getElementById('project-portfolio-check'),
  projectStatusEmailCheck: document.getElementById('project-status-email-check'),
  projectClosureSection: document.getElementById('project-closure-section'),
  closureStatus: document.getElementById('closure-status'),
  closureCloseDate: document.getElementById('closure-close-date'),
  closureClosedBy: document.getElementById('closure-closed-by'),
  closureStatement: document.getElementById('closure-statement'),
  closureFields: document.getElementById('closure-fields'),
  editClosureConfirmed: document.getElementById('edit-closure-confirmed'),
  editCloseDate: document.getElementById('edit-close-date'),
  editClosedBy: document.getElementById('edit-closed-by'),
  editClosureStatement: document.getElementById('edit-closure-statement'),
};

const templates = {
  projectRow: document.getElementById('project-row-template'),
};

function getCurrentWeekKey(date = new Date()) {
  const current = new Date(date);
  const dayOfWeek = current.getDay();
  const offset = 4 - dayOfWeek;
  current.setDate(current.getDate() + offset);
  return current.toISOString().slice(0, 10);
}



function normalizeProject(project) {
  return {
    ...project,
    lifecycle: project.lifecycle || 'Active',
    status: normalizeStatus(project.status),
    approvedHours: Number(project.approvedHours) || 0,
    actualHours: Number(project.actualHours) || 0,
    targetDate: project.targetDate || '',
    notes: project.notes || '',
    checklist: project.checklist?.length ? project.checklist : defaultChecklistItems.map((item) => ({ ...item })),
    statusSummary: project.statusSummary || '',
    statusHistory: project.statusHistory?.length ? project.statusHistory : [],
    weeklyPortfolioUpdated: project.weeklyPortfolioUpdated || false,
    weeklyStatusEmailSent: project.weeklyStatusEmailSent || false,
  };
}

function loadState() {
  const savedText = localStorage.getItem(STORAGE_KEY);
  const saved = savedText ? JSON.parse(savedText) : null;
  state.projects = (saved?.projects ?? sampleProjects).map(normalizeProject);
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ projects: state.projects }));
}

function computeProjectMetrics(project) {
  const actualHours = typeof project.actualHours === 'number'
    ? project.actualHours
    : project.timeEntries.reduce((sum, entry) => sum + Number(entry.hours), 0);
  const budgetRatio = project.approvedHours ? actualHours / project.approvedHours : 0;
  const health = budgetRatio > 1 ? 'Budget Exceeded' : budgetRatio >= 0.85 ? 'Near Budget' : 'On Track';
  const healthStyle = budgetRatio > 1 ? 'danger' : budgetRatio >= 0.85 ? 'warning' : 'success';
  return { actualHours, budgetRatio, health, healthStyle };
}

function formatHours(value) {
  return `${value.toFixed(1)} h`;
}

function normalizeStatus(value) {
  const status = (value || '').trim();
  if (status === 'In Progress' || status === 'Active') return 'On Track';
  if (status === 'At Risk' || status === 'On Hold') return 'Warning/Hold';
  if (status === 'Critical') return 'Major Issue';
  if (['Not Started', 'On Track', 'Warning/Hold', 'Major Issue'].includes(status)) return status;
  return status || 'Not Started';
}

const statusPhraseLibrary = {
  default: {
    'Not Started': 'The project is preparing to begin the current phase. Planning is close to complete and execution will begin once approvals are finalized.',
    'On Track': 'The project is progressing through the current phase with deliverables aligned to plan. The team remains focused on the next milestones and is tracking well against PMO expectations.',
    'Warning/Hold': 'The project is in a warning/hold condition while key decisions and approvals are resolved. The team is pausing major execution until the hold conditions are cleared and next steps are confirmed.',
    'Major Issue': 'The project is in major issue status and requires escalated focus. There are significant concerns that must be addressed before the project can move forward safely.',
  },
  Initiation: {
    'Not Started': 'The project is set up for initiation and the team is completing the kickoff and stakeholder alignment. The start is pending final approvals and delivery expectations are being confirmed.',
    'On Track': 'The project is moving through initiation as planned. Requirements are being validated, and the team is making good progress on the first deliverables.',
    'Warning/Hold': 'The project initiation phase is paused while approvals or resourcing are confirmed. The team is keeping stakeholders informed and will resume once the hold is removed.',
    'Major Issue': 'The project is in a major issue state during initiation due to unresolved scope or resourcing risk. Immediate attention is required to protect the overall timeline.',
  },
  Requirements: {
    'Not Started': 'The project is preparing to enter requirements gathering. Planning and stakeholder interviews are aligned, and the team will begin formal requirements once approvals are in place.',
    'On Track': 'Requirements are being defined on schedule and the team is maintaining alignment with stakeholders. This phase remains on track for the planned delivery cadence.',
    'Warning/Hold': 'Requirements work is on hold pending stakeholder decisions or clarification. The team is using the pause to validate details and avoid rework later.',
    'Major Issue': 'The project has reached a major issue during requirements due to critical scope or dependency concerns. This needs to be addressed before requirements can be finalized.',
  },
  Design: {
    'Not Started': 'The project is preparing to move into design. Design planning is underway and the team is aligning architecture, requirements and schedule before execution.',
    'On Track': 'Design activities are progressing as expected. The team continues to refine deliverables and stay aligned with PMO expectations for the next phase.',
    'Warning/Hold': 'Design is currently in a hold condition while feedback is consolidated. The team is avoiding rework by pausing until a clear direction is confirmed.',
    'Major Issue': 'Design work is in major issue status due to unresolved architecture or requirement gaps. Immediate senior review is needed to unblock the project.',
  },
  Implementation: {
    'Not Started': 'The project is preparing for implementation and the team is finalizing the execution plan. Work will begin once the launch window and supporting teams are confirmed.',
    'On Track': 'Implementation is moving forward on schedule with the team completing planned deliverables. Execution remains aligned to the PMO plan and progress is steady.',
    'Warning/Hold': 'Implementation is on hold while key dependencies or approvals are addressed. The team is keeping the plan stable until the hold condition is cleared.',
    'Major Issue': 'The project is in major issue status during implementation because of significant execution or scope concerns. A corrective action plan is required immediately.',
  },
  Warranty: {
    'Not Started': 'The project is preparing for warranty monitoring. Closeout activities are being finalized so the team can transition into steady-state support.',
    'On Track': 'Warranty monitoring is on track and the team is validating deliverables against expectations. Any support items are being tracked in the existing warranty process.',
    'Warning/Hold': 'Warranty is under hold while support items are assessed. The team is managing remaining work carefully until the status is resolved.',
    'Major Issue': 'Warranty is in major issue status due to unresolved support or handoff issues. This requires direct attention to ensure a clean closeout.',
  },
};

function getStatusPhrase(project) {
  const phaseKey = project.phase && statusPhraseLibrary[project.phase] ? project.phase : 'default';
  const statusKey = getProjectDisplayStatus(project);
  return statusPhraseLibrary[phaseKey]?.[statusKey] || statusPhraseLibrary.default[statusKey];
}

function buildStatusSummary(project, actualHours, budgetRatio) {
  const status = getProjectDisplayStatus(project);
  const phaseName = project.phase ? project.phase : 'current';

  if (project.lifecycle === 'Completed' || project.lifecycle === 'Closed') {
    return project.closureStatement || generateDefaultClosureStatement();
  }

  if (status === 'Not Started') {
    return 'Project is pending start. Initial planning and kickoff activities are queued and will begin once dependencies and scheduling are confirmed.';
  }

  if (status === 'On Track') {
    return `The project is in the ${phaseName} phase and remains in GREEN status. This period focused on progressing planned deliverables, and next steps include advancing the next priority milestone to maintain schedule.`;
  }

  if (status === 'Warning/Hold') {
    return `The project is in the ${phaseName} phase and is currently in YELLOW status due to schedule or dependency constraints. The team is actively addressing mitigation actions to stabilize progress.`;
  }

  if (status === 'Major Issue') {
    return 'The project is in RED status due to a major issue impacting delivery. Immediate attention is required to resolve blocking items and determine next steps.';
  }

  return `The project is in the ${phaseName} phase and has a current status of ${status}. The team is managing the work to maintain alignment with project objectives.`;
}

function buildCloseoutSummary(project, actualHours, budgetRatio) {
  const status = getProjectDisplayStatus(project);
  const checklistComplete = project.checklist?.filter((item) => item.completed).length || 0;
  const checklistTotal = project.checklist?.length || 0;
  const completedEmailItem = project.checklist?.find((item) => item.key === 'projectCompletedEmail');
  const emailSentText = completedEmailItem?.completed
    ? 'Project completed email has been sent and confirmed.'
    : 'Project completed email has not yet been confirmed in the checklist.';
  const closureNarrative = project.closureStatement || project.notes || generateDefaultClosureStatement();
  const outcome = closureNarrative;
  const keyDates = [];
  if (project.targetDate) keyDates.push(`Target go-live: ${project.targetDate}`);
  const milestoneDates = project.milestones?.map((milestone) => milestone.finish || milestone.due).filter(Boolean);
  if (milestoneDates.length > 0) {
    const latestMilestone = milestoneDates.sort((a, b) => new Date(b) - new Date(a))[0];
    keyDates.push(`Latest milestone date: ${latestMilestone}`);
  }
  if (keyDates.length === 0) keyDates.push('No key dates were recorded in the project summary.');

  const bringForward = `Approved vs actual hours: ${formatHours(project.approvedHours)} approved, ${formatHours(actualHours)} actual.`;
  return [
    'PROJECT CLOSEOUT SUMMARY',
    '-----------------------',
    `Outcome / Deliverables: ${outcome}`,
    `Key Dates: ${keyDates.join(' · ')}`,
    `Final Status: ${status}`,
    bringForward,
    `PM Checklist Completion: ${checklistComplete} of ${checklistTotal} items completed.`,
    'Lessons Learned:',
    '- What went well: The team delivered the required artifacts and maintained strong stakeholder communication.',
    '- What to improve: Clarify scope and dependency expectations earlier in the project lifecycle.',
    '- Recommendations: Review the closeout handoff plan and document support expectations for the operational owner.',
    'Handoff / Support Notes:',
    '- Transition support to the operations team and ensure the knowledge transfer package is available.',
    emailSentText,
  ].join('\n');
}

function generateStatusSummary(project, actualHours, budgetRatio) {
  const status = getProjectDisplayStatus(project);
  const phase = project.phase || 'current phase';
  const completedCount = getRecentCompletedActivities(project).length;
  const plannedCount = getUpcomingActivities(project).length;
  const milestoneCount = project.milestones ? project.milestones.length : 0;
  const completedMilestones = project.milestones ? project.milestones.filter(m => m.completed).length : 0;

  let summary = '';

  if (project.lifecycle === 'Completed' || project.lifecycle === 'Closed') {
    summary = project.closureStatement || generateDefaultClosureStatement();
  } else {
    const statusPhrase = getStatusPhrase(project);
    summary = `${statusPhrase} `;

    if (completedCount > 0) {
      summary += `This period focused on completing ${completedCount} key activities. `;
    }

    if (plannedCount > 0) {
      summary += `Next period will advance ${plannedCount} planned deliverables. `;
    }

    if (milestoneCount > 0) {
      summary += `${completedMilestones} of ${milestoneCount} milestones are complete. `;
    }

    if (budgetRatio > 1) {
      summary += 'Budget has been exceeded and requires immediate attention.';
    } else if (budgetRatio >= 0.85) {
      summary += 'Budget is nearing threshold and may need review.';
    } else {
      summary += 'Project remains within budget guidelines.';
    }
  }

  return summary.trim();
}

function buildCloseoutEmailBody(project) {
  const closureText = project.closureStatement || generateDefaultClosureStatement();
  const subject = `Project Closeout: ${project.name}`;
  const bodyLines = [
    closureText,
    '',
    `Project: ${project.name}`,
    `Phase: ${project.phase || 'TBD'}`,
    `Close Date: ${project.closeDate || 'To be confirmed'}`,
    '',
    'Please let me know if you have any questions or need a post-close review session.',
  ];
  return { subject, body: bodyLines.join('\n') };
}

function getProjectDisplayStatus(project) {
  const normalized = normalizeStatus(project.status);
  if (normalized !== 'Not Started' || project.status) {
    return normalized;
  }

  if (project.lifecycle && project.lifecycle !== 'Active') {
    return 'Not Started';
  }

  const { budgetRatio } = computeProjectMetrics(project);
  if (budgetRatio > 1) return 'Major Issue';
  if (budgetRatio >= 0.85) return 'Warning/Hold';
  return 'On Track';
}

const statusCategoryColor = {
  'Not Started': '#6b7280',
  'On Track': '#10b981',
  'Warning/Hold': '#f59e0b',
  'Major Issue': '#ef4444',
};

function describeArc(cx, cy, innerRadius, outerRadius, startAngle, endAngle) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const polarToCartesian = (centerX, centerY, radius, angleInDegrees) => {
    const angleInRadians = radians(angleInDegrees - 90);
    return {
      x: centerX + radius * Math.cos(angleInRadians),
      y: centerY + radius * Math.sin(angleInRadians),
    };
  };

  const startOuter = polarToCartesian(cx, cy, outerRadius, endAngle);
  const endOuter = polarToCartesian(cx, cy, outerRadius, startAngle);
  const startInner = polarToCartesian(cx, cy, innerRadius, endAngle);
  const endInner = polarToCartesian(cx, cy, innerRadius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';

  return [
    `M ${startOuter.x} ${startOuter.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 0 ${endOuter.x} ${endOuter.y}`,
    `L ${endInner.x} ${endInner.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 1 ${startInner.x} ${startInner.y}`,
    'Z',
  ].join(' ');
}

function renderStatusChart() {
  const categories = ['Not Started', 'On Track', 'Warning/Hold', 'Major Issue'];
  const counts = categories.reduce((memo, category) => ({ ...memo, [category]: 0 }), {});
  state.projects.forEach((project) => {
    const category = getProjectDisplayStatus(project);
    counts[category] += 1;
  });

  const total = state.projects.length;
  const svg = document.getElementById('status-chart-svg');
  const legend = document.getElementById('status-chart-legend');
  svg.innerHTML = '';
  legend.innerHTML = '';

  if (!total) {
    const emptyText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    emptyText.setAttribute('x', '100');
    emptyText.setAttribute('y', '105');
    emptyText.setAttribute('text-anchor', 'middle');
    emptyText.setAttribute('fill', '#6b7280');
    emptyText.textContent = 'No projects';
    svg.appendChild(emptyText);
    return;
  }

  let startAngle = 0;
  categories.forEach((category) => {
    const value = counts[category];
    if (!value) return;
    const segmentAngle = (value / total) * 360;
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', describeArc(100, 100, 58, 88, startAngle, startAngle + segmentAngle));
    path.setAttribute('fill', statusCategoryColor[category]);
    svg.appendChild(path);

    startAngle += segmentAngle;

    const legendItem = document.createElement('div');
    legendItem.className = 'legend-item';
    legendItem.innerHTML = `
      <span class="legend-swatch" style="background:${statusCategoryColor[category]};"></span>
      <span>${category}</span>
      <strong>${value}</strong>
    `;
    legend.appendChild(legendItem);
  });

  const centerText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  centerText.setAttribute('x', '100');
  centerText.setAttribute('y', '106');
  centerText.setAttribute('text-anchor', 'middle');
  centerText.setAttribute('fill', '#111827');
  centerText.setAttribute('font-size', '18');
  centerText.setAttribute('font-weight', '600');
  centerText.textContent = `${total}`;
  svg.appendChild(centerText);

  const centerLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  centerLabel.setAttribute('x', '100');
  centerLabel.setAttribute('y', '126');
  centerLabel.setAttribute('text-anchor', 'middle');
  centerLabel.setAttribute('fill', '#6b7280');
  centerLabel.setAttribute('font-size', '10');
  centerLabel.textContent = 'Projects';
  svg.appendChild(centerLabel);
}

function renderBudgetConsumptionChart() {
  const chart = document.getElementById('budget-consumption-chart');
  chart.innerHTML = '';

  if (state.projects.length === 0) {
    chart.innerHTML = '<p class="empty-state">No projects available to show budget consumption.</p>';
    return;
  }

  state.projects.forEach((project) => {
    const { actualHours, budgetRatio } = computeProjectMetrics(project);
    const ratioValue = project.approvedHours ? actualHours / project.approvedHours : 0;
    const displayPercent = `${Math.round(Math.min(ratioValue * 100, 999))}%`;
    const fillWidth = `${Math.min(ratioValue * 100, 100)}%`;
    let fillColor = '#10b981';
    if (ratioValue >= 1) {
      fillColor = '#ef4444';
    } else if (ratioValue >= 0.85) {
      fillColor = '#f59e0b';
    }

    const row = document.createElement('div');
    row.className = 'budget-bar-row';
    row.innerHTML = `
      <div class="budget-bar-meta">
        <span class="project-name">${project.name}</span>
        <span class="project-percent">${displayPercent}</span>
      </div>
      <div class="budget-bar-track">
        <div class="budget-bar-fill" style="width: ${fillWidth}; background: ${fillColor};"></div>
      </div>
    `;
    chart.appendChild(row);
  });
}

function getFocusDateText() {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function getRecentCompletedActivities(project) {
  if (!project.timeEntries || project.timeEntries.length === 0) {
    return ['No completed activities recorded yet.'];
  }
  return project.timeEntries
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 3)
    .map((entry) => entry.note ? `${entry.date}: ${entry.note}` : `${entry.date}: ${entry.hours}h logged`);
}

function getUpcomingActivities(project) {
  const upcoming = project.milestones
    .filter((milestone) => !milestone.completed)
    .sort((a, b) => new Date(a.due) - new Date(b.due))
    .slice(0, 3)
    .map((milestone) => `${milestone.title} (Due ${milestone.due})`);

  return upcoming.length > 0 ? upcoming : ['No upcoming milestones are currently defined.'];
}

function buildFocusSummary(project, actualHours, budgetRatio) {
  return buildStatusSummary(project, actualHours, budgetRatio);
}

function buildMilestoneSnapshot(project) {
  if (!project.milestones || project.milestones.length === 0) {
    return '- No milestones defined.';
  }

  return project.milestones.map((milestone) => {
    const statusText = milestone.completed ? 'Complete' : 'Pending';
    const colorText = getMilestoneStatusColorLabel(milestone);
    const startText = milestone.start || 'TBD';
    const finishText = milestone.finish || milestone.due || 'TBD';
    return `- ${milestone.title} | Start: ${startText} | Finish: ${finishText} | ${statusText} (${colorText})`;
  }).join('\n');
}

function buildMilestoneTableText(project) {
  if (!project.milestones || project.milestones.length === 0) {
    return 'No milestones defined.';
  }

  const header = 'Milestone\tStart\tFinish\tStatus';
  const rows = project.milestones.map((milestone) => {
    const statusText = milestone.completed ? 'Green' : 'Yellow';
    const startText = milestone.start || 'TBD';
    const finishText = milestone.finish || milestone.due || 'TBD';
    return `${milestone.title}\t${startText}\t${finishText}\t${statusText}`;
  });
  return [header, ...rows].join('\n');
}

function createStatusSnapshot(project, actualHours, budgetRatio) {
  const status = getProjectDisplayStatus(project);
  const summary = buildStatusSummary(project, actualHours, budgetRatio);
  const completedActivities = getRecentCompletedActivities(project)
    .slice(0, 5);
  const plannedActivities = getUpcomingActivities(project)
    .slice(0, 5);
  const completedText = completedActivities.length > 0
    ? completedActivities.map((item) => `- ${item}`).join('\n')
    : '- No completed activities recorded yet.';
  const plannedText = plannedActivities.length > 0
    ? plannedActivities.map((item) => `- ${item}`).join('\n')
    : '- No planned activities defined for next period.';
  const milestoneText = buildMilestoneTableText(project);
  const budgetText = project.lifecycle === 'Active'
    ? `Budget callout: ${formatHours(actualHours)} of ${formatHours(project.approvedHours)} approved hours have been used. ${budgetRatio > 1 ? 'Budget exceeded — immediate action required.' : budgetRatio >= 0.85 ? 'Near budget threshold — review change request.' : 'Within budget for this period.'}`
    : 'Budget callout: Not evaluated for projects in Completed or Closed lifecycle state.';
  const headerText = [
    `Slide Title: ${project.name}`,
    `Overall status indicator: ${status}`,
    `Subtitle: ${project.phase || 'TBD'}`,
  ].join('\n');

  return {
    id: `snapshot-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    lifecycle: project.lifecycle,
    status,
    phase: project.phase,
    headerText,
    summary,
    completedText,
    plannedText,
    milestoneText,
    budgetText,
  };
}

function saveStatusSnapshot(project, snapshot) {
  project.statusHistory = project.statusHistory || [];
  project.statusHistory.unshift(snapshot);
  if (project.statusHistory.length > 30) {
    project.statusHistory.length = 30;
  }
  saveState();
}

function renderFocusPage(project) {
  elements.focusProjectName.textContent = `${project.name} – Current Status`;
  elements.focusProjectPhase.textContent = project.phase;
  elements.focusApprovedHours.textContent = formatHours(project.approvedHours);
  const { actualHours, budgetRatio } = computeProjectMetrics(project);
  elements.focusActualHours.textContent = formatHours(actualHours);
  generateStatusSnapshot(project, actualHours, budgetRatio);

  // Generate synthesized status summary
  const statusSummary = generateStatusSummary(project, actualHours, budgetRatio);
  elements.focusSummary.value = statusSummary;

  // Generate completed activities
  const completedActivities = getRecentCompletedActivities(project);
  elements.focusCompletedTextarea.value = completedActivities.length > 0
    ? completedActivities.map(activity => `- ${activity}`).join('\n')
    : '- No completed activities recorded this period.';

  // Generate planned activities
  const plannedActivities = getUpcomingActivities(project);
  elements.focusPlannedTextarea.value = plannedActivities.length > 0
    ? plannedActivities.map(activity => `- ${activity}`).join('\n')
    : '- No planned activities defined for next period.';

  elements.focusMilestonesBody.innerHTML = '';
  if (!project.milestones || project.milestones.length === 0) {
    const row = document.createElement('tr');
    row.innerHTML = '<td colspan="3">No milestones defined.</td>';
    elements.focusMilestonesBody.appendChild(row);
  } else {
    project.milestones
      .slice()
      .sort((a, b) => new Date(a.finish || a.due || 0) - new Date(b.finish || b.due || 0))
      .forEach((milestone) => {
        const startText = milestone.start || 'TBD';
        const finishText = milestone.finish || milestone.due || 'TBD';
        const statusText = milestone.completed ? 'Complete' : 'In Progress';
        const colorLabel = getMilestoneStatusColorLabel(milestone);
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${milestone.title}</td>
          <td>${startText}</td>
          <td>${finishText}</td>
          <td>${statusText} (${colorLabel})</td>
        `;
        elements.focusMilestonesBody.appendChild(row);
      });
  }

  const thresholdText = budgetRatio > 1
    ? 'Exceeded approved hours — immediate action required.'
    : budgetRatio >= 0.85
      ? 'At or above 85% of approved hours — review change request needs.'
      : 'Within budget for the current reporting period.';

  elements.focusBudgetSnapshot.innerHTML = `
    <p><strong>Approved Hours:</strong> ${formatHours(project.approvedHours)}</p>
    <p><strong>Actual Hours:</strong> ${formatHours(actualHours)}</p>
    <p><strong>Consumption:</strong> ${Math.round(Math.min(budgetRatio * 100, 999))}%</p>
    <p class="budget-threshold-note">${thresholdText}</p>
  `;

  showSection('focus');
}

function saveFocusSummary() {
  const project = state.projects.find((project) => project.id === state.selectedProjectId);
  if (!project) return;

  const editedSummary = elements.focusSummary.value.trim();
  if (!editedSummary) {
    alert('Cannot save an empty status summary.');
    return;
  }

  project.statusSummary = editedSummary;

  const metrics = computeProjectMetrics(project);
  const draft = state.currentStatusDraft || createStatusSnapshot(project, metrics.actualHours, metrics.budgetRatio);
  const existingIndex = project.statusHistory?.findIndex((snapshot) => snapshot.id === draft.id) ?? -1;

  const finalSnapshot = {
    ...draft,
    summary: editedSummary,
  };

  if (existingIndex >= 0) {
    project.statusHistory[existingIndex] = finalSnapshot;
  } else {
    saveStatusSnapshot(project, finalSnapshot);
  }

  state.currentStatusDraft = finalSnapshot;
  renderStatusHistory(project);
  saveState();
  alert('Status snapshot saved. Previous snapshots remain preserved.');
}

function formatSnapshotDate(dateString) {
  return new Date(dateString).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function copySnapshotSection(text) {
  if (!navigator.clipboard) {
    alert('Clipboard access is unavailable in this browser.');
    return;
  }
  navigator.clipboard.writeText(text).then(() => {
    alert('Text copied to clipboard.');
  }).catch(() => {
    alert('Unable to copy text to clipboard.');
  });
}

function renderSnapshotDetail(snapshot) {
  elements.statusHistoryDetail.classList.remove('hidden');
  elements.statusHistoryDetail.innerHTML = `
    <div class="history-detail-header">
      <strong>${formatSnapshotDate(snapshot.generatedAt)}</strong>
      <span>${snapshot.phase || 'Phase unknown'} · ${snapshot.lifecycle}</span>
      <span>Status: ${snapshot.status}</span>
    </div>
    <div class="history-detail-section">
      <div class="history-detail-section-header">
        <h4>Slide Header</h4>
        <button class="secondary-button copy-button" data-copy="header">Copy slide header</button>
      </div>
      <pre>${snapshot.headerText}</pre>
    </div>
    <div class="history-detail-section">
      <div class="history-detail-section-header">
        <h4>Status Summary</h4>
        <button class="secondary-button copy-button" data-copy="summary">Copy status summary</button>
      </div>
      <pre>${snapshot.summary}</pre>
    </div>
    <div class="history-detail-section">
      <div class="history-detail-section-header">
        <h4>Tasks / Activities Completed This Reporting Period</h4>
        <button class="secondary-button copy-button" data-copy="completed">Copy completed</button>
      </div>
      <pre>${snapshot.completedText}</pre>
    </div>
    <div class="history-detail-section">
      <div class="history-detail-section-header">
        <h4>Tasks / Activities Planned Next Reporting Period</h4>
        <button class="secondary-button copy-button" data-copy="planned">Copy planned</button>
      </div>
      <pre>${snapshot.plannedText}</pre>
    </div>
    <div class="history-detail-section">
      <div class="history-detail-section-header">
        <h4>Milestones</h4>
        <button class="secondary-button copy-button" data-copy="milestones">Copy milestones</button>
      </div>
      <pre>${snapshot.milestoneText}</pre>
    </div>
    <div class="history-detail-section">
      <div class="history-detail-section-header">
        <h4>Budget Callout</h4>
        <button class="secondary-button copy-button" data-copy="budget">Copy budget</button>
      </div>
      <pre>${snapshot.budgetText}</pre>
    </div>
  `;

  elements.statusHistoryDetail.querySelectorAll('.copy-button').forEach((button) => {
    button.addEventListener('click', (event) => {
      const key = event.target.dataset.copy;
      const text = snapshot[`${key}Text`] || snapshot[key] || '';
      copySnapshotSection(text);
    });
  });
}

function renderStatusHistory(project) {
  elements.statusHistoryList.innerHTML = '';
  elements.statusHistoryDetail.classList.add('hidden');

  if (!project.statusHistory || project.statusHistory.length === 0) {
    const message = document.createElement('p');
    message.className = 'empty-state';
    message.textContent = 'No status snapshots have been generated yet.';
    elements.statusHistoryList.appendChild(message);
    return;
  }

  project.statusHistory.forEach((snapshot) => {
    const item = document.createElement('div');
    item.className = 'history-list-item';
    item.innerHTML = `
      <div>
        <strong>${formatSnapshotDate(snapshot.generatedAt)}</strong>
        <p>${snapshot.phase || 'Phase unknown'} · ${snapshot.lifecycle} · Status: ${snapshot.status}</p>
      </div>
      <button class="secondary-button view-snapshot-button">View</button>
    `;
    item.querySelector('.view-snapshot-button').addEventListener('click', () => renderSnapshotDetail(snapshot));
    elements.statusHistoryList.appendChild(item);
  });
}

function getStatusColorLabel(status) {
  if (status === 'On Track') return 'Green';
  if (status === 'Warning/Hold') return 'Yellow';
  if (status === 'Major Issue') return 'Red';
  if (status === 'Not Started') return 'Grey';
  return 'Grey';
}

function getMilestoneStatusColorLabel(milestone) {
  if (milestone.completed) return 'Green';
  if (milestone.due) {
    const dueDate = new Date(milestone.due);
    const now = new Date();
    if (dueDate < now) return 'Red';
  }
  return 'Yellow';
}

function evaluateProjectThursdayReady(project) {
  const missing = [];
  const nameMissing = !project.name?.trim();
  const lifecycleMissing = project.lifecycle !== 'Active';
  const statusMissing = !project.status?.trim();
  const phaseMissing = !project.phase?.trim();
  const summaryMissing = !project.statusSummary?.trim();

  const completedItems = getRecentCompletedActivities(project);
  const completedMissing = completedItems.length === 0 || (completedItems.length === 1 && completedItems[0].startsWith('No completed activities'));

  const plannedItems = getUpcomingActivities(project);
  const plannedMissing = plannedItems.length === 0 || (plannedItems.length === 1 && plannedItems[0].startsWith('No upcoming milestones'));

  const milestoneDefined = Array.isArray(project.milestones) && project.milestones.some((milestone) => typeof milestone.completed === 'boolean');
  const milestoneMissing = !milestoneDefined;

  const portfolioUpdatedMissing = !project.weeklyPortfolioUpdated;

  if (nameMissing) missing.push('Project Name');
  if (lifecycleMissing) missing.push('Lifecycle State must be Active');
  if (statusMissing) missing.push('Project Status Color');
  if (phaseMissing) missing.push('Current Phase');
  if (summaryMissing) missing.push('Final Status Summary text');
  if (completedMissing) missing.push('At least one completed activity item');
  if (plannedMissing) missing.push('At least one planned activity item');
  if (milestoneMissing) missing.push('At least one milestone with a defined status');
  if (portfolioUpdatedMissing) missing.push('Weekly Portfolio Updated must be checked');

  return {
    ready: missing.length === 0,
    missing,
  };
}

function isProjectWeeklyComplianceNotApplicable(project) {
  return (
    (project.lifecycle === 'Completed' || project.lifecycle === 'Closed') &&
    project.closureConfirmed === true
  );
}

function renderProjectReadyStatus(project) {
  const indicator = elements.projectReadyIndicator || document.getElementById('project-ready-indicator');
  const missingEl = elements.projectReadyMissing || document.getElementById('project-ready-missing');

  if (isProjectWeeklyComplianceNotApplicable(project)) {
    if (indicator) {
      indicator.textContent = 'Thursday Ready: Not applicable – Project Closed';
      indicator.className = 'ready-indicator';
    }
    if (missingEl) {
      missingEl.innerHTML = '<p>Weekly compliance is not required for closed projects with confirmed closure.</p>';
    }
    return;
  }

  const readiness = evaluateProjectThursdayReady(project);
  const statusLabel = readiness.ready ? 'Thursday Ready: Yes' : 'Thursday Ready: No';
  const statusClass = readiness.ready ? 'ready-yes' : 'ready-no';

  if (indicator) {
    indicator.textContent = statusLabel;
    indicator.className = `ready-indicator ${statusClass}`;
  }

  if (missingEl) {
    if (readiness.ready) {
      missingEl.innerHTML = '<p>All required weekly status fields are populated.</p>';
    } else {
      missingEl.innerHTML = `
        <p>The following required fields are missing:</p>
        <ul>${readiness.missing.map((item) => `<li>${item}</li>`).join('')}</ul>
      `;
    }
  }
}

function validateWeeklyStatusInputs(project) {
  const missing = [];
  if (!project.lifecycle) missing.push('Lifecycle state');
  if (!project.status) missing.push('Project status');
  if (project.lifecycle === 'Active' && project.approvedHours <= 0) missing.push('Approved hours');
  if (project.lifecycle === 'Active' && project.actualHours < 0) missing.push('Actual hours');
  return missing;
}

function validateStatusGenerationInputs(project) {
  const missing = [];
  if (!project.name?.trim()) missing.push('Project Name');
  if (project.lifecycle !== 'Active') missing.push('Lifecycle State must be Active');
  if (!project.status?.trim()) missing.push('Project Status Color');
  if (!project.phase?.trim()) missing.push('Current Phase');

  const completedItems = getRecentCompletedActivities(project);
  const completedMissing = completedItems.length === 0 || completedItems[0].startsWith('No completed activities');
  if (completedMissing) missing.push('At least one completed activity item');

  const plannedItems = getUpcomingActivities(project);
  const plannedMissing = plannedItems.length === 0 || plannedItems[0].startsWith('No upcoming milestones');
  if (plannedMissing) missing.push('At least one planned activity item');

  const milestoneDefined = Array.isArray(project.milestones) && project.milestones.some((milestone) => typeof milestone.completed === 'boolean');
  if (!milestoneDefined) missing.push('At least one milestone with a defined status');

  return missing;
}

function attemptGenerateStatusForProject(project) {
  const missing = validateStatusGenerationInputs(project);
  if (missing.length > 0) {
    alert(`Cannot generate current status. Complete required Thursday Ready fields first:\n- ${missing.join('\n- ')}`);
    return false;
  }



  return true;
}

function buildWeeklyStatusContent(project, actualHours, budgetRatio) {
  const status = getProjectDisplayStatus(project);
  const headerLines = [
    `Project: ${project.name} (${project.id})`,
    `Lifecycle: ${project.lifecycle || 'Active'}`,
    `Status: ${status} (${getStatusColorLabel(status)})`,
    `Approved Hours: ${formatHours(project.approvedHours)}`,
    `Actual Hours: ${formatHours(actualHours)}`,
    project.targetDate ? `Target Go-Live: ${project.targetDate}` : null,
    `Generated: ${getFocusDateText()}`,
  ].filter(Boolean).join('\n');

  const completedActivities = getRecentCompletedActivities(project)
    .slice(0, 5)
    .map((item) => `- ${item}`)
    .join('\n') || '- No completed activities recorded this period.';

  const plannedActivities = getUpcomingActivities(project)
    .slice(0, 5)
    .map((item) => `- ${item}`)
    .join('\n') || '- No planned activities defined for next period.';

  const milestoneLines = (project.milestones && project.milestones.length > 0)
    ? project.milestones.map((milestone) => {
        const statusText = milestone.completed ? 'Complete' : 'Pending';
        const colorText = getMilestoneStatusColorLabel(milestone);
        const startText = milestone.start || 'TBD';
        const finishText = milestone.finish || milestone.due || 'TBD';
        return `- ${milestone.title} | Start: ${startText} | Finish: ${finishText} | ${statusText} (${colorText})`;
      }).join('\n')
    : '- No milestones defined.';

  const budgetText = project.lifecycle === 'Active'
    ? `Budget/Hours: ${formatHours(actualHours)} of ${formatHours(project.approvedHours)} approved hours (${Math.round(Math.min(budgetRatio * 100, 999))}%). ${budgetRatio > 1 ? 'Budget exceeded — immediate action required.' : budgetRatio >= 0.85 ? 'Near budget threshold — review change request.' : 'Within budget for this period.'}`
    : 'Budget/Hours: Not evaluated for projects in Completed or Closed lifecycle state.';

  const sectionTitle = project.lifecycle === 'Completed' || project.lifecycle === 'Closed'
    ? 'PROJECT CLOSEOUT SUMMARY'
    : 'PROJECT WEEKLY STATUS';
  const sectionDivider = project.lifecycle === 'Completed' || project.lifecycle === 'Closed'
    ? '-----------------------'
    : '---------------------';

  return [
    sectionTitle,
    sectionDivider,
    headerLines,
    '',
    'STATUS SUMMARY',
    buildStatusSummary(project, actualHours, budgetRatio),
    '',
    'TASKS/ACTIVITIES COMPLETED THIS PERIOD',
    completedActivities,
    '',
    'TASKS/ACTIVITIES PLANNED NEXT PERIOD',
    plannedActivities,
    '',
    'MILESTONE STATUS',
    milestoneLines,
    '',
    'BUDGET/HOUR STATUS',
    budgetText,
  ].join('\n');
}

function generateStatusSnapshot(project, actualHours, budgetRatio) {
  if (!project) return;

  const metrics = actualHours !== undefined && budgetRatio !== undefined
    ? { actualHours, budgetRatio }
    : computeProjectMetrics(project);

  const draftSnapshot = createStatusSnapshot(project, metrics.actualHours, metrics.budgetRatio);
  state.currentStatusDraft = draftSnapshot;
  saveStatusSnapshot(project, draftSnapshot);

  elements.focusProjectDate.textContent = `Generated on ${getFocusDateText()}`;
  elements.focusProjectStatus.textContent = draftSnapshot.status;
  elements.focusProjectTitle.textContent = project.name;
  elements.focusActualHours.textContent = formatHours(metrics.actualHours);
  elements.focusSummary.value = draftSnapshot.summary;
  renderStatusHistory(project);
}

function openProjectFocus() {
  if (!state.selectedProjectId) {
    alert('Select a project first from the Projects list and open its detail page.');
    return;
  }

  const project = state.projects.find((project) => project.id === state.selectedProjectId);
  if (!project) return;
  if (!attemptGenerateStatusForProject(project)) return;
  renderFocusPage(project);
}

function createHealthChip(project) {
  const { health, healthStyle } = computeProjectMetrics(project);
  const span = document.createElement('span');
  span.textContent = health;
  span.className = `badge badge-${healthStyle}`;
  return span;
}

function renderDashboard() {
  const activeProjects = state.projects.filter((project) => project.lifecycle === 'Active');
  const closedProjects = state.projects.filter(
    (project) =>
      (project.lifecycle === 'Completed' || project.lifecycle === 'Closed') &&
      project.closureConfirmed === true
  );
  const warnings = activeProjects.filter((project) => {
    const { budgetRatio } = computeProjectMetrics(project);
    return budgetRatio >= 0.85 && budgetRatio <= 1;
  });
  const exceeded = activeProjects.filter((project) => computeProjectMetrics(project).budgetRatio > 1);

  elements.cardActiveCount.textContent = activeProjects.length;
  elements.cardClosedCount.textContent = closedProjects.length;
  elements.cardWarningCount.textContent = warnings.length;
  elements.cardExceededCount.textContent = exceeded.length;

  elements.budgetHealthList.innerHTML = '';
  state.projects.forEach((project) => {
    const { actualHours, budgetRatio, health } = computeProjectMetrics(project);
    const container = document.createElement('div');
    container.className = 'summary-item';
    container.innerHTML = `
      <h4>${project.name}</h4>
      <p>${health} · ${formatHours(actualHours)} / ${formatHours(project.approvedHours)} (${Math.min(100, Math.round(budgetRatio * 100))}%)</p>
    `;
    elements.budgetHealthList.appendChild(container);
  });

  const milestones = state.projects.flatMap((project) =>
    project.milestones
      .filter((milestone) => !milestone.completed)
      .map((milestone) => ({
        projectName: project.name,
        title: milestone.title,
        due: milestone.due,
      }))
  );

  const upcoming = milestones.sort((a, b) => new Date(a.due) - new Date(b.due)).slice(0, 5);
  elements.milestonesList.innerHTML = '';

  renderStatusChart();
  renderBudgetConsumptionChart();
  renderThursdayReadyIndicator();
  renderComplianceMetrics();
  upcoming.forEach((item) => {
    const container = document.createElement('div');
    container.className = 'summary-item';
    container.innerHTML = `
      <h4>${item.title}</h4>
      <p>${item.projectName} · Due ${item.due}</p>
    `;
    elements.milestonesList.appendChild(container);
  });
}

function renderProjectsTable() {
  const query = elements.searchProjects.value.trim().toLowerCase();
  elements.projectTableBody.innerHTML = '';

  const filtered = state.projects.filter((project) => {
    return (
      project.name.toLowerCase().includes(query) ||
      project.phase.toLowerCase().includes(query) ||
      project.lifecycle.toLowerCase().includes(query) ||
      getProjectDisplayStatus(project).toLowerCase().includes(query)
    );
  });

  filtered.forEach((project) => {
    const fragment = templates.projectRow.content.cloneNode(true);
    const row = fragment.querySelector('tr');
    if (!row) return;

    row.dataset.projectId = project.id;
    row.querySelector('.project-name').textContent = project.name;
    row.querySelector('.project-phase').textContent = project.phase;
    row.querySelector('.project-lifecycle').textContent = project.lifecycle || 'Active';
    row.querySelector('.project-status').textContent = getProjectDisplayStatus(project);
    row.querySelector('.project-budget').textContent = `${formatHours(project.approvedHours)}`;
    row.querySelector('.project-actual').textContent = formatHours(computeProjectMetrics(project).actualHours);
    row.querySelector('.project-health').appendChild(createHealthChip(project));

    const viewButton = row.querySelector('.view-detail');
    if (viewButton) {
      viewButton.type = 'button';
      viewButton.dataset.projectId = project.id;
      viewButton.addEventListener('click', () => openProjectDetail(project.id));
    }

    elements.projectTableBody.appendChild(row);
  });
}

function showSection(section) {
  elements.dashboardView.classList.toggle('hidden', section !== 'dashboard');
  elements.projectsView.classList.toggle('hidden', section !== 'projects');
  elements.detailView.classList.toggle('hidden', section !== 'detail');
  elements.focusView.classList.toggle('hidden', section !== 'focus');
  elements.navDashboard.classList.toggle('active', section === 'dashboard');
  elements.navProjects.classList.toggle('active', section === 'projects');
}

function addProject() {
  const name = prompt('Enter a project name:');
  if (!name) return;
  const approvedHours = Number(prompt('Enter approved project hours:', '100')) || 0;
  const phase = prompt('Enter project phase:', 'Initiation');
  const status = prompt('Enter project status:', 'Not Started');

  const newProject = {
    id: `proj-${Date.now()}`,
    name,
    status: normalizeStatus(status),
    lifecycle: 'Active',
    phase,
    approvedHours,
    actualHours: 0,
    targetDate: '',
    notes: '',
    milestones: [],
    timeEntries: [],
    checklist: defaultChecklistItems.map((item) => ({ ...item })),
    statusSummary: '',
    statusHistory: [],
    weeklyPortfolioUpdated: false,
    weeklyStatusEmailSent: false,
  };

  state.projects.push(newProject);
  saveState();
  renderProjectsTable();
  renderDashboard();
}

function openProjectDetail(projectId) {
  state.selectedProjectId = projectId;
  const project = state.projects.find((project) => project.id === projectId);
  if (!project) return;

  elements.detailProjectName.textContent = project.name;
  elements.detailStatus.textContent = getProjectDisplayStatus(project);
  elements.detailLifecycle.textContent = project.lifecycle || 'Active';
  elements.detailPhase.textContent = project.phase;
  elements.detailApprovedHours.textContent = formatHours(project.approvedHours);
  const { actualHours, budgetRatio } = computeProjectMetrics(project);
  elements.detailActualHours.textContent = formatHours(actualHours);
  elements.detailBudgetConsumption.textContent = `${Math.round(Math.min(budgetRatio * 100, 999))}%`;
  elements.detailProjectSummary.textContent = buildDetailSummary(project);

  const warningMessage = project.lifecycle === 'Active' ? (
    budgetRatio > 1
      ? 'Budget exceeded. The project has exceeded approved hours and requires immediate review.'
      : budgetRatio >= 0.85
        ? 'Warning: actual hours have reached 85% of approved hours. PM must confirm whether a change request is needed.'
        : ''
  ) : '';

  if (warningMessage) {
    elements.budgetWarning.textContent = warningMessage;
    elements.budgetWarning.classList.remove('hidden');
  } else {
    elements.budgetWarning.classList.add('hidden');
  }

  renderTimeEntries(project);
  renderChecklist(project);
  renderWeeklyCompliance(project);
  renderProjectReadyStatus(project);
  renderProjectClosureInfo(project);
  renderProjectEditForm(project);
  renderStatusHistory(project);
  exitEditMode();
  showSection('detail');
}

function renderTimeEntries(project) {
  elements.timeEntriesBody.innerHTML = '';
  if (project.timeEntries.length === 0) {
    const row = document.createElement('tr');
    row.innerHTML = '<td colspan="3">No time entries recorded yet.</td>';
    elements.timeEntriesBody.appendChild(row);
    return;
  }
  project.timeEntries.sort((a, b) => new Date(b.date) - new Date(a.date));
  project.timeEntries.forEach((entry) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${entry.date}</td>
      <td>${formatHours(Number(entry.hours))}</td>
      <td>${entry.note || '—'}</td>
    `;
    elements.timeEntriesBody.appendChild(row);
  });
}

function renderChecklist(project) {
  elements.checklistBody.innerHTML = '';
  if (!project.checklist || project.checklist.length === 0) {
    const row = document.createElement('tr');
    row.innerHTML = '<td colspan="4">No checklist items defined.</td>';
    elements.checklistBody.appendChild(row);
    return;
  }

  project.checklist.forEach((item, index) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><input type="checkbox" data-index="${index}" class="checklist-checkbox" ${item.completed ? 'checked' : ''}></td>
      <td>${item.label}</td>
      <td><input type="date" data-index="${index}" class="checklist-date" value="${item.completionDate || ''}" /></td>
      <td><input type="text" data-index="${index}" class="checklist-notes" value="${item.notes || ''}" placeholder="Notes" /></td>
    `;
    elements.checklistBody.appendChild(row);
  });

  elements.checklistBody.querySelectorAll('.checklist-checkbox').forEach((checkbox) => {
    checkbox.addEventListener('change', (event) => {
      const project = state.projects.find((project) => project.id === state.selectedProjectId);
      const index = Number(event.target.dataset.index);
      if (project && project.checklist[index]) {
        project.checklist[index].completed = event.target.checked;
        saveState();
      }
    });
  });

  elements.checklistBody.querySelectorAll('.checklist-date').forEach((dateInput) => {
    dateInput.addEventListener('change', (event) => {
      const project = state.projects.find((project) => project.id === state.selectedProjectId);
      const index = Number(event.target.dataset.index);
      if (project && project.checklist[index]) {
        project.checklist[index].completionDate = event.target.value;
        saveState();
      }
    });
  });

  elements.checklistBody.querySelectorAll('.checklist-notes').forEach((textInput) => {
    textInput.addEventListener('blur', (event) => {
      const project = state.projects.find((project) => project.id === state.selectedProjectId);
      const index = Number(event.target.dataset.index);
      if (project && project.checklist[index]) {
        project.checklist[index].notes = event.target.value;
        saveState();
      }
    });
  });
}

function renderWeeklyCompliance(project) {
  // Only show weekly compliance section for Active projects or closed-confirmed projects where it is not applicable
  const section = elements.weeklyComplianceSection || document.getElementById('weekly-compliance-section');
  const portfolioCheck = elements.projectPortfolioCheck || document.getElementById('project-portfolio-check');
  const statusEmailCheck = elements.projectStatusEmailCheck || document.getElementById('project-status-email-check');

  if (!section || !portfolioCheck || !statusEmailCheck) return;

  const complianceList = section.querySelector('.compliance-list');
  let naMessage = section.querySelector('.compliance-not-applicable-message');
  if (!naMessage) {
    naMessage = document.createElement('p');
    naMessage.className = 'compliance-not-applicable-message hidden';
    section.appendChild(naMessage);
  }

  if (project.lifecycle === 'Active') {
    section.classList.remove('hidden');
    complianceList.classList.remove('hidden');
    naMessage.classList.add('hidden');
    portfolioCheck.checked = project.weeklyPortfolioUpdated || false;
    statusEmailCheck.checked = project.weeklyStatusEmailSent || false;
    portfolioCheck.disabled = false;
    statusEmailCheck.disabled = false;

    // Add event listeners only if not already done (using a data attribute to track this)
    if (!portfolioCheck.dataset.listenerAdded) {
      portfolioCheck.addEventListener('change', (event) => {
        const proj = state.projects.find((p) => p.id === state.selectedProjectId);
        if (proj) {
          proj.weeklyPortfolioUpdated = event.target.checked;
          saveState();
          renderDashboard();
          renderProjectReadyStatus(proj);
        }
      });
      portfolioCheck.dataset.listenerAdded = 'true';
    }

    if (!statusEmailCheck.dataset.listenerAdded) {
      statusEmailCheck.addEventListener('change', (event) => {
        const proj = state.projects.find((p) => p.id === state.selectedProjectId);
        if (proj) {
          proj.weeklyStatusEmailSent = event.target.checked;
          saveState();
          renderDashboard();
        }
      });
      statusEmailCheck.dataset.listenerAdded = 'true';
    }
  } else if (isProjectWeeklyComplianceNotApplicable(project)) {
    section.classList.remove('hidden');
    complianceList.classList.add('hidden');
    portfolioCheck.checked = false;
    statusEmailCheck.checked = false;
    portfolioCheck.disabled = true;
    statusEmailCheck.disabled = true;
    naMessage.textContent = 'Not applicable – Project Closed';
    naMessage.classList.remove('hidden');
  } else {
    section.classList.add('hidden');
    complianceList.classList.remove('hidden');
    naMessage.classList.add('hidden');
  }
}

function buildDetailSummary(project) {
  const targetText = project.targetDate ? `Target Go-Live: ${project.targetDate}. ` : '';
  const notesText = project.notes ? project.notes : 'No project notes have been added yet.';
  return `${targetText}${notesText}`;
}

function renderProjectEditForm(project) {
  if (!project) return;
  elements.editProjectName.value = project.name || '';
  elements.editProjectStatus.value = normalizeStatus(project.status);
  elements.editProjectLifecycle.value = project.lifecycle || 'Active';
  elements.editProjectPhase.value = project.phase || '';
  elements.editProjectApprovedHours.value = project.approvedHours || 0;
  elements.editProjectActualHours.value = project.actualHours || 0;
  elements.editProjectTargetDate.value = project.targetDate || '';
  elements.editProjectNotes.value = project.notes || '';
  const disabled = project.lifecycle !== 'Active';
  elements.editProjectApprovedHours.disabled = disabled;
  elements.editProjectActualHours.disabled = disabled;
  
  // Handle closure fields
  const isClosedOrCompleted = project.lifecycle === 'Completed' || project.lifecycle === 'Closed';
  if (isClosedOrCompleted) {
    elements.closureFields.classList.remove('hidden');
    elements.editClosureConfirmed.checked = project.closureConfirmed || false;
    elements.editCloseDate.value = project.closeDate || '';
    elements.editClosedBy.value = project.closedBy || '';
    elements.editClosureStatement.value = project.closureStatement || generateDefaultClosureStatement();
    updateClosureFieldsState(elements.editClosureConfirmed.checked);
  } else {
    elements.closureFields.classList.add('hidden');
    elements.editClosureConfirmed.checked = false;
    elements.editCloseDate.value = '';
    elements.editClosedBy.value = '';
    elements.editClosureStatement.value = '';
  }
}

function updateClosureFieldsState(isConfirmed) {
  elements.editCloseDate.disabled = !isConfirmed;
  elements.editClosedBy.disabled = !isConfirmed;
  elements.editClosureStatement.disabled = false;
  
  if (isConfirmed) {
    elements.editCloseDate.classList.add('locked-field');
    elements.editClosedBy.classList.add('locked-field');
  } else {
    elements.editCloseDate.classList.remove('locked-field');
    elements.editClosedBy.classList.remove('locked-field');
  }
  elements.editClosureStatement.classList.remove('locked-field');
}

function renderProjectClosureInfo(project) {
  const isClosedOrCompleted = project.lifecycle === 'Completed' || project.lifecycle === 'Closed';
  
  if (isClosedOrCompleted) {
    elements.projectClosureSection.classList.remove('hidden');
    elements.closureStatus.textContent = project.closureConfirmed ? 'Confirmed' : 'Pending';
    elements.closureCloseDate.textContent = project.closeDate ? formatDate(project.closeDate) : 'Not specified';
    elements.closureClosedBy.textContent = project.closedBy || 'Not specified';
    elements.closureStatement.textContent = project.closureStatement || 'No closure statement provided.';
  } else {
    elements.projectClosureSection.classList.add('hidden');
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function enterEditMode() {
  elements.projectEditForm.classList.remove('hidden');
  elements.detailSummaryPanel.classList.add('hidden');
  elements.editProjectButton.classList.add('hidden');
  elements.saveProjectButton.classList.remove('hidden');
  elements.cancelProjectButton.classList.remove('hidden');
}

function exitEditMode() {
  elements.projectEditForm.classList.add('hidden');
  elements.detailSummaryPanel.classList.remove('hidden');
  elements.editProjectButton.classList.remove('hidden');
  elements.saveProjectButton.classList.add('hidden');
  elements.cancelProjectButton.classList.add('hidden');
}

function saveProjectChanges(event) {
  if (event) event.preventDefault();
  const project = state.projects.find((project) => project.id === state.selectedProjectId);
  if (!project) return;

  project.name = elements.editProjectName.value.trim() || project.name;
  project.status = normalizeStatus(elements.editProjectStatus.value);
  project.lifecycle = elements.editProjectLifecycle.value;
  project.phase = elements.editProjectPhase.value.trim();
  project.approvedHours = Number(elements.editProjectApprovedHours.value) || 0;
  project.actualHours = Number(elements.editProjectActualHours.value) || 0;
  project.targetDate = elements.editProjectTargetDate.value.trim();
  project.notes = elements.editProjectNotes.value.trim();
  
  // Save closure data if applicable
  if (project.lifecycle === 'Completed' || project.lifecycle === 'Closed') {
    project.closureConfirmed = elements.editClosureConfirmed.checked;
    project.closeDate = elements.editCloseDate.value;
    project.closedBy = elements.editClosedBy.value.trim();
    project.closureStatement = elements.editClosureStatement.value.trim() || generateDefaultClosureStatement();
  }

  saveState();
  renderProjectsTable();
  renderDashboard();
  openProjectDetail(project.id);
}

function cancelProjectChanges() {
  const project = state.projects.find((project) => project.id === state.selectedProjectId);
  if (project) {
    renderProjectEditForm(project);
  }
  exitEditMode();
}

function submitTimeEntry(event) {
  event.preventDefault();
  const project = state.projects.find((project) => project.id === state.selectedProjectId);
  if (!project) return;

  const newEntry = {
    date: elements.entryDate.value,
    hours: Number(elements.entryHours.value),
    note: elements.entryNote.value.trim(),
  };

  if (!newEntry.date || newEntry.hours <= 0) return;
  project.timeEntries.push(newEntry);
  saveState();
  openProjectDetail(project.id);
  elements.timeEntryForm.reset();
}



function createConfetti() {
  const confettiContainer = document.createElement('div');
  confettiContainer.className = 'confetti-container';
  document.body.appendChild(confettiContainer);

  for (let i = 0; i < 100; i++) {
    const confetti = document.createElement('div');
    confetti.className = 'confetti';
    confetti.style.left = Math.random() * 100 + '%';
    confetti.style.delay = Math.random() * 0.5 + 's';
    confetti.style.duration = (Math.random() * 2 + 2) + 's';
    confetti.style.backgroundColor = ['#ec4899', '#f59e0b', '#16a34a', '#3b82f6', '#8b5cf6'][Math.floor(Math.random() * 5)];
    confettiContainer.appendChild(confetti);
  }

  setTimeout(() => {
    confettiContainer.remove();
  }, 3500);
}

function createDancingPigs() {
  const pigsContainer = document.createElement('div');
  pigsContainer.className = 'pigs-celebration';
  pigsContainer.innerHTML = `
    <div class="dancing-pig pig-1">🐷</div>
    <div class="dancing-pig pig-2">🐷</div>
    <div class="dancing-pig pig-3">🐷</div>
  `;
  document.body.appendChild(pigsContainer);

  setTimeout(() => {
    pigsContainer.remove();
  }, 4000);
}

function triggerCelebration() {
  createConfetti();
  createDancingPigs();
}

function renderComplianceMetrics() {
  const activeProjects = state.projects.filter((project) => project.lifecycle === 'Active');
  
  const portfolioCompleted = activeProjects.filter((project) => project.weeklyPortfolioUpdated === true).length;
  const emailCompleted = activeProjects.filter((project) => project.weeklyStatusEmailSent === true).length;
  const totalActive = activeProjects.length;
  
  elements.compliancePortfolioCount.textContent = `${portfolioCompleted} / ${totalActive}`;
  elements.complianceEmailCount.textContent = `${emailCompleted} / ${totalActive}`;

  // Trigger celebration when all weekly statuses and portfolio updates are complete
  if (totalActive > 0 && portfolioCompleted === totalActive && emailCompleted === totalActive) {
    triggerCelebration();
  }
}

function renderThursdayReadyIndicator() {
  const activeProjects = state.projects.filter((project) => project.lifecycle === 'Active');
  const notReadyProjects = activeProjects.filter((project) => {
    const readiness = evaluateProjectThursdayReady(project);
    return !readiness.ready;
  });
  const allReady = notReadyProjects.length === 0;

  if (activeProjects.length === 0) {
    elements.thursdayReadyIndicator.textContent = 'Thursday Ready: No active projects currently require weekly slide input.';
    return;
  }

  if (allReady) {
    elements.thursdayReadyIndicator.textContent = 'Thursday Ready: Yes — all active projects have required inputs.';
  } else {
    elements.thursdayReadyIndicator.textContent = `Thursday Ready: No — ${notReadyProjects.length} active project(s) are missing required weekly status inputs.`;
  }
}

function init() {
  loadState();
  renderDashboard();
  renderProjectsTable();
  showSection('dashboard');

  elements.navDashboard.addEventListener('click', () => showSection('dashboard'));
  elements.navProjects.addEventListener('click', () => showSection('projects'));
  elements.searchProjects.addEventListener('input', renderProjectsTable);
  elements.addProjectButton.addEventListener('click', addProject);
  elements.detailBack.addEventListener('click', () => showSection('projects'));
  elements.generateStatusButton.addEventListener('click', openProjectFocus);
  elements.focusBack.addEventListener('click', () => showSection('detail'));
  elements.focusGenerateStatusButton.addEventListener('click', () => {
    const project = state.projects.find((project) => project.id === state.selectedProjectId);
    if (project && attemptGenerateStatusForProject(project)) {
      const metrics = computeProjectMetrics(project);
      generateStatusSnapshot(project, metrics.actualHours, metrics.budgetRatio);
    }
  });
  elements.focusSaveSummaryButton.addEventListener('click', saveFocusSummary);
  elements.timeEntryForm.addEventListener('submit', submitTimeEntry);
  elements.editProjectButton.addEventListener('click', enterEditMode);
  elements.saveProjectButton.addEventListener('click', saveProjectChanges);
  elements.cancelProjectButton.addEventListener('click', cancelProjectChanges);
  elements.projectEditForm.addEventListener('submit', saveProjectChanges);
  elements.editProjectLifecycle.addEventListener('change', (event) => {
    const isClosedOrCompleted = event.target.value === 'Completed' || event.target.value === 'Closed';
    if (isClosedOrCompleted) {
      elements.closureFields.classList.remove('hidden');
      if (!elements.editClosureStatement.value.trim()) {
        elements.editClosureStatement.value = generateDefaultClosureStatement();
      }
    } else {
      elements.closureFields.classList.add('hidden');
      elements.editClosureConfirmed.checked = false;
      elements.editCloseDate.value = '';
      elements.editClosedBy.value = '';
      elements.editClosureStatement.value = '';
    }
    updateClosureFieldsState(elements.editClosureConfirmed.checked);
  });
  elements.editClosureConfirmed.addEventListener('change', (event) => {
    updateClosureFieldsState(event.target.checked);
  });
}

init();

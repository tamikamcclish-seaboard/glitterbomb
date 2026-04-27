import { useState, useCallback, useMemo } from 'react';
import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import AssessmentIcon from '@mui/icons-material/Assessment';
import { FilterPanel, DataGrid, ExportDropdown, EmptyState, LoadingSkeleton } from '../shared';
import { useProjects } from '../../api/hooks/useProjects';
import { useTasks } from '../../api/hooks/useTasks';
import {
  useReport,
  useExportReport,
  type ReportType,
  type ByResourceRow,
  type ByProjectRow,
  type UtilizationRow,
} from '../../api/hooks/useReports';
import type {
  ColumnDef,
  FilterConfig,
  ReportFilters,
  SortDirection,
  ExportFormat,
} from '../../types';

// ── Tab definitions ──

const REPORT_TABS: { label: string; type: ReportType }[] = [
  { label: 'By Resource', type: 'by-resource' },
  { label: 'By Project', type: 'by-project' },
  { label: 'Utilization', type: 'utilization' },
];

// ── FR-25: Hours >= 45 highlighted in red ──

const OVERTIME_THRESHOLD = 45;

function hoursRenderer(value: unknown) {
  const hours = value as number;
  return (
    <Box
      component="span"
      sx={{
        color: hours >= OVERTIME_THRESHOLD ? 'error.main' : 'text.primary',
        fontWeight: hours >= OVERTIME_THRESHOLD ? 700 : 400,
      }}
    >
      {hours.toFixed(1)}
    </Box>
  );
}

// ── Utilization % color coding ──

function utilizationRenderer(value: unknown) {
  const pct = value as number;
  let color: string;
  if (pct >= 80) color = 'success.main';
  else if (pct >= 60) color = 'warning.main';
  else color = 'error.main';

  return (
    <Box component="span" sx={{ color, fontWeight: 600 }}>
      {pct.toFixed(1)}%
    </Box>
  );
}

// ── Column definitions per tab ──

const BY_RESOURCE_COLUMNS: ColumnDef<Record<string, unknown>>[] = [
  { key: 'resourceName', label: 'Resource', sortable: true },
  { key: 'resourceType', label: 'Type', sortable: true, width: 80 },
  { key: 'role', label: 'Role', sortable: true, width: 100 },
  { key: 'managerName', label: 'Manager', sortable: true },
  { key: 'weekStartDate', label: 'Week', sortable: true, width: 110 },
  { key: 'projectName', label: 'Project', sortable: true },
  { key: 'taskName', label: 'Task', sortable: true },
  { key: 'category', label: 'Category', sortable: true, width: 120 },
  { key: 'totalHours', label: 'Hours', sortable: true, width: 80, render: hoursRenderer },
  { key: 'allocatedHours', label: 'Allocated', sortable: true, width: 90, render: (value) => {
      const hrs = value as number | null;
      return <Box component="span">{hrs != null ? hrs.toFixed(1) : '—'}</Box>;
    }
  },
  { key: 'actualHours', label: 'Actual (Project)', sortable: true, width: 110, render: hoursRenderer },
  { key: 'remainingHours', label: 'Remaining', sortable: true, width: 90, render: (value) => {
      const hrs = value as number | null;
      if (hrs == null) return <Box component="span">—</Box>;
      return (
        <Box component="span" sx={{ color: hrs < 0 ? 'error.main' : 'text.primary', fontWeight: hrs < 0 ? 700 : 400 }}>
          {hrs.toFixed(1)}
        </Box>
      );
    }
  },
  { key: 'status', label: 'Status', sortable: true, width: 100 },
];

const BY_PROJECT_COLUMNS: ColumnDef<Record<string, unknown>>[] = [
  { key: 'projectName', label: 'Project', sortable: true },
  { key: 'resourceName', label: 'Resource', sortable: true },
  { key: 'taskName', label: 'Task', sortable: true },
  { key: 'weekStartDate', label: 'Week', sortable: true, width: 110 },
  { key: 'totalHours', label: 'Hours', sortable: true, width: 80, render: hoursRenderer },
  { key: 'allocatedHours', label: 'Allocated', sortable: true, width: 90, render: (value) => {
      const hrs = value as number | null;
      return <Box component="span">{hrs != null ? hrs.toFixed(1) : '—'}</Box>;
    }
  },
  { key: 'actualHours', label: 'Actual (Project)', sortable: true, width: 110, render: hoursRenderer },
  { key: 'remainingHours', label: 'Remaining', sortable: true, width: 90, render: (value) => {
      const hrs = value as number | null;
      if (hrs == null) return <Box component="span">—</Box>;
      return (
        <Box component="span" sx={{ color: hrs < 0 ? 'error.main' : 'text.primary', fontWeight: hrs < 0 ? 700 : 400 }}>
          {hrs.toFixed(1)}
        </Box>
      );
    }
  },
  { key: 'resourceType', label: 'Type', sortable: true, width: 80 },
];

const UTILIZATION_COLUMNS: ColumnDef<Record<string, unknown>>[] = [
  { key: 'resourceName', label: 'Resource', sortable: true },
  { key: 'resourceType', label: 'Type', sortable: true, width: 80 },
  { key: 'role', label: 'Role', sortable: true, width: 100 },
  { key: 'totalHoursLogged', label: 'Hours Logged', sortable: true, width: 110, render: hoursRenderer },
  { key: 'standardHours', label: 'Standard Hours', sortable: true, width: 120 },
  { key: 'utilizationPercent', label: 'Utilization %', sortable: true, width: 110, render: utilizationRenderer },
  { key: 'weeksWithEntries', label: 'Weeks', sortable: true, width: 80 },
];

function getColumnsForTab(reportType: ReportType): ColumnDef<Record<string, unknown>>[] {
  switch (reportType) {
    case 'by-resource':
      return BY_RESOURCE_COLUMNS;
    case 'by-project':
      return BY_PROJECT_COLUMNS;
    case 'utilization':
      return UTILIZATION_COLUMNS;
  }
}

function getDefaultSort(reportType: ReportType): string {
  switch (reportType) {
    case 'by-resource':
      return 'resourceName';
    case 'by-project':
      return 'projectName';
    case 'utilization':
      return 'resourceName';
  }
}

// ── Filter config builders ──

function getFiltersForTab(
  reportType: ReportType,
  projectOptions: { value: string; label: string }[],
  taskOptions: { value: string; label: string }[],
): FilterConfig[] {
  const dateFilter: FilterConfig = {
    key: 'dateRange',
    label: 'Date',
    type: 'dateRange',
  };

  const resourceTypeFilter: FilterConfig = {
    key: 'resourceType',
    label: 'Resource Type',
    type: 'select',
    options: [
      { value: 'FTE', label: 'FTE' },
      { value: 'CNTR', label: 'Contractor' },
    ],
  };

  const roleFilter: FilterConfig = {
    key: 'role',
    label: 'Role',
    type: 'select',
    options: [
      { value: 'Resource', label: 'Resource' },
      { value: 'Manager', label: 'Manager' },
      { value: 'Admin', label: 'Admin' },
    ],
  };

  switch (reportType) {
    case 'by-resource':
      return [
        dateFilter,
        { key: 'resourceName', label: 'Resource Name', type: 'text' },
        resourceTypeFilter,
        roleFilter,
        { key: 'managerName', label: 'Manager', type: 'text' },
      ];
    case 'by-project':
      return [
        dateFilter,
        {
          key: 'projectId',
          label: 'Project',
          type: 'select',
          options: projectOptions,
        },
        {
          key: 'taskId',
          label: 'Task',
          type: 'select',
          options: taskOptions,
        },
      ];
    case 'utilization':
      return [
        dateFilter,
        resourceTypeFilter,
        roleFilter,
      ];
  }
}

// ── Build API filters from filter panel values ──

function buildApiFilters(
  reportType: ReportType,
  values: Record<string, unknown>,
): ReportFilters {
  const filters: ReportFilters = {};

  const dateRange = values.dateRange as { start: string; end: string } | undefined;
  if (dateRange?.start) filters.startDate = dateRange.start;
  if (dateRange?.end) filters.endDate = dateRange.end;

  switch (reportType) {
    case 'by-resource':
      if (values.resourceType) filters.resourceType = values.resourceType as 'FTE' | 'CNTR';
      if (values.role) filters.role = values.role as 'Resource' | 'Manager' | 'Admin';
      break;
    case 'by-project':
      if (values.projectId) filters.projectId = Number(values.projectId);
      if (values.taskId) filters.taskId = Number(values.taskId);
      break;
    case 'utilization':
      if (values.resourceType) filters.resourceType = values.resourceType as 'FTE' | 'CNTR';
      if (values.role) filters.role = values.role as 'Resource' | 'Manager' | 'Admin';
      break;
  }

  return filters;
}

// ── Row key function per report type ──

function getRowKey(reportType: ReportType): string {
  // Backend rows don't have an `id` field — compose a synthetic key rendered in DataGrid
  // We add a synthetic `_rowId` in the data mapping step
  switch (reportType) {
    case 'by-resource':
    case 'by-project':
    case 'utilization':
      return '_rowId';
  }
}

function addRowIds<T extends Record<string, unknown>>(rows: T[]): T[] {
  return rows.map((row, idx) => ({ ...row, _rowId: idx }));
}

// ── Main component ──

export function ReportsPage() {
  // Tab state
  const [tabIndex, setTabIndex] = useState(0);
  const reportType = REPORT_TABS[tabIndex]!.type;

  // Filter panel state - reset on tab change
  const [filterValues, setFilterValues] = useState<Record<string, unknown>>({});
  const [appliedFilters, setAppliedFilters] = useState<ReportFilters>({});

  // Sort state
  const [sortBy, setSortBy] = useState(getDefaultSort(reportType));
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Options for select filters
  const { data: projects } = useProjects();
  const { data: tasks } = useTasks();

  const projectOptions = useMemo(
    () => projects.filter((p) => p.isActive).map((p) => ({ value: String(p.id), label: p.name })),
    [projects],
  );

  const taskOptions = useMemo(
    () => tasks.filter((t) => t.isActive).map((t) => ({ value: String(t.id), label: t.name })),
    [tasks],
  );

  // Data fetching
  const { data: reportData, isLoading, error, refetch } = useReport<
    ByResourceRow | ByProjectRow | UtilizationRow
  >({
    reportType,
    filters: appliedFilters,
    sortBy,
    sortDirection,
    page,
    pageSize,
  });

  // Export
  const { exportReport, isExporting, error: exportError } = useExportReport();

  // ── Event handlers ──

  const handleTabChange = useCallback((_: React.SyntheticEvent, newIndex: number) => {
    setTabIndex(newIndex);
    setFilterValues({});
    setAppliedFilters({});
    setSortBy(getDefaultSort(REPORT_TABS[newIndex]!.type));
    setSortDirection('asc');
    setPage(1);
  }, []);

  const handleFilterChange = useCallback((key: string, value: unknown) => {
    setFilterValues((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleApplyFilters = useCallback(() => {
    setAppliedFilters(buildApiFilters(reportType, filterValues));
    setPage(1);
  }, [reportType, filterValues]);

  const handleClearFilters = useCallback(() => {
    setFilterValues({});
    setAppliedFilters({});
    setPage(1);
  }, []);

  const handleSortChange = useCallback((key: string, direction: SortDirection) => {
    setSortBy(key);
    setSortDirection(direction);
    setPage(1);
  }, []);

  const handleExport = useCallback(
    (format: ExportFormat) => {
      exportReport(format, reportType, appliedFilters);
    },
    [exportReport, reportType, appliedFilters],
  );

  // ── Derived values ──

  const columns = getColumnsForTab(reportType);
  const filterConfigs = getFiltersForTab(reportType, projectOptions, taskOptions);
  const rows = useMemo(
    () => addRowIds((reportData?.items ?? []) as unknown as Record<string, unknown>[]),
    [reportData],
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {/* Header row */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="h1" component="h1">
          Reports
        </Typography>
        <ExportDropdown
          onExport={handleExport}
          disabled={isLoading || !reportData?.items.length}
          loading={isExporting}
        />
      </Box>

      {/* Tab bar */}
      <Tabs
        value={tabIndex}
        onChange={handleTabChange}
        aria-label="Report type tabs"
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        {REPORT_TABS.map((tab) => (
          <Tab key={tab.type} label={tab.label} />
        ))}
      </Tabs>

      {/* Filters */}
      <FilterPanel
        filters={filterConfigs}
        values={filterValues}
        onChange={handleFilterChange}
        onApply={handleApplyFilters}
        onClear={handleClearFilters}
      />

      {/* Error states */}
      {error && (
        <Alert severity="error" onClose={refetch}>
          {error}
        </Alert>
      )}
      {exportError && (
        <Alert severity="error">
          Export failed: {exportError}
        </Alert>
      )}

      {/* Loading */}
      {isLoading && <LoadingSkeleton variant="table" count={pageSize} />}

      {/* Empty state */}
      {!isLoading && !error && rows.length === 0 && (
        <EmptyState
          icon={<AssessmentIcon sx={{ fontSize: 48 }} />}
          title="No report data"
          description="Try adjusting your filters or selecting a different date range."
        />
      )}

      {/* Data grid */}
      {!isLoading && rows.length > 0 && (
        <DataGrid
          columns={columns}
          data={rows}
          totalCount={reportData?.totalCount ?? 0}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          sortBy={sortBy}
          sortDirection={sortDirection}
          onSortChange={handleSortChange}
          rowKey={getRowKey(reportType)}
          loading={false}
        />
      )}
    </Box>
  );
}

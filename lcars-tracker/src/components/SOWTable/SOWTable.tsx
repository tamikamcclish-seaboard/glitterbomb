import React, { useMemo, useState } from 'react';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import type { SOWRecord } from '../../types';
import { computeRollup } from '../../utils/sowFinancials';
import styles from './SOWTable.module.css';

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

/** Alias for display. */
export type SOWTableRow = SOWRecord;

type FilterKey = 'pendingSow' | 'arPending' | 'invoiceBlocked' | 'overbilled';

interface FilterChip {
  key: FilterKey;
  label: string;
  predicate: (row: SOWTableRow) => boolean;
}

// ─────────────────────────────────────────────────────────────
// Filter chip definitions
// ─────────────────────────────────────────────────────────────

const FILTER_CHIPS: FilterChip[] = [
  {
    key: 'pendingSow',
    label: 'Pending SOW',
    predicate: (row) => row.sowStatus === 'Requested',
  },
  {
    key: 'arPending',
    label: 'AR Pending',
    predicate: (row) => {
      const rollup = computeRollup(row);
      return rollup.arRequired && row.arStatus !== 'Approved';
    },
  },
  {
    key: 'invoiceBlocked',
    label: 'Invoice Blocked',
    predicate: (row) => {
      const rollup = computeRollup(row);
      return row.invoices.length > 0 && rollup.arRequired && row.arStatus !== 'Approved';
    },
  },
  {
    key: 'overbilled',
    label: 'Overbilled',
    predicate: (row) => {
      const rollup = computeRollup(row);
      return row.sowAmount !== undefined && rollup.totalInvoiced > row.sowAmount;
    },
  },
];

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

const USD = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
});

function formatAmount(value: number): string {
  return USD.format(value);
}

function formatStatus(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

type BooleanCellProps = { value: boolean; trueLabel?: string; falseLabel?: string };

function BooleanCell({ value, trueLabel = 'Yes', falseLabel = 'No' }: BooleanCellProps) {
  return (
    <span className={value ? styles.boolTrue : styles.boolFalse}>
      {value ? (
        <CheckCircleOutlineIcon fontSize="small" aria-hidden="true" />
      ) : (
        <RemoveCircleOutlineIcon fontSize="small" aria-hidden="true" />
      )}
      <span className={styles.boolLabel}>{value ? trueLabel : falseLabel}</span>
    </span>
  );
}

function FlagsCell({ flags }: { flags: string[] }) {
  if (flags.length === 0) return <span className={styles.noFlags}>—</span>;
  return (
    <ul className={styles.flagList} aria-label="Active flags">
      {flags.map((flag) => {
        const isError = flag.startsWith('[ERROR]');
        const isWarning = flag.startsWith('[WARNING]');
        const label = flag.replace(/^\[(INFO|WARNING|ERROR)\] /, '');
        return (
          <li key={flag} className={styles.flagItem}>
            {isError ? (
              <ErrorOutlineIcon
                fontSize="small"
                className={styles.iconError}
                aria-label="Error"
              />
            ) : isWarning ? (
              <WarningAmberIcon
                fontSize="small"
                className={styles.iconWarning}
                aria-label="Warning"
              />
            ) : null}
            <span>{label}</span>
          </li>
        );
      })}
    </ul>
  );
}

// ─────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────

export interface SOWTableProps {
  rows: SOWTableRow[];
}

export function SOWTable({ rows }: SOWTableProps) {
  const [activeFilters, setActiveFilters] = useState<Set<FilterKey>>(new Set());

  const toggleFilter = (key: FilterKey) => {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const enriched = useMemo(
    () => rows.map((row) => ({ row, rollup: computeRollup(row) })),
    [rows],
  );

  const filtered = useMemo(() => {
    if (activeFilters.size === 0) return enriched;
    const activeChips = FILTER_CHIPS.filter((c) => activeFilters.has(c.key));
    return enriched.filter(({ row }) =>
      activeChips.every((chip) => chip.predicate(row)),
    );
  }, [enriched, activeFilters]);

  const chipCounts = useMemo(() => {
    const counts: Record<FilterKey, number> = {
      pendingSow: 0,
      arPending: 0,
      invoiceBlocked: 0,
      overbilled: 0,
    };
    for (const chip of FILTER_CHIPS) {
      counts[chip.key] = rows.filter(chip.predicate).length;
    }
    return counts;
  }, [rows]);

  return (
    <section className={styles.root} aria-label="Statement of Work records">
      {/* ── Header ── */}
      <div className={styles.header}>
        <Typography variant="h6" component="h2" className={styles.title}>
          Statements of Work
        </Typography>
        <Typography variant="body2" className={styles.rowCount}>
          {filtered.length} of {rows.length} record{rows.length !== 1 ? 's' : ''}
        </Typography>
      </div>

      {/* ── Filter chips ── */}
      <div className={styles.chipBar} role="group" aria-label="Filter rows">
        {FILTER_CHIPS.map((chip) => {
          const active = activeFilters.has(chip.key);
          return (
            <Chip
              key={chip.key}
              label={`${chip.label}${chipCounts[chip.key] > 0 ? ` (${chipCounts[chip.key]})` : ''}`}
              clickable
              onClick={() => toggleFilter(chip.key)}
              variant={active ? 'filled' : 'outlined'}
              color={active ? 'primary' : 'default'}
              className={styles.chip}
              aria-pressed={active}
            />
          );
        })}
        {activeFilters.size > 0 && (
          <Chip
            label="Clear filters"
            clickable
            onClick={() => setActiveFilters(new Set())}
            variant="outlined"
            className={styles.clearChip}
            aria-label="Clear all filters"
          />
        )}
      </div>

      {/* ── Table ── */}
      <TableContainer className={styles.tableContainer}>
        <Table size="small" aria-label="SOW list">
          <TableHead>
            <TableRow className={styles.headRow}>
              <TableCell className={styles.th}>Project</TableCell>
              <TableCell className={styles.th}>Vendor</TableCell>
              <TableCell className={styles.th}>SOW Status</TableCell>
              <TableCell className={styles.th} align="right">SOW Amount</TableCell>
              <TableCell className={styles.th} align="center">AR Required</TableCell>
              <TableCell className={styles.th}>AR Status</TableCell>
              <TableCell className={styles.th} align="right">Total Invoiced</TableCell>
              <TableCell className={styles.th} align="right">Remaining Balance</TableCell>
              <TableCell className={styles.th} align="center">Final Invoice</TableCell>
              <TableCell className={styles.th}>Flags</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className={styles.emptyCell}>
                  No records match the selected filters.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map(({ row, rollup }) => {
                const hasFinalInvoice = rollup.finalInvoiceReceived;
                const remainingClass =
                  rollup.totalInvoiced > (row.sowAmount || 0)
                    ? styles.amountError
                    : rollup.remainingBalance === 0
                    ? styles.amountSuccess
                    : styles.amountDefault;

                return (
                  <TableRow key={row.id} className={styles.bodyRow} hover>
                    {/* Project */}
                    <TableCell className={styles.td}>
                      <span className={styles.primaryText}>{row.projectName}</span>
                    </TableCell>

                    {/* Vendor */}
                    <TableCell className={styles.td}>{row.vendorName}</TableCell>

                    {/* SOW Status */}
                    <TableCell className={styles.td}>
                      <span className={`${styles.statusBadge} ${styles[`status_${row.sowStatus.toLowerCase()}`]}`}>
                        {row.sowStatus}
                      </span>
                    </TableCell>

                    {/* SOW Amount */}
                    <TableCell className={styles.td} align="right">
                      {row.sowAmount ? formatAmount(row.sowAmount) : '—'}
                    </TableCell>

                    {/* AR Required */}
                    <TableCell className={styles.td} align="center">
                      <BooleanCell value={rollup.arRequired} />
                    </TableCell>

                    {/* AR Status */}
                    <TableCell className={styles.td}>
                      {row.arStatus !== 'N/A' ? (
                        <Tooltip title={row.arNotes ?? ''} arrow>
                          <span
                            className={`${styles.statusBadge} ${
                              styles[`ar_${row.arStatus.toLowerCase().replace(/ /g, '_')}`]
                            }`}
                          >
                            {row.arStatus}
                          </span>
                        </Tooltip>
                      ) : (
                        <span className={styles.dimText}>—</span>
                      )}
                    </TableCell>

                    {/* Total Invoiced */}
                    <TableCell className={styles.td} align="right">
                      {formatAmount(rollup.totalInvoiced)}
                    </TableCell>

                    {/* Remaining Balance */}
                    <TableCell className={`${styles.td} ${remainingClass}`} align="right">
                      {rollup.remainingBalance !== null
                        ? formatAmount(rollup.remainingBalance)
                        : '—'}
                    </TableCell>

                    {/* Final Invoice Received */}
                    <TableCell className={styles.td} align="center">
                      <BooleanCell
                        value={hasFinalInvoice}
                        trueLabel="Received"
                        falseLabel="Pending"
                      />
                    </TableCell>

                    {/* Flags */}
                    <TableCell className={styles.td}>
                      <FlagsCell flags={rollup.flags} />
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </section>
  );
}

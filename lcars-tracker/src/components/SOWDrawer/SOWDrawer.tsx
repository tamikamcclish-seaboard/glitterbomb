import React, { useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CloseIcon from '@mui/icons-material/Close';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import StarIcon from '@mui/icons-material/Star';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import type { Invoice, SOWRecord } from '../../types';
import { computeRollup } from '../../utils/sowFinancials';
import { InvoiceForm, type InvoiceFormPayload } from './InvoiceForm';
import styles from './SOWDrawer.module.css';

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface SOWDrawerProps {
  record: SOWRecord | null;
  open: boolean;
  onClose: () => void;
  onSaveInvoice: (recordId: string, invoice: Invoice) => void;
  onDeleteInvoice?: (recordId: string, invoiceId: string) => void;
}

type FormMode = { kind: 'closed' } | { kind: 'add' } | { kind: 'edit'; invoice: Invoice };

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

const USD = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
});
const fmt = (n: number) => USD.format(n);

const DATE_FMT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});
function fmtDate(iso: string): string {
  if (!iso) return '—';
  return DATE_FMT.format(new Date(iso + 'T00:00:00Z'));
}

function formatStatus(s: string): string {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function clamp(v: number, min: number, max: number) {
  return Math.min(Math.max(v, min), max);
}

function FlagAlert({ flag }: { flag: string }) {
  const isError = flag.startsWith('[ERROR]');
  const isWarning = flag.startsWith('[WARNING]');
  const label = flag.replace(/^\[(INFO|WARNING|ERROR)\] /, '');
  const severity = isError ? 'error' : isWarning ? 'warning' : 'info';
  return (
    <Alert severity={severity} icon={false} className={styles.flagAlert}>
      <span className={styles.flagAlertInner}>
        {isError ? (
          <ErrorOutlineIcon fontSize="small" className={styles[`icon_${severity}`]} aria-hidden />
        ) : isWarning ? (
          <WarningAmberIcon fontSize="small" className={styles[`icon_${severity}`]} aria-hidden />
        ) : (
          <InfoOutlinedIcon fontSize="small" className={styles[`icon_${severity}`]} aria-hidden />
        )}
        {label}
      </span>
    </Alert>
  );
}

function StatCard({
  label,
  value,
  variant = 'default',
}: {
  label: string;
  value: string;
  variant?: 'default' | 'success' | 'error' | 'primary';
}) {
  return (
    <div className={`${styles.statCard} ${styles[`statCard_${variant}`]}`}>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue}>{value}</span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────

export function SOWDrawer({
  record,
  open,
  onClose,
  onSaveInvoice,
  onDeleteInvoice,
}: SOWDrawerProps) {
  const [formMode, setFormMode] = useState<FormMode>({ kind: 'closed' });

  const rollup = useMemo(() => (record ? computeRollup(record) : null), [record]);

  const billedPct = useMemo(() => {
    if (!rollup || !record?.sowAmount) return 0;
    return clamp((rollup.totalInvoiced / record.sowAmount) * 100, 0, 100);
  }, [rollup, record?.sowAmount]);

  const handleDrawerClose = () => {
    setFormMode({ kind: 'closed' });
    onClose();
  };

  const handleSave = (invoice: Invoice) => {
    if (!record) return;
    onSaveInvoice(record.id, invoice);
    setFormMode({ kind: 'closed' });
  };

  if (!record || !rollup) return null;

  const sortedInvoices = [...record.invoices].sort(
    (a, b) => (a.invoiceDate < b.invoiceDate ? -1 : 1),
  );

  const remainingVariant: 'success' | 'error' | 'default' =
    rollup.totalInvoiced > (record.sowAmount || 0) ? 'error' : rollup.remainingBalance === 0 ? 'success' : 'default';

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={handleDrawerClose}
      PaperProps={{ className: styles.drawerPaper }}
      aria-label={`SOW detail — ${record.id}`}
    >
      {/* ── Gradient header ─────────────────────────────────── */}
      <div className={styles.drawerHeader}>
        <div className={styles.headerContent}>
          <div className={styles.headerMeta}>
            <span className={`${styles.statusPill} ${styles[`sowStatus_${record.sowStatus.toLowerCase()}`]}`}>
              {record.sowStatus}
            </span>
            {record.arStatus !== 'N/A' && (
              <span className={`${styles.statusPill} ${styles[`arStatus_${record.arStatus.toLowerCase().replace(/ /g, '_')}`]}`}>
                AR: {record.arStatus}
              </span>
            )}
          </div>
          <Typography className={styles.sowNumber}>SOW {record.id}</Typography>
          <Typography className={styles.vendorName}>{record.vendorName}</Typography>
          {record.projectName && (
            <Typography className={styles.projectName}>
              {record.projectName}
            </Typography>
          )}
          <div className={styles.headerDates}>
            {record.sowRequestedDate && (
              <span className={styles.dateBadge}>
                Requested {fmtDate(record.sowRequestedDate)}
              </span>
            )}
            {record.targetSowDueDate && (
              <span className={styles.dateBadge}>
                Target due {fmtDate(record.targetSowDueDate)}
              </span>
            )}
          </div>
        </div>
        <IconButton
          onClick={handleDrawerClose}
          className={styles.closeBtn}
          aria-label="Close detail drawer"
          size="small"
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </div>

      {/* ── Scrollable content ──────────────────────────────── */}
      <div className={styles.drawerBody}>

        {/* ── Totals cards ──────────────────────────────────── */}
        <section className={styles.section} aria-label="Financial summary">
          <Typography className={styles.sectionLabel}>Financial Summary</Typography>
          <div className={styles.statGrid}>
            <StatCard label="SOW Amount" value={record.sowAmount ? fmt(record.sowAmount) : '—'} variant="primary" />
            <StatCard label="Total Invoiced" value={fmt(rollup.totalInvoiced)} />
            <StatCard
              label="Remaining Balance"
              value={rollup.remainingBalance !== null ? fmt(rollup.remainingBalance) : '—'}
              variant={remainingVariant}
            />
            <StatCard
              label="AR Status"
              value={record.arStatus}
              variant={record.arStatus === 'Approved' ? 'success' : 'default'}
            />
          </div>

          {/* Progress bar */}
          <div className={styles.progressWrap}>
            <div className={styles.progressLabels}>
              <span className={styles.progressCaption}>
                {billedPct.toFixed(0)}% invoiced
              </span>
              <span className={styles.progressCaption}>
                {record.sowAmount ? fmt(record.sowAmount) : '—'}
              </span>
            </div>
            <LinearProgress
              variant="determinate"
              value={billedPct}
              className={`${styles.progress} ${rollup.totalInvoiced > (record.sowAmount || 0) ? styles.progressError : ''}`}
              aria-label={`${billedPct.toFixed(0)}% of SOW amount invoiced`}
            />
          </div>
        </section>

        <Divider className={styles.divider} />

        {/* ── Flags ─────────────────────────────────────────── */}
        {rollup.flags.length > 0 && (
          <>
            <section className={styles.section} aria-label="Active flags">
              <Typography className={styles.sectionLabel}>Active Flags</Typography>
              <div className={styles.flagsList}>
                {rollup.flags.map((flag) => (
                  <FlagAlert key={flag} flag={flag} />
                ))}
              </div>
            </section>
            <Divider className={styles.divider} />
          </>
        )}

        {/* ── Invoice history ───────────────────────────────── */}
        <section className={styles.section} aria-label="Invoice history">
          <div className={styles.sectionHeader}>
            <Typography className={styles.sectionLabel}>
              Invoice History
              <span className={styles.countBadge}>{record.invoices.length}</span>
            </Typography>
            {formMode.kind === 'closed' && (
              <Button
                size="small"
                variant="outlined"
                startIcon={<AddCircleOutlineIcon />}
                onClick={() => setFormMode({ kind: 'add' })}
                className={styles.addBtn}
                aria-label="Add a new invoice"
              >
                Add Invoice
              </Button>
            )}
          </div>

          {/* Invoice table */}
          {sortedInvoices.length === 0 ? (
            <div className={styles.emptyState}>
              <RemoveCircleOutlineIcon className={styles.emptyIcon} />
              <Typography className={styles.emptyText}>No invoices on record.</Typography>
            </div>
          ) : (
            <TableContainer className={styles.invoiceTable}>
              <Table size="small" aria-label="Invoice history">
                <TableHead>
                  <TableRow className={styles.invoiceHeadRow}>
                    <TableCell className={styles.invTh}>Invoice #</TableCell>
                    <TableCell className={styles.invTh}>Period</TableCell>
                    <TableCell className={styles.invTh}>Date</TableCell>
                    <TableCell className={styles.invTh}>Due</TableCell>
                    <TableCell className={styles.invTh} align="right">Amount</TableCell>
                    <TableCell className={styles.invTh} align="center">Status</TableCell>
                    <TableCell className={styles.invTh} align="center">Final</TableCell>
                    <TableCell className={styles.invTh} align="center" aria-label="Actions" />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {sortedInvoices.map((inv) => {
                    const isVoided = inv.status === 'voided';
                    const isEditing =
                      formMode.kind === 'edit' && formMode.invoice.id === inv.id;
                    return (
                      <React.Fragment key={inv.id}>
                        <TableRow
                          className={`${styles.invRow} ${isVoided ? styles.invRowVoided : ''} ${
                            isEditing ? styles.invRowEditing : ''
                          }`}
                          hover={!isEditing}
                        >
                          <TableCell className={styles.invTd}>
                            <span className={styles.invNumber}>{inv.invoiceNumber}</span>
                          </TableCell>
                          <TableCell className={styles.invTd}>
                            {inv.invoicePeriod ?? '—'}
                          </TableCell>
                          <TableCell className={styles.invTd}>
                            {fmtDate(inv.invoiceDate)}
                          </TableCell>
                          <TableCell className={styles.invTd}>
                            {inv.invoiceDate ? fmtDate(inv.invoiceDate) : '—'}
                          </TableCell>
                          <TableCell className={styles.invTd} align="right">
                            <span className={isVoided ? styles.amountVoided : styles.amountActive}>
                              {fmt(inv.amount)}
                            </span>
                          </TableCell>
                          <TableCell className={styles.invTd} align="center">
                            <span className={`${styles.invStatus} ${styles[`invStatus_${inv.status.toLowerCase().replace(/ /g, '_')}`]}`}>
                              {inv.status}
                            </span>
                          </TableCell>
                          <TableCell className={styles.invTd} align="center">
                            {inv.isFinal ? (
                              <Tooltip title="Final invoice" arrow>
                                <StarIcon className={styles.finalIcon} fontSize="small" />
                              </Tooltip>
                            ) : (
                              <StarBorderIcon className={styles.noFinalIcon} fontSize="small" />
                            )}
                          </TableCell>
                          <TableCell className={styles.invTd} align="center">
                            <div className={styles.rowActions}>
                              <Tooltip title="Edit invoice" arrow>
                                <IconButton
                                  size="small"
                                  className={styles.editBtn}
                                  onClick={() => setFormMode({ kind: 'edit', invoice: inv })}
                                  aria-label={`Edit invoice ${inv.invoiceNumber}`}
                                >
                                  <EditOutlinedIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              {onDeleteInvoice && (
                                <Tooltip title="Delete invoice" arrow>
                                  <IconButton
                                    size="small"
                                    className={styles.deleteBtn}
                                    onClick={() => onDeleteInvoice(record.id, inv.id)}
                                    aria-label={`Delete invoice ${inv.invoiceNumber}`}
                                  >
                                    <CloseIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>

                        {/* Inline edit form */}
                        {isEditing && (
                          <TableRow className={styles.formRow}>
                            <TableCell colSpan={8} className={styles.formCell}>
                              <InvoiceForm
                                recordId={record.id}
                                initial={inv}
                                blocked={record.invoices.length > 0 && rollup.arRequired && record.arStatus !== 'Approved'}
                                onSubmit={handleSave}
                                onCancel={() => setFormMode({ kind: 'closed' })}
                              />
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {/* Add invoice form — shown below the table */}
          {formMode.kind === 'add' && (
            <div className={styles.addFormWrap}>
              <InvoiceForm
                recordId={record.id}
                initial={null}
                blocked={record.invoices.length > 0 && rollup.arRequired && record.arStatus !== 'Approved'}
                onSubmit={handleSave}
                onCancel={() => setFormMode({ kind: 'closed' })}
              />
            </div>
          )}
        </section>

        {/* ── SOW totals footer ─────────────────────────────── */}
        <Divider className={styles.divider} />
        <div className={styles.totalsFooter}>
          <div className={styles.totalRow}>
            <span className={styles.totalLabel}>SOW Amount</span>
            <span className={styles.totalValue}>{record.sowAmount ? fmt(record.sowAmount) : '—'}</span>
          </div>
          <div className={styles.totalRow}>
            <span className={styles.totalLabel}>Total Invoiced</span>
            <span className={styles.totalValue}>{fmt(rollup.totalInvoiced)}</span>
          </div>
          <Divider className={styles.miniDivider} />
          <div className={styles.totalRow}>
            <span className={styles.totalLabelBold}>Remaining Balance</span>
            <span className={`${styles.totalValueBold} ${
              rollup.totalInvoiced > (record.sowAmount || 0)
                ? styles.totalError
                : rollup.remainingBalance === 0
                ? styles.totalSuccess
                : ''
            }`}>
              {rollup.remainingBalance !== null ? fmt(rollup.remainingBalance) : '—'}
              {rollup.totalInvoiced > (record.sowAmount || 0) && (
                <Tooltip title="Total invoiced exceeds SOW amount" arrow>
                  <WarningAmberIcon
                    fontSize="small"
                    className={styles.overbilledIcon}
                    aria-label="Overbilled"
                  />
                </Tooltip>
              )}
              {financials.financiallyComplete && !financials.missingFinalInvoice && (
                <CheckCircleOutlineIcon
                  fontSize="small"
                  className={styles.completeIcon}
                  aria-label="Financially complete"
                />
              )}
            </span>
          </div>
        </div>

      </div>{/* /drawerBody */}
    </Drawer>
  );
}

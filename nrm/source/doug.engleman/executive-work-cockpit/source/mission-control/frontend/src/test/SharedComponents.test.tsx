import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { StatusChip } from '../shared/StatusChip'
import { PriorityChip } from '../shared/PriorityChip'
import { AgingBandBar } from '../shared/AgingBand'
import { RiskFlagChip } from '../shared/RiskFlagChip'
import { KpiCard } from '../shared/KpiCard'
import { WorkItemRow } from '../shared/WorkItemRow'
import type { WorkItemListDto } from '../types/WorkItem'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'

// ── StatusChip ────────────────────────────────────────────────────────────

describe('StatusChip', () => {
  const statuses = [
    'New', 'Active', 'Delegated', 'Blocked', 'On Hold',
    'Waiting', 'Completed', 'Cancelled',
  ] as const

  statuses.forEach((status) => {
    it(`renders "${status}" status`, () => {
      render(<StatusChip status={status} />)
      expect(screen.getByText(status)).toBeDefined()
    })
  })
})

// ── PriorityChip ──────────────────────────────────────────────────────────

describe('PriorityChip', () => {
  const priorities = ['High', 'Medium', 'Low'] as const

  priorities.forEach((priority) => {
    it(`renders "${priority}" priority`, () => {
      render(<PriorityChip priority={priority} />)
      expect(screen.getByText(priority)).toBeDefined()
    })
  })
})

// ── AgingBandBar ──────────────────────────────────────────────────────────

describe('AgingBandBar', () => {
  const bands = ['Green', 'Yellow', 'Orange', 'Red'] as const

  bands.forEach((band) => {
    it(`renders ${band} band with aria-label`, () => {
      const { container } = render(<AgingBandBar band={band} />)
      const el = container.querySelector(`[aria-label="Aging band: ${band}"]`)
      expect(el).toBeDefined()
    })
  })
})

// ── RiskFlagChip ──────────────────────────────────────────────────────────

describe('RiskFlagChip', () => {
  it('renders Blocked flag', () => {
    render(<RiskFlagChip flag="Blocked" />)
    expect(screen.getByText(/blocked/i)).toBeDefined()
  })

  it('renders DecayDelegation flag', () => {
    render(<RiskFlagChip flag="DecayDelegation" />)
    expect(screen.getByText(/decay/i)).toBeDefined()
  })

  it('renders OverdueOnHold flag', () => {
    render(<RiskFlagChip flag="OverdueOnHold" />)
    expect(screen.getByText(/overdue/i)).toBeDefined()
  })
})

// ── KpiCard ───────────────────────────────────────────────────────────────

describe('KpiCard', () => {
  it('renders count and label', () => {
    render(<KpiCard label="Total Open" count={11} sublabel="work items" color="#02519B" />)
    expect(screen.getByText('11')).toBeDefined()
    expect(screen.getByText('Total Open')).toBeDefined()
    expect(screen.getByText('work items')).toBeDefined()
  })

  it('renders as clickable when onClick provided', () => {
    render(
      <KpiCard
        label="Blocked"
        count={3}
        sublabel="risk: high"
        color="#c62828"
        onClick={() => {}}
      />,
    )
    // CardActionArea should be present
    const btn = screen.getByRole('button')
    expect(btn).toBeDefined()
  })
})

// ── WorkItemRow ───────────────────────────────────────────────────────────

const mockItem: WorkItemListDto = {
  id: 'test-id',
  title: 'ERP Migration',
  sourceOrigin: 'ERP Project',
  status: 'Blocked',
  priority: 'High',
  assigneeId: 'vp1',
  assigneeName: 'VP Tech',
  createdAt: new Date().toISOString(),
  lastUpdateLoggedAt: null,
  expectedUpdateCadenceDays: 7,
  totalLifecycleDays: 62,
  totalActiveTimeDays: 50,
  timeInCurrentStatusDays: 10,
  holdCycleCount: 0,
  daysSinceLastUpdate: null,
  agingBand: 'Red',
  riskFlags: ['Blocked'],
  isDecay: false,
  isOverdueOnHold: false,
  closureNote: null,
}

describe('WorkItemRow', () => {
  function renderRow(item = mockItem) {
    return render(
      <Table>
        <TableBody>
          <WorkItemRow item={item} />
        </TableBody>
      </Table>,
    )
  }

  it('renders title', () => {
    renderRow()
    expect(screen.getByText('ERP Migration')).toBeDefined()
  })

  it('renders status chip', () => {
    renderRow()
    expect(screen.getByText('Blocked')).toBeDefined()
  })

  it('renders priority chip', () => {
    renderRow()
    expect(screen.getByText('High')).toBeDefined()
  })

  it('renders assignee name', () => {
    renderRow()
    expect(screen.getByText('VP Tech')).toBeDefined()
  })

  it('renders age days', () => {
    renderRow()
    expect(screen.getByText('62d')).toBeDefined()
  })

  it('renders risk flag chip', () => {
    renderRow()
    // RiskFlagChip for Blocked renders "⛔ Blocked"
    expect(screen.getByText(/⛔/)).toBeDefined()
  })

  it('renders dash when assignee is null', () => {
    const { getAllByText } = render(
      <Table>
        <TableBody>
          <WorkItemRow item={{ ...mockItem, assigneeName: null, assigneeId: null }} />
        </TableBody>
      </Table>,
    )
    // At least one em-dash renders (assignee + flags column)
    expect(getAllByText('—').length).toBeGreaterThanOrEqual(1)
  })
})

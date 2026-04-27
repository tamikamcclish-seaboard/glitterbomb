import Stack from '@mui/material/Stack'
import { KpiCard } from './KpiCard'
import type { WorkItemListDto } from '../types/WorkItem'

interface KpiStripProps {
  items: WorkItemListDto[]
  onBlockedClick?: () => void
}

export function KpiStrip({ items, onBlockedClick }: KpiStripProps) {
  const open    = items.length
  const blocked = items.filter((i) => i.riskFlags.includes('Blocked')).length
  const decay   = items.filter((i) => i.riskFlags.includes('DecayDelegation')).length
  const overdue = items.filter((i) => i.riskFlags.includes('OverdueOnHold')).length
  const highPri = items.filter((i) => i.priority === 'High').length

  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{ flexWrap: 'wrap', gap: 1.5, mb: 3 }}
      role="region"
      aria-label="Risk summary"
    >
      <KpiCard
        label="Total Open"
        count={open}
        sublabel="work items"
        color="#02519B"
      />
      <KpiCard
        label="Blocked"
        count={blocked}
        sublabel="risk: high"
        color="#c62828"
        onClick={onBlockedClick}
      />
      <KpiCard
        label="Decay"
        count={decay}
        sublabel="delegations"
        color="#e65100"
      />
      <KpiCard
        label="Overdue Hold"
        count={overdue}
        sublabel="> 14 days"
        color="#6a1b9a"
      />
      <KpiCard
        label="High Priority"
        count={highPri}
        sublabel="items"
        color="#311b92"
      />
    </Stack>
  )
}

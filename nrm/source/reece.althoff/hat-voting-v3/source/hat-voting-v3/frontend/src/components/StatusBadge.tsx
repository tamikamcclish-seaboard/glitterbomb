import type { Participant, DrawnEntry } from '../types';

interface StatusBadgeProps {
  participant: Participant;
  drawn: DrawnEntry[];
}

type ParticipantStatus = 'in-pool' | 'drawn' | 'out' | 'prev-winner';

export function getParticipantStatus(participant: Participant, drawn: DrawnEntry[]): ParticipantStatus {
  if (drawn.some(d => d.participant_name === participant.name)) return 'drawn';
  if (participant.manual_previous_winner) return 'prev-winner';
  if (participant.in_hat) return 'in-pool';
  return 'out';
}

const STATUS_CONFIG: Record<ParticipantStatus, { label: string; bg: string; color: string }> = {
  'in-pool':     { label: 'In Pool',     bg: '#e8f5e9', color: '#2e7d32' },
  'drawn':       { label: 'Drawn',       bg: '#e3f2fd', color: '#01579b' },
  'out':         { label: 'Out',         bg: '#f3f4f6', color: '#6b7280' },
  'prev-winner': { label: 'Prev Winner', bg: '#fff3e0', color: '#e65100' },
};

export function StatusBadge({ participant, drawn }: StatusBadgeProps) {
  const status = getParticipantStatus(participant, drawn);
  const { label, bg, color } = STATUS_CONFIG[status];
  return (
    <span style={{
      background: bg,
      color,
      padding: '0.15rem 0.6rem',
      borderRadius: '999px',
      fontSize: '0.75rem',
      fontWeight: 600,
      whiteSpace: 'nowrap',
    }}>
      {label}
    </span>
  );
}

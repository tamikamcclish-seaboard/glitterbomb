export const statusColors: Record<string, { bg: string; text: string; label: string }> = {
  unsubmitted: { bg: '#F3F4F6', text: '#6B7280', label: 'Unsubmitted' },
  pending: { bg: '#FEF3C7', text: '#92400E', label: 'Pending' },
  approved: { bg: '#D1FAE5', text: '#065F46', label: 'Approved' },
  denied: { bg: '#FEE2E2', text: '#991B1B', label: 'Denied' },
  remanded: { bg: '#FFEDD5', text: '#9A3412', label: 'Remanded' },
  closed: { bg: '#DBEAFE', text: '#1E40AF', label: 'Closed' },
  invalidated: { bg: '#FEE2E2', text: '#991B1B', label: 'Invalidated' },
};

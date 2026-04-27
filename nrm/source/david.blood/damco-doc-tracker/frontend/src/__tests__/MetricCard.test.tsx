import { render, screen } from '@testing-library/react';
import ScheduleIcon from '@mui/icons-material/Schedule';
import MetricCard from '../components/MetricCard';

describe('MetricCard', () => {
  it('renders the label and value', () => {
    render(<MetricCard icon={<ScheduleIcon />} label="Avg Response" value="3.2 days" />);
    expect(screen.getByText('Avg Response')).toBeInTheDocument();
    expect(screen.getByText('3.2 days')).toBeInTheDocument();
  });

  it('renders a numeric value', () => {
    render(<MetricCard icon={<ScheduleIcon />} label="Total" value={12} />);
    expect(screen.getByText('12')).toBeInTheDocument();
  });

  it('renders sub-label when provided', () => {
    render(<MetricCard icon={<ScheduleIcon />} label="Aging" value={3} subLabel="Past threshold" />);
    expect(screen.getByText('Past threshold')).toBeInTheDocument();
  });
});

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import TodayIcon from '@mui/icons-material/Today';

interface WeekSelectorProps {
  selectedWeek: Date;
  onWeekChange: (date: Date) => void;
}

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatWeekRange(monday: Date): string {
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const monMonth = monday.toLocaleDateString('en-US', { month: 'short' });
  const monDay = monday.getDate();
  const sunMonth = sunday.toLocaleDateString('en-US', { month: 'short' });
  const sunDay = sunday.getDate();
  const year = sunday.getFullYear();

  if (monMonth === sunMonth) {
    return `${monMonth} ${monDay} – ${sunDay}, ${year}`;
  }
  return `${monMonth} ${monDay} – ${sunMonth} ${sunDay}, ${year}`;
}

function isSameWeek(a: Date, b: Date): boolean {
  const monA = getMonday(a);
  const monB = getMonday(b);
  return monA.getTime() === monB.getTime();
}

export function WeekSelector({ selectedWeek, onWeekChange }: WeekSelectorProps) {
  const monday = getMonday(selectedWeek);
  const isCurrentWeek = isSameWeek(selectedWeek, new Date());

  const handlePrev = () => {
    const prev = new Date(monday);
    prev.setDate(prev.getDate() - 7);
    onWeekChange(prev);
  };

  const handleNext = () => {
    const next = new Date(monday);
    next.setDate(next.getDate() + 7);
    onWeekChange(next);
  };

  const handleCurrentWeek = () => {
    onWeekChange(getMonday(new Date()));
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        flexWrap: 'wrap',
      }}
    >
      <IconButton
        onClick={handlePrev}
        aria-label="Previous week"
        size="small"
        sx={{ color: 'primary.main' }}
      >
        <ChevronLeftIcon />
      </IconButton>

      <Typography
        variant="subtitle1"
        sx={{ fontWeight: 700, minWidth: 200, textAlign: 'center' }}
      >
        {formatWeekRange(monday)}
      </Typography>

      <IconButton
        onClick={handleNext}
        aria-label="Next week"
        size="small"
        sx={{ color: 'primary.main' }}
      >
        <ChevronRightIcon />
      </IconButton>

      {!isCurrentWeek && (
        <Button
          variant="outlined"
          size="small"
          startIcon={<TodayIcon />}
          onClick={handleCurrentWeek}
          sx={{ ml: 1 }}
        >
          Current Week
        </Button>
      )}
    </Box>
  );
}

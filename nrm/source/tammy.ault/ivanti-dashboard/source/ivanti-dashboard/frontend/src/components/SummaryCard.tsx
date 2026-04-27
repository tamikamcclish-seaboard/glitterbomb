import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';

interface SummaryCardProps {
  icon: string;
  count: number;
  label: string;
}

export default function SummaryCard({ icon, count, label }: SummaryCardProps) {
  return (
    <Card
      sx={{
        backgroundColor: 'cardBg',
        transition: 'box-shadow 0.2s ease',
        '&:hover': {
          boxShadow: 6,
        },
      }}
    >
      <CardContent sx={{ textAlign: 'center' }}>
        <Typography variant="h4" component="span" aria-hidden="true">
          {icon}
        </Typography>
        <Typography
          variant="h3"
          component="h2"
          sx={{ fontWeight: 700, mt: 1 }}
        >
          {count}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {label}
        </Typography>
      </CardContent>
    </Card>
  );
}

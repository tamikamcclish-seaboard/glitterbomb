import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'

export interface KpiCardProps {
  label: string
  count: number
  sublabel: string
  color: string
  onClick?: () => void
}

export function KpiCard({ label, count, sublabel, color, onClick }: KpiCardProps) {
  const content = (
    <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
      <Typography
        variant="overline"
        sx={{ fontSize: '0.65rem', fontWeight: 700, color, letterSpacing: '0.08em' }}
      >
        {label}
      </Typography>
      <Typography
        variant="h3"
        component="div"
        sx={{ fontWeight: 700, color, lineHeight: 1.1, my: 0.5 }}
      >
        {count}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {sublabel}
      </Typography>
    </CardContent>
  )

  return (
    <Card
      variant="outlined"
      sx={{
        flex: '1 1 140px',
        bgcolor: '#F3F9FF',
        borderColor: '#e0ecf8',
        borderTop: `3px solid ${color}`,
        borderRadius: 2,
        minWidth: 120,
      }}
    >
      {onClick ? (
        <CardActionArea onClick={onClick} aria-label={`${label}: ${count}`}>
          {content}
        </CardActionArea>
      ) : (
        <Box aria-label={`${label}: ${count}`}>{content}</Box>
      )}
    </Card>
  )
}

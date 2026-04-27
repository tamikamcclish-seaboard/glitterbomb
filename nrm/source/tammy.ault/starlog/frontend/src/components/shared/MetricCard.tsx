import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import Typography from '@mui/material/Typography';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import { type SxProps, type Theme } from '@mui/material/styles';

interface MetricCardProps {
  value: string | number;
  label: string;
  trend?: number;
  icon?: ReactNode;
  onClick?: () => void;
  sx?: SxProps<Theme>;
}

export function MetricCard({ value, label, trend, icon, onClick, sx }: MetricCardProps) {
  const trendColor = trend !== undefined && trend >= 0 ? 'success.main' : 'error.main';

  const content = (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        p: 2.5,
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          variant="h1"
          sx={{
            fontSize: '28px',
            fontWeight: 900,
            color: 'primary.main',
            lineHeight: 1.2,
          }}
        >
          {value}
        </Typography>

        <Typography
          variant="body2"
          sx={{ color: 'text.secondary', mt: 0.5, opacity: 0.7 }}
        >
          {label}
        </Typography>

        {trend !== undefined && (
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.25,
              mt: 1,
              px: 0.75,
              py: 0.25,
              borderRadius: '12px',
              backgroundColor: trend >= 0 ? 'rgba(76, 175, 80, 0.08)' : 'rgba(244, 67, 54, 0.08)',
            }}
          >
            {trend >= 0 ? (
              <ArrowUpwardIcon sx={{ fontSize: 14, color: trendColor }} />
            ) : (
              <ArrowDownwardIcon sx={{ fontSize: 14, color: trendColor }} />
            )}
            <Typography
              variant="caption"
              sx={{ fontWeight: 700, color: trendColor }}
            >
              {Math.abs(trend)}%
            </Typography>
          </Box>
        )}
      </Box>

      {icon && (
        <Box
          sx={{
            color: 'primary.light',
            opacity: 0.6,
            ml: 1.5,
            display: 'flex',
            alignItems: 'center',
            fontSize: 32,
            '& .MuiSvgIcon-root': { fontSize: 'inherit' },
          }}
        >
          {icon}
        </Box>
      )}
    </Box>
  );

  return (
    <Card
      elevation={1}
      sx={{
        borderRadius: 2,
        borderTop: '3px solid',
        borderColor: 'primary.main',
        backgroundColor: 'background.card',
        transition: 'transform 0.2s cubic-bezier(0.4,0,0.2,1), box-shadow 0.2s cubic-bezier(0.4,0,0.2,1)',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: 3,
        },
        ...sx,
      }}
    >
      {onClick ? (
        <CardActionArea onClick={onClick}>{content}</CardActionArea>
      ) : (
        content
      )}
    </Card>
  );
}

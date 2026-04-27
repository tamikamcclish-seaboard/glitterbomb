import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

interface EmptyStateAction {
  label: string;
  onClick: () => void;
}

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: EmptyStateAction;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        py: 8,
        px: 3,
        textAlign: 'center',
      }}
    >
      <Box
        sx={{
          color: 'text.secondary',
          opacity: 0.35,
          mb: 2,
          fontSize: 64,
          '& .MuiSvgIcon-root': { fontSize: 'inherit' },
        }}
      >
        {icon}
      </Box>

      <Typography
        variant="h2"
        sx={{ mb: 1, color: 'text.primary', fontWeight: 600 }}
      >
        {title}
      </Typography>

      <Typography
        variant="body1"
        sx={{ color: 'text.secondary', opacity: 0.6, maxWidth: 360, mb: action ? 3 : 0 }}
      >
        {description}
      </Typography>

      {action && (
        <Button variant="contained" color="primary" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </Box>
  );
}

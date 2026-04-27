// src/components/ExportCard.tsx
// Card component for each export format (Excel, Word, PDF).

import { Card, CardContent, CardActions, Button, Typography, Box, Chip } from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';

interface Props {
  icon: React.ReactNode;
  title: string;
  description: string;
  extension: string;
  buttonLabel: string;
  buttonColor: 'primary' | 'success' | 'error' | 'warning';
  onDownload: () => void;
}

export default function ExportCard({ icon, title, description, extension, buttonLabel, buttonColor, onDownload }: Props) {
  return (
    <Card
      variant="outlined"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        p: 1,
        transition: 'box-shadow 0.2s, transform 0.2s',
        cursor: 'pointer',
        '&:hover': {
          boxShadow: 4,
          transform: 'translateY(-3px)',
          borderColor: 'primary.main',
        },
      }}
      onClick={onDownload}
    >
      <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5, pb: 1 }}>
        <Box sx={{
          width: 64, height: 64, borderRadius: 2,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          bgcolor: buttonColor === 'success' ? 'success.light' : buttonColor === 'error' ? 'error.light' : 'primary.light',
          fontSize: '2rem',
        }}>
          {icon}
        </Box>
        <Typography variant="h6" fontWeight={700}>{title}</Typography>
        <Typography variant="body2" color="text.secondary" lineHeight={1.5}>
          {description}
        </Typography>
        <Chip label={extension} size="small" color={buttonColor} />
      </CardContent>
      <CardActions sx={{ width: '100%', px: 2, pb: 2 }}>
        <Button
          variant="contained"
          color={buttonColor}
          fullWidth
          startIcon={<DownloadIcon />}
          onClick={e => { e.stopPropagation(); onDownload(); }}
        >
          {buttonLabel}
        </Button>
      </CardActions>
    </Card>
  );
}

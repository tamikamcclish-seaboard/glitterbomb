import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Typography, Box } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

export default function ConfirmationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { visitorFirstName?: string; hostContactName?: string } | null;

  const visitorName = state?.visitorFirstName ?? 'Visitor';
  const hostName = state?.hostContactName;

  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (countdown <= 0) {
      navigate('/');
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, navigate]);

  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      minHeight="100vh"
      sx={{
        background: 'linear-gradient(135deg, #02519B 0%, #013a6e 100%)',
        px: 3,
        textAlign: 'center',
      }}
    >
      <CheckCircleIcon sx={{ fontSize: 100, color: '#4caf50', mb: 3 }} />

      <Typography variant="h3" sx={{ color: '#fff', fontWeight: 800, mb: 1 }}>
        Thank you, {visitorName}.
      </Typography>

      {hostName && (
        <Typography variant="h5" sx={{ color: '#fff', fontWeight: 400, mb: 1 }}>
          {hostName} has been notified of your arrival.
        </Typography>
      )}

      <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.7)', mb: 4 }}>
        Please have a seat.
      </Typography>

      <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.6)' }}>
        Returning to welcome in {countdown}...
      </Typography>
    </Box>
  );
}

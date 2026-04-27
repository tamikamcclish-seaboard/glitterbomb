import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Typography, Box, Button, keyframes } from '@mui/material';

const pop = keyframes`
  0% { transform: scale(1); }
  50% { transform: scale(1.15); }
  100% { transform: scale(1); }
`;

export default function WelcomePage() {
  const navigate = useNavigate();
  const [easterEgg, setEasterEgg] = useState(false);

  const handleSignIn = () => {
    setEasterEgg(true);
    setTimeout(() => {
      navigate('/sign-in');
    }, 1500);
  };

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
      }}
    >
      <Typography
        variant="h2"
        sx={{ color: '#fff', fontWeight: 800, mb: 1, textAlign: 'center' }}
      >
        Seaboard Foods
      </Typography>
      <Typography
        variant="h4"
        sx={{ color: '#fff', fontWeight: 400, mb: 0.5, textAlign: 'center' }}
      >
        Welcome to Seaboard Foods
      </Typography>
      <Typography
        variant="h6"
        sx={{ color: 'rgba(255,255,255,0.75)', mb: 6, textAlign: 'center' }}
      >
        Guymon Processing Plant
      </Typography>

      <Button
        variant="contained"
        onClick={handleSignIn}
        disabled={easterEgg}
        sx={{
          bgcolor: '#F0682E',
          color: '#fff',
          fontWeight: 800,
          fontSize: easterEgg ? 18 : 24,
          minWidth: 260,
          minHeight: 68,
          borderRadius: 3,
          textTransform: 'none',
          boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
          animation: easterEgg ? `${pop} 0.4s ease` : 'none',
          '&:hover': { bgcolor: '#d45a25' },
          '&.Mui-disabled': { bgcolor: '#F0682E', color: '#fff' },
        }}
      >
        {easterEgg ? 'Is McClain a Better Dev Than Stace?' : 'SIGN IN'}
      </Button>
    </Box>
  );
}

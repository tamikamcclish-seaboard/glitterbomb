import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import StarIcon from '@mui/icons-material/Star';
import LockIcon from '@mui/icons-material/Lock';
import { useAuth } from '../../auth/useAuth';

export function LoginPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const error = searchParams.get('error');

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate]);

  const handleSignIn = () => {
    window.location.href = '/.auth/login/aad?post_login_redirect_uri=/dashboard';
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #013a6e 0%, #02519B 100%)',
        p: 2,
      }}
    >
      <Card
        elevation={6}
        sx={{
          width: '100%',
          maxWidth: 420,
          p: { xs: 3, sm: 5 },
          textAlign: 'center',
          borderRadius: 3,
        }}
      >
        {/* Logo / Brand */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 1 }}>
          <StarIcon sx={{ fontSize: 36, color: 'secondary.main' }} />
          <Typography
            variant="h1"
            sx={{ fontSize: 28, fontWeight: 900, letterSpacing: '-0.02em', color: 'primary.main' }}
          >
            STARLOG
          </Typography>
        </Box>

        <Typography variant="h2" sx={{ color: 'text.primary', mb: 0.5 }}>
          Seaboard Foods
        </Typography>

        <Typography variant="body1" sx={{ color: 'text.secondary', mb: 4 }}>
          Time Tracking Application
        </Typography>

        {/* Error alert */}
        {error && (
          <Alert severity="error" sx={{ mb: 3, textAlign: 'left' }}>
            {decodeURIComponent(error)}
          </Alert>
        )}

        {/* SSO Button */}
        <Button
          variant="contained"
          size="large"
          fullWidth
          startIcon={<LockIcon />}
          onClick={handleSignIn}
          sx={{
            py: 1.5,
            fontSize: '16px',
            mb: 2,
          }}
        >
          Sign in with Microsoft
        </Button>

        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          Powered by Entra ID SSO
        </Typography>
      </Card>

      {/* Footer */}
      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', mt: 4 }}>
        © 2026 Seaboard Foods. All rights reserved.
      </Typography>
    </Box>
  );
}

import { Box, Button, Card, CardContent, Typography } from '@mui/material';

export default function LoginPage() {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: 'linear-gradient(135deg, #02519B 0%, #013A6E 60%, #F0682E 100%)',
      }}
    >
      <Card sx={{ maxWidth: 420, width: '100%', p: 4, textAlign: 'center' }}>
        <CardContent>
          <Typography variant="h1" sx={{ color: 'primary.main', mb: 1 }}>
            Seaboard Foods
          </Typography>
          <Typography variant="h3" sx={{ color: 'text.secondary', mb: 4 }}>
            Employee Recognition
          </Typography>
          <Button
            variant="contained"
            size="large"
            fullWidth
            href="/.auth/login/aad"
            sx={{ py: 1.5 }}
          >
            Sign in with Microsoft
          </Button>
        </CardContent>
      </Card>
    </Box>
  );
}

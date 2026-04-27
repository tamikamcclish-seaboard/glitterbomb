import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Card,
  CardActionArea,
  CardContent,
  CircularProgress,
  Grid,
  Typography,
} from '@mui/material';
import { useSession } from '../store/SessionContext';

const ROLE_DESCRIPTIONS: Record<string, string> = {
  Admin: 'Full access — create projects, manage members, configure settings',
  Member: 'Create and update issues, upload attachments, add comments',
  Viewer: 'Read-only access to projects and issues you are a member of',
};

export default function RoleSelectionPage() {
  const { eligibleRoles, setRole } = useSession();
  const navigate = useNavigate();
  const [isSettingRole, setIsSettingRole] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelectRole = async (role: string) => {
    setIsSettingRole(true);
    setError(null);
    try {
      await setRole(role);
      navigate('/');
    } catch {
      setError('Failed to set role. Please try again.');
      setIsSettingRole(false);
    }
  };

  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      minHeight="100vh"
      sx={{ px: 2, py: 4 }}
    >
      <Typography variant="h4" gutterBottom>
        Select Your Role
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Choose the role you want to use for this session.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3, width: '100%', maxWidth: 800 }}>
          {error}
        </Alert>
      )}

      {isSettingRole ? (
        <CircularProgress />
      ) : (
        <Grid container spacing={3} justifyContent="center" sx={{ maxWidth: 800, width: '100%' }}>
          {eligibleRoles.map((role) => (
            <Grid key={role} size={{ xs: 12, sm: 6, md: 4 }}>
              <Card
                sx={{
                  cursor: 'pointer',
                  height: '100%',
                  transition: 'box-shadow 0.2s',
                  '&:hover': { boxShadow: 6 },
                }}
              >
                <CardActionArea
                  onClick={() => handleSelectRole(role)}
                  sx={{ height: '100%' }}
                >
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      {role}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {ROLE_DESCRIPTIONS[role] ?? ''}
                    </Typography>
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}

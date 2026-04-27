import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Button, Container, Paper, TextField, Typography,
  MenuItem, Autocomplete, IconButton, Grid2 as Grid, CircularProgress,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { getActiveContacts, type Contact } from '../services/contactService';
import { getPurposes, type Purpose } from '../services/purposeService';
import { createVisitor } from '../services/visitorService';

export default function SignInPage() {
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [company, setCompany] = useState('');
  const [purposeId, setPurposeId] = useState<number | ''>('');
  const [hostContact, setHostContact] = useState<Contact | null>(null);

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [purposes, setPurposes] = useState<Purpose[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  const now = useMemo(() => new Date(), []);
  const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

  useEffect(() => {
    Promise.all([getActiveContacts(), getPurposes()])
      .then(([c, p]) => { setContacts(c); setPurposes(p); })
      .finally(() => setLoading(false));
  }, []);

  const validate = () => {
    const e: Record<string, boolean> = {};
    if (!firstName.trim()) e.firstName = true;
    if (!lastName.trim()) e.lastName = true;
    if (!company.trim()) e.company = true;
    if (!purposeId) e.purposeId = true;
    if (!hostContact) e.hostContact = true;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      await createVisitor({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        company: company.trim(),
        purposeId: purposeId as number,
        hostContactId: hostContact!.id,
      });
      navigate('/confirmation', {
        state: {
          visitorFirstName: firstName.trim(),
          hostContactName: hostContact!.fullName,
        },
      });
    } catch {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" alignItems="center" justifyContent="center" minHeight="100vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4, px: 2 }}>
      <Container maxWidth="sm">
        <Box display="flex" alignItems="center" mb={2}>
          <IconButton onClick={() => navigate('/')} sx={{ mr: 1 }} aria-label="Back">
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h5" sx={{ fontWeight: 700, color: 'primary.main' }}>
            Seaboard Foods
          </Typography>
        </Box>

        <Paper elevation={2} sx={{ p: { xs: 3, sm: 4 }, borderRadius: 3 }}>
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, textAlign: 'center' }}>
            Visitor Sign-In
          </Typography>

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="First Name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                error={errors.firstName}
                helperText={errors.firstName ? 'Required' : ''}
                fullWidth
                required
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Last Name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                error={errors.lastName}
                helperText={errors.lastName ? 'Required' : ''}
                fullWidth
                required
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Company / Organization"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                error={errors.company}
                helperText={errors.company ? 'Required' : ''}
                fullWidth
                required
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                label="Purpose of Visit"
                value={purposeId}
                onChange={(e) => setPurposeId(Number(e.target.value))}
                error={errors.purposeId}
                helperText={errors.purposeId ? 'Required' : ''}
                fullWidth
                required
              >
                {purposes.map((p) => (
                  <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={12}>
              <Autocomplete
                options={contacts}
                getOptionLabel={(o) => o.fullName}
                value={hostContact}
                onChange={(_, v) => setHostContact(v)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Who are you here to see?"
                    required
                    error={errors.hostContact}
                    helperText={errors.hostContact ? 'Required' : ''}
                  />
                )}
              />
            </Grid>
            <Grid size={{ xs: 6 }}>
              <TextField label="Date" value={dateStr} fullWidth slotProps={{ input: { readOnly: true } }} />
            </Grid>
            <Grid size={{ xs: 6 }}>
              <TextField label="Time" value={timeStr} fullWidth slotProps={{ input: { readOnly: true } }} />
            </Grid>
          </Grid>

          <Box mt={4} display="flex" justifyContent="center">
            <Button
              variant="contained"
              size="large"
              onClick={handleSubmit}
              disabled={submitting}
              sx={{ minWidth: 200, minHeight: 48, fontWeight: 700, fontSize: 16, textTransform: 'none' }}
            >
              {submitting ? <CircularProgress size={24} color="inherit" /> : 'Submit'}
            </Button>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}

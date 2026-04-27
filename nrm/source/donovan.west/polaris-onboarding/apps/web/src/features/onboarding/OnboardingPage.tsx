import {
  Box,
  TextField,
  Button,
  MenuItem,
  Typography,
  Paper,
  Alert,
  Snackbar,
  CircularProgress,
  Autocomplete,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import { useOnboardingForm } from './useOnboardingForm';

export default function OnboardingPage() {
  const {
    formData,
    errors,
    domains,
    securityGroups,
    availableLocations,
    isSubmitting,
    showSuccess,
    submitError,
    updateField,
    updateLocations,
    handleSubmit,
    setShowSuccess,
  } = useOnboardingForm();

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto', mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Request Polaris Access
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Fill out the form below to request access to Polaris. Your request will
        be emailed to the appropriate approver for review. Once approved, the IT
        Service Desk will be notified to process your access.
      </Typography>

      <Paper sx={{ p: 3 }}>
        {submitError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {submitError}
          </Alert>
        )}

        <Box
          component="form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
        >
          <TextField
            label="First Name"
            required
            value={formData.firstName}
            onChange={(e) => updateField('firstName', e.target.value)}
            error={!!errors.firstName}
            helperText={errors.firstName}
            inputProps={{ maxLength: 100 }}
          />

          <TextField
            label="Last Name"
            required
            value={formData.lastName}
            onChange={(e) => updateField('lastName', e.target.value)}
            error={!!errors.lastName}
            helperText={errors.lastName}
            inputProps={{ maxLength: 100 }}
          />

          <TextField
            label="Email"
            required
            type="email"
            value={formData.email}
            onChange={(e) => updateField('email', e.target.value)}
            error={!!errors.email}
            helperText={errors.email}
          />

          <TextField
            label="Phone Number"
            required
            value={formData.phone}
            onChange={(e) => updateField('phone', e.target.value)}
            error={!!errors.phone}
            helperText={errors.phone}
            inputProps={{ maxLength: 20 }}
          />

          <Autocomplete
            multiple
            options={availableLocations}
            value={formData.locations}
            onChange={(_event, newValue) => updateLocations(newValue)}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Locations (optional)"
                placeholder="Select locations..."
              />
            )}
            disableCloseOnSelect
            limitTags={5}
          />

          <TextField
            label="Contract Company Name"
            value={formData.contractCompanyName}
            onChange={(e) =>
              updateField('contractCompanyName', e.target.value)
            }
            helperText="Optional"
            inputProps={{ maxLength: 200 }}
          />

          <TextField
            select
            label="Domain"
            required
            value={formData.domainId}
            onChange={(e) => updateField('domainId', e.target.value)}
            error={!!errors.domainId}
            helperText={errors.domainId}
          >
            <MenuItem value="">
              <em>Select a domain</em>
            </MenuItem>
            {domains.map((domain) => (
              <MenuItem key={domain.id} value={String(domain.id)}>
                {domain.name}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            label="Security Group"
            required
            value={formData.securityGroupId}
            onChange={(e) => updateField('securityGroupId', e.target.value)}
            error={!!errors.securityGroupId}
            helperText={errors.securityGroupId}
            disabled={!formData.domainId}
          >
            <MenuItem value="">
              <em>{formData.domainId ? 'Select a security group' : 'Select a domain first'}</em>
            </MenuItem>
            {securityGroups.map((group) => (
              <MenuItem key={group.id} value={String(group.id)}>
                {group.name}
              </MenuItem>
            ))}
          </TextField>

          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={isSubmitting}
            startIcon={
              isSubmitting ? <CircularProgress size={20} /> : <SendIcon />
            }
            sx={{ mt: 1 }}
          >
            {isSubmitting ? 'Submitting...' : 'Submit Request'}
          </Button>
        </Box>
      </Paper>

      <Snackbar
        open={showSuccess}
        autoHideDuration={5000}
        onClose={() => setShowSuccess(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setShowSuccess(false)}
          severity="success"
          variant="filled"
          sx={{ width: '100%' }}
        >
          Request submitted! An approval email has been sent to your security group's approver.
        </Alert>
      </Snackbar>
    </Box>
  );
}

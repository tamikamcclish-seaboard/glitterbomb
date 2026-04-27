import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import StarIcon from '@mui/icons-material/Star';
import { useEmailSettings } from '../../api/hooks/useSettings';

// ── Sample data for template substitution ──

const SAMPLE_DATA: Record<string, string> = {
  '{ResourceName}': 'Tammy Ault',
  '{WeekLabel}': 'Week 12',
  '{DateRange}': 'Mar 16–20, 2026',
  '{SubmitLink}': '#',
};

function substituteTemplate(template: string): string {
  let result = template;
  for (const [key, value] of Object.entries(SAMPLE_DATA)) {
    result = result.split(key).join(value);
  }
  return result;
}

// ── Email preview card ──

interface EmailPreviewCardProps {
  type: 'resource' | 'manager';
  to: string;
  subject: string;
  body: string;
}

function EmailPreviewCard({ type, to, subject, body }: EmailPreviewCardProps) {
  return (
    <Card
      variant="outlined"
      sx={{
        flex: 1,
        minWidth: 0,
        borderRadius: 2,
        overflow: 'hidden',
      }}
    >
      {/* Email header */}
      <Box
        sx={{
          bgcolor: type === 'resource' ? 'primary.dark' : 'warning.dark',
          color: 'common.white',
          px: 3,
          py: 2,
        }}
      >
        <Typography variant="body2" sx={{ opacity: 0.85, color: 'common.white' }}>
          To: <strong>{to}</strong>
        </Typography>
        <Typography variant="subtitle1" fontWeight={700} sx={{ mt: 0.5, color: 'common.white' }}>
          {subject}
        </Typography>
      </Box>

      {/* Email body */}
      <CardContent sx={{ p: 3 }}>
        {/* Brand bar */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            mb: 2,
            pb: 2,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <StarIcon sx={{ color: 'warning.main', fontSize: 20 }} />
          <Typography
            variant="subtitle2"
            fontWeight={700}
            letterSpacing={1.5}
          >
            SEABOARD FOODS
          </Typography>
        </Box>

        {/* Message label */}
        <Typography variant="overline" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
          Message
        </Typography>

        {/* Rendered body text */}
        <Box
          sx={{
            bgcolor: 'grey.50',
            borderRadius: 1,
            p: 2,
            border: 1,
            borderColor: 'divider',
          }}
        >
          <Typography
            variant="body1"
            sx={{ whiteSpace: 'pre-line', lineHeight: 1.8 }}
          >
            {body}
          </Typography>
        </Box>

        {/* CTA button */}
        <Box sx={{ mt: 3, mb: 2 }}>
          <Button variant="contained" size="small" disabled>
            {type === 'resource' ? 'Submit My Time →' : 'View Team Dashboard →'}
          </Button>
        </Box>

        <Divider sx={{ my: 2 }} />
        <Typography variant="caption" color="text.secondary">
          — StarLog Time Tracking System
          <br />
          Seaboard Foods
        </Typography>
      </CardContent>
    </Card>
  );
}

// ── Page component ──

export function EmailPreviewPage() {
  const navigate = useNavigate();
  const { data, isLoading, error } = useEmailSettings();

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  const resourceBody = substituteTemplate(
    data?.resourceEmailTemplate ??
      'Hi {ResourceName},\n\nTime sheet overdue. Please complete any un-submitted time-sheets for previous week by End-of-Day.',
  );

  const managerBody = substituteTemplate(
    data?.managerEmailTemplate ??
      'Hi {ResourceName},\n\nThe following direct reports have not submitted time for {WeekLabel} ({DateRange}).\n\nPlease follow up with your team.',
  );

  return (
    <Box>
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          mb: 3,
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4">Email Preview</Typography>
          <Typography variant="body2" color="text.secondary">
            Monday noon reminder — resource and manager versions
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/admin')}
        >
          Back to Email Settings
        </Button>
      </Box>

      {/* Side-by-side preview cards (stacks on mobile) */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: 3,
        }}
      >
        <EmailPreviewCard
          type="resource"
          to="tammy.ault@seaboardfoods.com"
          subject="⏰ StarLog Reminder — Time Not Submitted"
          body={resourceBody}
        />
        <EmailPreviewCard
          type="manager"
          to="jane.smith@seaboardfoods.com"
          subject="⏰ StarLog Alert — Direct Report Missing Time"
          body={managerBody}
        />
      </Box>
    </Box>
  );
}

import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Typography, Box, Alert, CircularProgress, Card, Button,
  RadioGroup, FormControlLabel, Radio, Stepper, Step, StepLabel
} from '@mui/material';
import CelebrationIcon from '@mui/icons-material/Celebration';
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import { rewardApi } from '../api/rewardApi';
import type { RewardClaim } from '../types/models';

const giftOptions = [
  { value: 'GiftCard', label: 'Gift Card', description: 'Receive a Visa gift card for the reward amount', icon: <CardGiftcardIcon /> },
  { value: 'CatalogItem', label: 'Catalog Selection', description: 'Choose from our reward catalog', icon: <ShoppingCartIcon /> },
  { value: 'CashPayroll', label: 'Payroll Deposit', description: 'Add to your next paycheck (taxable)', icon: <AttachMoneyIcon /> },
];

export default function RewardClaimPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [claim, setClaim] = useState<RewardClaim | null>(null);
  const [giftType, setGiftType] = useState('GiftCard');
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token) { setError('Invalid or missing claim token'); setLoading(false); return; }
    rewardApi.getClaim(token)
      .then(r => setClaim(r.data))
      .catch(() => setError('This reward link is invalid or has expired'))
      .finally(() => setLoading(false));
  }, [token]);

  const handleSubmit = async () => {
    if (!token) return;
    setSubmitting(true);
    try {
      await rewardApi.submitClaim(token, { giftType });
      setDone(true);
      setStep(2);
    } catch { setError('Failed to submit claim. Please try again.'); }
    finally { setSubmitting(false); }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}><CircularProgress /></Box>;
  if (error && !claim) return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', p: 3 }}>
      <Alert severity="error" sx={{ maxWidth: 400 }}>{error}</Alert>
    </Box>
  );
  if (!claim) return null;

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto', p: 3 }}>
      <Stepper activeStep={step} sx={{ mb: 4 }}>
        <Step><StepLabel>Your Recognition</StepLabel></Step>
        <Step><StepLabel>Choose Reward</StepLabel></Step>
        <Step><StepLabel>Confirmed</StepLabel></Step>
      </Stepper>

      {step === 0 && (
        <Card sx={{ textAlign: 'center', p: 3 }}>
          <CelebrationIcon sx={{ fontSize: 64, color: 'primary.main', mb: 2 }} />
          <Typography variant="h2" gutterBottom>Congratulations{claim.employeeName ? `, ${claim.employeeName}` : ''}!</Typography>
          <Typography variant="h3" color="primary" gutterBottom>{claim.eventType?.replace(/([A-Z])/g, ' $1').trim()}</Typography>
          {claim.yearsOfService && <Typography variant="body1" sx={{ mb: 1 }}>{claim.yearsOfService} years of service</Typography>}
          <Typography variant="h2" color="primary" sx={{ my: 2 }}>${claim.monetaryAmount}</Typography>
          <Button variant="contained" size="large" onClick={() => setStep(1)}>Claim Your Reward</Button>
        </Card>
      )}

      {step === 1 && (
        <Card sx={{ p: 3 }}>
          <Typography variant="h2" gutterBottom>Choose Your Reward</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Select how you'd like to receive your ${claim.monetaryAmount} reward.</Typography>
          <RadioGroup value={giftType} onChange={e => setGiftType(e.target.value)}>
            {giftOptions.map(opt => (
              <Card key={opt.value} variant="outlined" sx={{ mb: 1, p: 1, border: giftType === opt.value ? '2px solid' : undefined, borderColor: 'primary.main' }}>
                <FormControlLabel
                  value={opt.value}
                  control={<Radio />}
                  label={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {opt.icon}
                      <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{opt.label}</Typography>
                        <Typography variant="caption" color="text.secondary">{opt.description}</Typography>
                      </Box>
                    </Box>
                  }
                />
              </Card>
            ))}
          </RadioGroup>
          {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
          <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
            <Button onClick={() => setStep(0)}>Back</Button>
            <Button variant="contained" onClick={handleSubmit} disabled={submitting}>
              {submitting ? <CircularProgress size={24} /> : 'Confirm Selection'}
            </Button>
          </Box>
        </Card>
      )}

      {step === 2 && done && (
        <Card sx={{ textAlign: 'center', p: 3 }}>
          <CelebrationIcon sx={{ fontSize: 64, color: 'success.main', mb: 2 }} />
          <Typography variant="h2" gutterBottom>Reward Claimed!</Typography>
          <Typography variant="body1" color="text.secondary">
            Your {giftOptions.find(o => o.value === giftType)?.label?.toLowerCase()} selection has been recorded.
            {giftType === 'CashPayroll' && ' The amount will be included in your next paycheck.'}
            {giftType === 'GiftCard' && ' Your gift card will arrive within 5-7 business days.'}
            {giftType === 'CatalogItem' && ' You\'ll receive a catalog link via email shortly.'}
          </Typography>
        </Card>
      )}
    </Box>
  );
}

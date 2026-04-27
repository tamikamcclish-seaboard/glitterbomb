// src/screens/SettingsScreen.tsx

import { Box, Typography, Card, CardContent, Button, Divider } from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import { usePrecision } from '../context/PrecisionContext';
import PrecisionSelector from '../components/PrecisionSelector';
import { useToast } from '../components/Toast';
import { formatLbs, convertKgToLbs, KG_TO_LBS } from '../utils/conversionEngine';

export default function SettingsScreen() {
  const { precision } = usePrecision();
  const { showToast } = useToast();

  const exampleLbs = formatLbs(convertKgToLbs(12.5), precision);

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography variant="caption" color="text.secondary">Home / Settings</Typography>
        <Typography variant="h4" fontWeight={900}>Settings</Typography>
        <Typography color="text.secondary">Configure default precision and review the authoritative conversion factor.</Typography>
      </Box>

      <Card>
        <CardContent>

          {/* Precision */}
          <Box sx={{ py: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>Decimal Precision</Typography>
                <Typography variant="body2" color="text.secondary">
                  Controls decimal places in UI display, exports, and EDI weight fields
                </Typography>
              </Box>
              <PrecisionSelector showHint={false} />
            </Box>
          </Box>

          <Divider />

          {/* Conversion factor */}
          <Box sx={{ py: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>Conversion Factor (read-only)</Typography>
                <Typography variant="body2" color="text.secondary">
                  Authoritative value — stored as a single named constant in conversionEngine.ts. Never hard-coded elsewhere.
                </Typography>
              </Box>
              <Box sx={{
                bgcolor: 'grey.100', borderRadius: 1.5, px: 2, py: 1.25,
                fontFamily: 'monospace', fontSize: 16, fontWeight: 700,
                border: '1px solid', borderColor: 'grey.300',
                userSelect: 'text',
              }}>
                1 kg = {KG_TO_LBS} lbs
              </Box>
            </Box>
          </Box>

          <Divider />

          {/* Live example */}
          <Box sx={{ py: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>Current Example</Typography>
                <Typography variant="body2" color="text.secondary">How 12.50 kg renders at the selected precision</Typography>
              </Box>
              <Box sx={{
                bgcolor: 'grey.100', borderRadius: 1.5, px: 2, py: 1.25,
                fontFamily: 'monospace', fontSize: 16, fontWeight: 700,
                border: '1px solid', borderColor: 'grey.300',
              }}>
                12.50 kg = {exampleLbs} lbs
              </Box>
            </Box>
          </Box>

        </CardContent>

        <Box sx={{ px: 2.5, pb: 2.5, borderTop: '1px solid', borderColor: 'divider', pt: 2 }}>
          <Button
            variant="contained"
            startIcon={<SaveIcon />}
            onClick={() => showToast(`Default precision updated to: ${precision === 'full' ? 'Full Precision' : `${precision} Decimal Places`}`, 'success')}
          >
            Save Settings
          </Button>
        </Box>
      </Card>
    </Box>
  );
}

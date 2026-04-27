import { Box, Typography, useMediaQuery } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import type { DocumentStatus, StatusHistoryEntry } from '../types/document';

const STATUS_SEQUENCE: DocumentStatus[] = [
  'Received',
  'Under Review',
  'Feedback Sent',
  'Response Received',
  'Closed',
];

interface MilestoneTimelineProps {
  currentStatus: DocumentStatus;
  statusHistory: StatusHistoryEntry[];
}

export default function MilestoneTimeline({ currentStatus, statusHistory }: MilestoneTimelineProps) {
  const isMobile = useMediaQuery('(max-width:767px)');

  const currentIndex = STATUS_SEQUENCE.indexOf(currentStatus);

  const getDate = (status: DocumentStatus): string | null => {
    const entry = statusHistory.find((h) => h.status === status);
    if (!entry) return null;
    return new Date(entry.changedAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  if (isMobile) {
    return (
      <Box role="list" aria-label="Document status timeline" sx={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
        {STATUS_SEQUENCE.map((status, idx) => {
          const isCompleted = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          const date = getDate(status);

          return (
            <Box key={status} role="listitem" aria-current={isCurrent ? 'step' : undefined} sx={{ display: 'flex', alignItems: 'flex-start' }}>
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mr: 2 }}>
                {isCompleted ? (
                  <CheckCircleIcon sx={{ color: 'primary.main', fontSize: 28 }} />
                ) : isCurrent ? (
                  <RadioButtonUncheckedIcon
                    sx={{
                      color: 'secondary.main',
                      fontSize: 28,
                      animation: 'pulse 2s ease-in-out infinite',
                      '@keyframes pulse': {
                        '0%, 100%': { opacity: 1 },
                        '50%': { opacity: 0.5 },
                      },
                    }}
                  />
                ) : (
                  <RadioButtonUncheckedIcon sx={{ color: 'grey.400', fontSize: 28 }} />
                )}
                {idx < STATUS_SEQUENCE.length - 1 && (
                  <Box
                    sx={{
                      width: 2,
                      height: 32,
                      bgcolor: idx < currentIndex ? 'primary.main' : 'grey.300',
                    }}
                  />
                )}
              </Box>
              <Box sx={{ pt: 0.25 }}>
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: isCurrent ? 700 : isCompleted ? 600 : 400,
                    color: isCurrent ? 'secondary.main' : isCompleted ? 'text.primary' : 'text.disabled',
                  }}
                >
                  {status}
                </Typography>
                {date && (
                  <Typography variant="caption" color="text.secondary">
                    {date}
                  </Typography>
                )}
              </Box>
            </Box>
          );
        })}
      </Box>
    );
  }

  return (
    <Box role="list" aria-label="Document status timeline" sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
      {STATUS_SEQUENCE.map((status, idx) => {
        const isCompleted = idx < currentIndex;
        const isCurrent = idx === currentIndex;
        const date = getDate(status);

        return (
          <Box key={status} role="listitem" aria-current={isCurrent ? 'step' : undefined} sx={{ display: 'flex', alignItems: 'center', flex: idx < STATUS_SEQUENCE.length - 1 ? 1 : 'none' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 80 }}>
              {isCompleted ? (
                <CheckCircleIcon sx={{ color: 'primary.main', fontSize: 32 }} />
              ) : isCurrent ? (
                <RadioButtonUncheckedIcon
                  sx={{
                    color: 'secondary.main',
                    fontSize: 32,
                    animation: 'pulse 2s ease-in-out infinite',
                    '@keyframes pulse': {
                      '0%, 100%': { opacity: 1 },
                      '50%': { opacity: 0.5 },
                    },
                  }}
                />
              ) : (
                <RadioButtonUncheckedIcon sx={{ color: 'grey.400', fontSize: 32 }} />
              )}
              <Typography
                variant="caption"
                sx={{
                  mt: 0.5,
                  fontWeight: isCurrent ? 700 : isCompleted ? 600 : 400,
                  color: isCurrent ? 'secondary.main' : isCompleted ? 'text.primary' : 'text.disabled',
                  textAlign: 'center',
                  whiteSpace: 'nowrap',
                }}
              >
                {status}
              </Typography>
              {date && (
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10 }}>
                  {date}
                </Typography>
              )}
            </Box>
            {idx < STATUS_SEQUENCE.length - 1 && (
              <Box
                sx={{
                  flex: 1,
                  height: 2,
                  bgcolor: idx < currentIndex ? 'primary.main' : 'grey.300',
                  mx: 0.5,
                  mt: date ? -3 : -1.5,
                }}
              />
            )}
          </Box>
        );
      })}
    </Box>
  );
}

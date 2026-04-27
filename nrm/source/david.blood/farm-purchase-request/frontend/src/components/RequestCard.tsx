import { useState } from 'react';
import {
  Card, CardContent, CardActions, Collapse, IconButton,
  Typography, Box, Avatar, Button,
  Table, TableHead, TableBody, TableRow, TableCell, TableContainer,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import StatusChip from './StatusChip';
import { type PurchaseRequest } from '../services/requestService';

interface RequestCardProps {
  request: PurchaseRequest;
  onMarkReceived: (id: number) => void;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function RequestCard({ request, onMarkReceived }: RequestCardProps) {
  const [expanded, setExpanded] = useState(false);
  const isPending = request.status === 'pending';

  return (
    <Card sx={{ borderRadius: 2, mb: 2 }}>
      <CardContent
        sx={{ display: 'flex', alignItems: 'center', gap: 2, cursor: 'pointer', '&:last-child': { pb: 2 } }}
        onClick={() => setExpanded(!expanded)}
      >
        <Avatar sx={{ bgcolor: '#2e7d32', width: 40, height: 40, fontSize: 14 }}>
          {getInitials(request.submitterName)}
        </Avatar>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 600 }}>{request.submitterName}</Typography>
          <Typography variant="body2" color="text.secondary">
            {formatDate(request.submittedAt)} ┬╖ {request.lineItems.length} item{request.lineItems.length !== 1 ? 's' : ''}
          </Typography>
        </Box>

        <StatusChip status={isPending ? 'pending' : 'received'} />

        <IconButton
          size="small"
          sx={{
            transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s',
          }}
        >
          <ExpandMoreIcon />
        </IconButton>
      </CardContent>

      <Collapse in={expanded}>
        <Box sx={{ px: 2, pb: 2 }}>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Item</TableCell>
                  <TableCell sx={{ fontWeight: 600 }} align="right">Qty</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {request.lineItems.map(li => (
                  <TableRow key={li.id}>
                    <TableCell>{li.itemName}</TableCell>
                    <TableCell align="right">{li.quantity}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {request.receivedAt && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Received: {formatDate(request.receivedAt)}
            </Typography>
          )}
        </Box>

        {isPending && (
          <CardActions sx={{ px: 2, pb: 2 }}>
            <Button
              variant="contained"
              size="small"
              startIcon={<CheckCircleOutlinedIcon />}
              onClick={e => { e.stopPropagation(); onMarkReceived(request.id); }}
            >
              Mark as Received
            </Button>
          </CardActions>
        )}
      </Collapse>
    </Card>
  );
}

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';

import type { ApplicationRecord, ReadinessStatus } from '../types';
import { formatBootOrder, sortServers } from '../hooks/useExercisePlan';

interface ManifestCardProps {
  application: ApplicationRecord;
  status: ReadinessStatus | undefined;
  selectedServerNames: string[];
}

export default function ManifestCard({ application, status, selectedServerNames }: ManifestCardProps) {
  return (
    <Paper key={application.id} className="manifest-card" elevation={0}>
      <Box className="manifest-card__header">
        <Box>
          <Typography variant="h3">{application.name}</Typography>
          <Typography className="application-card__meta">
            VPG boot order {formatBootOrder(application.vpgBootOrder)} • {application.serverCount} servers
          </Typography>
        </Box>
        <Chip label={status ?? 'Planned'} color="primary" variant="outlined" />
      </Box>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Server</TableCell>
            <TableCell>Description</TableCell>
            <TableCell>Owner</TableCell>
            <TableCell>Boot</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {application.servers
            .filter((server) => selectedServerNames.includes(server.serverName))
            .slice()
            .sort(sortServers)
            .map((server) => (
              <TableRow key={server.serverName}>
                <TableCell>{server.serverName}</TableCell>
                <TableCell>{server.description}</TableCell>
                <TableCell>{server.owner}</TableCell>
                <TableCell>{formatBootOrder(server.serverBootOrder)}</TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </Paper>
  );
}

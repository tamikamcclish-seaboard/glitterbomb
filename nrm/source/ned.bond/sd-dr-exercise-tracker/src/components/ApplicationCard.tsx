import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import DnsRoundedIcon from '@mui/icons-material/DnsRounded';
import type { ApplicationRecord } from '../types';
import { formatBootOrder } from '../hooks/useExercisePlan';

interface ApplicationCardProps {
  application: ApplicationRecord;
  isSelected: boolean;
  selectedServerNames: string[];
  onToggleApplication: (applicationId: string) => void;
  onToggleServer: (applicationId: string, serverName: string) => void;
}

function ApplicationCard({ application, isSelected, selectedServerNames, onToggleApplication, onToggleServer }: ApplicationCardProps) {
  return (
    <Paper className={`application-card ${isSelected ? 'application-card--selected' : ''}`} elevation={0}>
      <Box className="application-card__header">
        <Box>
          <Typography variant="h3">{application.name}</Typography>
          <Typography className="application-card__meta">VPG boot order {formatBootOrder(application.vpgBootOrder)}</Typography>
        </Box>
        <Checkbox
          checked={isSelected}
          onChange={() => onToggleApplication(application.id)}
          slotProps={{
            input: {
              'aria-label': `Select ${application.name}`,
            },
          }}
        />
      </Box>
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
        <Chip size="small" icon={<DnsRoundedIcon />} label={`${application.serverCount} servers`} color={isSelected ? 'primary' : 'default'} />
        {application.isSdOwned ? <Chip size="small" label="SD" color="secondary" /> : null}
        {application.hasCrossTeamServers ? <Chip size="small" label="Cross-team" color="warning" variant="outlined" /> : null}
      </Stack>
      <Typography className="application-card__owners">Owners in VPG: {application.owners.join(', ')}</Typography>
      <Table size="small" className="mini-table">
        <TableHead>
          <TableRow>
            {isSelected ? <TableCell padding="checkbox" sx={{ width: '10%' }}></TableCell> : null}
            <TableCell sx={{ width: isSelected ? '50%' : '55%' }}>Server</TableCell>
            <TableCell sx={{ width: isSelected ? '40%' : '45%' }}>Owner</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {isSelected
            ? application.servers.map((server) => {
                const isServerSelected = selectedServerNames.includes(server.serverName);
                return (
                  <TableRow key={server.serverName}>
                    <TableCell padding="checkbox" sx={{ width: '10%' }}>
                      <Checkbox
                        checked={isServerSelected}
                        onChange={() => onToggleServer(application.id, server.serverName)}
                        size="small"
                      />
                    </TableCell>
                    <TableCell sx={{ width: '50%' }}>{server.serverName}</TableCell>
                    <TableCell sx={{ width: '40%' }}>{server.owner}</TableCell>
                  </TableRow>
                );
              })
            : application.servers.slice(0, 4).map((server) => (
                <TableRow key={server.serverName}>
                  <TableCell sx={{ width: '55%' }}>{server.serverName}</TableCell>
                  <TableCell sx={{ width: '45%' }}>{server.owner}</TableCell>
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </Paper>
  );
}

export default ApplicationCard;

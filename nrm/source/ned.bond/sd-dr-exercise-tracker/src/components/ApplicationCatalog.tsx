import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import type { ApplicationRecord } from '../types';
import ApplicationCard from './ApplicationCard';

interface ApplicationCatalogProps {
  filteredApplications: ApplicationRecord[];
  selectedApplicationIds: string[];
  selectedServers: Record<string, string[]>;
  searchText: string;
  onSearchChange: (text: string) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onToggleApplication: (applicationId: string) => void;
  onToggleServer: (applicationId: string, serverName: string) => void;
}

function ApplicationCatalog({
  filteredApplications,
  selectedApplicationIds,
  selectedServers,
  searchText,
  onSearchChange,
  onSelectAll,
  onClearSelection,
  onToggleApplication,
  onToggleServer,
}: ApplicationCatalogProps) {
  return (
    <Paper className="panel" elevation={0}>
      <Stack spacing={2}>
        <Box className="catalog-header">
          <Box>
            <Typography variant="h2">Application catalog</Typography>
            <Typography className="panel-intro">Select the application groups that should be in scope for this DR exercise.</Typography>
          </Box>
          <Stack direction="row" spacing={1.5}>
            <Button variant="outlined" startIcon={<RestartAltRoundedIcon />} onClick={onClearSelection}>
              Clear all selections
            </Button>
            <Button variant="contained" onClick={onSelectAll}>
              Select all
            </Button>
          </Stack>
        </Box>

        <TextField
          label="Search applications, owners, or servers"
          value={searchText}
          onChange={(event) => onSearchChange(event.target.value)}
          fullWidth
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon className="search-icon" />
                </InputAdornment>
              ),
            },
          }}
        />

        <Box className="application-grid">
          {filteredApplications.map((application) => {
            const isSelected = selectedApplicationIds.includes(application.id);
            return (
              <ApplicationCard
                key={application.id}
                application={application}
                isSelected={isSelected}
                selectedServerNames={selectedServers[application.id] ?? []}
                onToggleApplication={onToggleApplication}
                onToggleServer={onToggleServer}
              />
            );
          })}
        </Box>
      </Stack>
    </Paper>
  );
}

export default ApplicationCatalog;

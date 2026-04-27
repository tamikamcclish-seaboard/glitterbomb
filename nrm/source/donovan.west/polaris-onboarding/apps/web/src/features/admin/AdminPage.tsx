import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Box,
  Typography,
  Alert,
  CircularProgress,
} from '@mui/material';
import { useSecurityGroups } from './useSecurityGroups';
import { useAllowedUsers } from './useAllowedUsers';
import { useLocations } from './useLocations';
import { getOpenAccess, getDomains, createDomain, deleteDomain } from '../../services/api.service';
import type { Domain } from '@polaris-onboarding/shared';
import { OpenAccessSection } from './OpenAccessSection';
import { AllowedUsersSection } from './AllowedUsersSection';
import { LocationsSection } from './LocationsSection';
import { DomainsSection } from './DomainsSection';
import { SecurityGroupsSection } from './SecurityGroupsSection';

export default function AdminPage() {
  const {
    groups,
    loading,
    error,
    handleAddGroup,
    handleDeleteGroup,
    handleAddApprover,
    handleRemoveApprover,
  } = useSecurityGroups();

  const {
    users: allowedUsers,
    loading: usersLoading,
    error: usersError,
    handleAddUser,
    handleDeleteUser,
    handleToggleAdmin,
  } = useAllowedUsers();

  const {
    locations,
    loading: locationsLoading,
    error: locationsError,
    handleAddLocation,
    handleDeleteLocation,
  } = useLocations();

  const [domains, setDomains] = useState<Domain[]>([]);
  const [domainsLoading, setDomainsLoading] = useState(true);
  const [openAccessEnabled, setOpenAccessEnabled] = useState<boolean | null>(null);
  const [openAccessLoading, setOpenAccessLoading] = useState(true);

  useEffect(() => {
    getOpenAccess()
      .then((data) => setOpenAccessEnabled(data.enabled))
      .catch(() => {})
      .finally(() => setOpenAccessLoading(false));
    getDomains()
      .then(setDomains)
      .catch(() => {})
      .finally(() => setDomainsLoading(false));
  }, []);

  const groupCountByDomain = useMemo(() => {
    const counts: Record<number, number> = {};
    for (const g of groups) {
      counts[g.domainId] = (counts[g.domainId] || 0) + 1;
    }
    return counts;
  }, [groups]);

  const handleCreateDomain = useCallback((name: string) => createDomain(name), []);
  const handleDeleteDomain = useCallback((id: number) => deleteDomain(id), []);

  if (loading || usersLoading || locationsLoading || openAccessLoading || domainsLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Administration
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Manage security groups, approvers, allowed users, and locations.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {usersError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {usersError}
        </Alert>
      )}
      {locationsError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {locationsError}
        </Alert>
      )}

      <OpenAccessSection initialEnabled={openAccessEnabled ?? false} />

      <AllowedUsersSection
        users={allowedUsers}
        onAddUser={handleAddUser}
        onDeleteUser={handleDeleteUser}
        onToggleAdmin={handleToggleAdmin}
      />

      <LocationsSection
        locations={locations}
        onAddLocation={handleAddLocation}
        onDeleteLocation={handleDeleteLocation}
      />

      <DomainsSection
        domains={domains}
        groupCountByDomain={groupCountByDomain}
        onAddDomain={handleCreateDomain}
        onDeleteDomain={handleDeleteDomain}
        onDomainsChange={setDomains}
      />

      <SecurityGroupsSection
        groups={groups}
        domains={domains}
        onAddGroup={handleAddGroup}
        onDeleteGroup={handleDeleteGroup}
        onAddApprover={handleAddApprover}
        onRemoveApprover={handleRemoveApprover}
      />
    </Box>
  );
}

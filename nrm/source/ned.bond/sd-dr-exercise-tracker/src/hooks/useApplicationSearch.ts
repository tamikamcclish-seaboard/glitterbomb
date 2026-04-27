import { useMemo, useState } from 'react';
import type { ApplicationRecord } from '../types';
import { useWorkbookData } from '../context/WorkbookDataContext';

export function useApplicationSearch() {
  const { workbookData } = useWorkbookData();
  const [searchText, setSearchText] = useState('');

  const filteredApplications = useMemo(() => {
    const normalizedSearch = searchText.trim().toLowerCase();
    return workbookData.applications.filter((application) => {
      if (!normalizedSearch) {
        return true;
      }

      return [application.name, ...application.owners, ...application.servers.map((server) => server.serverName)]
        .join(' ')
        .toLowerCase()
        .includes(normalizedSearch);
    });
  }, [searchText, workbookData.applications]);

  return { searchText, setSearchText, filteredApplications } as const;
}

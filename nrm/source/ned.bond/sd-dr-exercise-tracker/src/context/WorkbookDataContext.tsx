import { createContext, useCallback, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import workbookDataJson from '../data/vpgLayout.json';
import type { WorkbookData } from '../types';
import { fetchVpgLayout } from '../utils/api';

const initialData = workbookDataJson as WorkbookData;

interface WorkbookDataContextValue {
  workbookData: WorkbookData;
  refetchWorkbookData: () => Promise<void>;
}

const WorkbookDataContext = createContext<WorkbookDataContextValue>({
  workbookData: initialData,
  refetchWorkbookData: async () => {},
});

export function WorkbookDataProvider({ children }: { children: ReactNode }) {
  const [workbookData, setWorkbookData] = useState<WorkbookData>(initialData);

  const refetchWorkbookData = useCallback(async () => {
    const freshData = await fetchVpgLayout();
    setWorkbookData(freshData);
  }, []);

  return (
    <WorkbookDataContext.Provider value={{ workbookData, refetchWorkbookData }}>
      {children}
    </WorkbookDataContext.Provider>
  );
}

export function useWorkbookData(): WorkbookDataContextValue {
  return useContext(WorkbookDataContext);
}

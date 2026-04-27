import { createContext, useContext, useState, type ReactNode } from 'react';

export const FARM_TYPES = ['Sow', 'Nursery', 'Finishing'] as const;
export const FARM_SIZES = ['Small', 'Medium', 'Large'] as const;

export type FarmType = (typeof FARM_TYPES)[number];
export type FarmSize = (typeof FARM_SIZES)[number];

interface FarmSelection {
  farmType: FarmType;
  farmSize: FarmSize;
  setFarmType: (t: FarmType) => void;
  setFarmSize: (s: FarmSize) => void;
}

const FarmSelectionContext = createContext<FarmSelection>({
  farmType: 'Finishing',
  farmSize: 'Medium',
  setFarmType: () => {},
  setFarmSize: () => {},
});

export function useFarmSelection(): FarmSelection {
  return useContext(FarmSelectionContext);
}

export function FarmSelectionProvider({ children }: { children: ReactNode }) {
  const [farmType, setFarmTypeState] = useState<FarmType>(
    () => (localStorage.getItem('farmType') as FarmType) || 'Finishing',
  );
  const [farmSize, setFarmSizeState] = useState<FarmSize>(
    () => (localStorage.getItem('farmSize') as FarmSize) || 'Medium',
  );

  const setFarmType = (t: FarmType) => {
    setFarmTypeState(t);
    localStorage.setItem('farmType', t);
  };

  const setFarmSize = (s: FarmSize) => {
    setFarmSizeState(s);
    localStorage.setItem('farmSize', s);
  };

  return (
    <FarmSelectionContext.Provider value={{ farmType, farmSize, setFarmType, setFarmSize }}>
      {children}
    </FarmSelectionContext.Provider>
  );
}

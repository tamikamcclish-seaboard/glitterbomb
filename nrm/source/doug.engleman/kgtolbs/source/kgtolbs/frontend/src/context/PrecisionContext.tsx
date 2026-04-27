// src/context/PrecisionContext.tsx
// Global precision state — single source of truth per PLAN.md DC9.
// All components read/set precision through this context.

import React, { createContext, useContext, useState } from 'react';
import type { Precision } from '../types';

interface PrecisionContextValue {
  precision: Precision;
  setPrecision: (p: Precision) => void;
}

const PrecisionContext = createContext<PrecisionContextValue | undefined>(undefined);

export function PrecisionProvider({ children, initialPrecision = 'full' }: { children: React.ReactNode; initialPrecision?: Precision }) {
  const [precision, setPrecision] = useState<Precision>(initialPrecision);
  return (
    <PrecisionContext.Provider value={{ precision, setPrecision }}>
      {children}
    </PrecisionContext.Provider>
  );
}

export function usePrecision(): PrecisionContextValue {
  const ctx = useContext(PrecisionContext);
  if (!ctx) throw new Error('usePrecision must be used within PrecisionProvider');
  return ctx;
}

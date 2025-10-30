// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

interface DataLayerIdContextType {
  dataLayerId: string | null;
  setDataLayerId: (id: string | null) => void;
}

const DataLayerIdContext = createContext<DataLayerIdContextType | undefined>(undefined);

interface DataLayerIdProviderProps {
  readonly children: ReactNode;
  readonly initialDataLayerId?: string | null;
}

function DataLayerIdProvider({ children, initialDataLayerId }: DataLayerIdProviderProps) {
  const [dataLayerId, setDataLayerId] = useState<string | null>(initialDataLayerId ?? null);

  const value = useMemo(() => ({ dataLayerId, setDataLayerId }), [dataLayerId]);

  return <DataLayerIdContext.Provider value={value}>{children}</DataLayerIdContext.Provider>;
}

DataLayerIdProvider.defaultProps = {
  initialDataLayerId: null,
};

function useDataLayerId() {
  const context = useContext(DataLayerIdContext);
  if (context === undefined) {
    throw new Error('useDataLayerId must be used within a DataLayerIdProvider');
  }
  return context;
}

export { DataLayerIdProvider, useDataLayerId };

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

interface ReadOnlyContextType {
  isReadOnly: boolean;
  setIsReadOnly: (isReadOnly: boolean) => void;
  isEmbedded: boolean;
}

const ReadOnlyContext = createContext<ReadOnlyContextType | undefined>(undefined);

interface ReadOnlyProviderProps {
  readonly children: ReactNode;
  readonly initialIsReadOnly?: boolean;
  readonly isEmbedded?: boolean;
}

function ReadOnlyProvider({ children, initialIsReadOnly, isEmbedded }: ReadOnlyProviderProps) {
  const [isReadOnly, setIsReadOnly] = useState<boolean>(initialIsReadOnly ?? false);

  const value = useMemo(
    () => ({ isReadOnly, setIsReadOnly, isEmbedded: isEmbedded ?? false }),
    [isReadOnly, isEmbedded],
  );

  return <ReadOnlyContext.Provider value={value}>{children}</ReadOnlyContext.Provider>;
}

ReadOnlyProvider.defaultProps = {
  initialIsReadOnly: false,
  isEmbedded: false,
};

function useReadOnly() {
  const context = useContext(ReadOnlyContext);
  if (context === undefined) {
    throw new Error('useReadOnly must be used within a ReadOnlyProvider');
  }
  return context;
}

export { ReadOnlyProvider, useReadOnly };

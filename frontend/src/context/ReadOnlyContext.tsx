// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

interface ReadOnlyContextType {
  isReadOnly: boolean;
  setIsReadOnly: (isReadOnly: boolean) => void;
}

const ReadOnlyContext = createContext<ReadOnlyContextType | undefined>(undefined);

interface ReadOnlyProviderProps {
  readonly children: ReactNode;
  readonly initialIsReadOnly?: boolean;
}

function ReadOnlyProvider({ children, initialIsReadOnly }: ReadOnlyProviderProps) {
  const [isReadOnly, setIsReadOnly] = useState<boolean>(initialIsReadOnly ?? false);

  const value = useMemo(() => ({ isReadOnly, setIsReadOnly }), [isReadOnly]);

  return <ReadOnlyContext.Provider value={value}>{children}</ReadOnlyContext.Provider>;
}

ReadOnlyProvider.defaultProps = {
  initialIsReadOnly: false,
};

function useReadOnly() {
  const context = useContext(ReadOnlyContext);
  if (context === undefined) {
    throw new Error('useReadOnly must be used within a ReadOnlyProvider');
  }
  return context;
}

export { ReadOnlyProvider, useReadOnly };

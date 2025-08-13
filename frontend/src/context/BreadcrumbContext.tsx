// src/contexts/BreadcrumbContext.tsx
import { createContext, useState, useContext, useCallback, ReactNode, useMemo } from 'react';
import type { JSX } from 'react';
import { Crumb } from '../config/interfaces';

// Interface for the context value
export interface BreadcrumbContextType {
  breadcrumbs: Crumb[];
  setBreadcrumbs: (newBreadcrumbs: Crumb[]) => void;
}

// Create context with an undefined initial value.
// The hook will throw if used outside a provider.
const BreadcrumbContext = createContext<BreadcrumbContextType | undefined>(undefined);

// Props for the provider
interface BreadcrumbProviderProps {
  readonly children: ReactNode;
  readonly initialBreadcrumbs?: Crumb[];
}

export function BreadcrumbProvider({
  children,
  initialBreadcrumbs = [],
}: BreadcrumbProviderProps): JSX.Element {
  const [breadcrumbs, setBreadcrumbsState] = useState<Crumb[]>(initialBreadcrumbs);

  const setBreadcrumbs = useCallback((newBreadcrumbs: Crumb[]) => {
    setBreadcrumbsState(newBreadcrumbs);
  }, []);

  const value: BreadcrumbContextType = useMemo(
    () => ({ breadcrumbs, setBreadcrumbs }),
    [breadcrumbs, setBreadcrumbs],
  );

  return <BreadcrumbContext.Provider value={value}>{children}</BreadcrumbContext.Provider>;
}

BreadcrumbProvider.defaultProps = {
  initialBreadcrumbs: [],
};

// Custom hook to consume the BreadcrumbContext
export const useBreadcrumb = (): BreadcrumbContextType => {
  const context = useContext(BreadcrumbContext);
  if (context === undefined) {
    throw new Error('useBreadcrumb must be used within a BreadcrumbProvider');
  }
  return context; // TypeScript knows this is BreadcrumbContextType due to the check
};

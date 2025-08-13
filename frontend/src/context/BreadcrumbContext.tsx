import { createContext, useState, useContext, ReactNode, useMemo } from 'react';
import type { JSX } from 'react';
import { Crumb } from '../config/interfaces';

export interface BreadcrumbContextType {
  breadcrumbs: Crumb[];
  setBreadcrumbs: (newBreadcrumbs: Crumb[]) => void;
}

const BreadcrumbContext = createContext<BreadcrumbContextType | undefined>(undefined);

interface BreadcrumbProviderProps {
  readonly children: ReactNode;
  readonly initialBreadcrumbs?: Crumb[];
}

export function BreadcrumbProvider({
  children,
  initialBreadcrumbs = [],
}: BreadcrumbProviderProps): JSX.Element {
  const [breadcrumbs, setBreadcrumbsState] = useState<Crumb[]>(initialBreadcrumbs);

  const value: BreadcrumbContextType = useMemo(
    () => ({ breadcrumbs, setBreadcrumbs: setBreadcrumbsState }),
    [breadcrumbs, setBreadcrumbsState],
  );

  return <BreadcrumbContext.Provider value={value}>{children}</BreadcrumbContext.Provider>;
}

BreadcrumbProvider.defaultProps = {
  initialBreadcrumbs: [],
};

export const useBreadcrumb = (): BreadcrumbContextType => {
  const context = useContext(BreadcrumbContext);
  if (context === undefined) {
    throw new Error('useBreadcrumb must be used within a BreadcrumbProvider');
  }
  return context;
};

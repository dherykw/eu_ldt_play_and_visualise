import { createContext, useContext, useMemo, useState } from 'react';

export interface SelectedExecution {
  layerId: string;
  executionId: string;
}

interface BatchExecutionsContextType {
  selectedExecution: SelectedExecution | null;
  setSelectedExecution: React.Dispatch<React.SetStateAction<SelectedExecution | null>>;
  isBatchLoading: boolean;
  setIsBatchLoading: React.Dispatch<React.SetStateAction<boolean>>;
}

const BatchExecutionsContext = createContext<BatchExecutionsContextType | undefined>(undefined);

export function BatchExecutionsProvider({ children }: { readonly children: React.ReactNode }) {
  const [selectedExecution, setSelectedExecution] = useState<SelectedExecution | null>(null);
  const [isBatchLoading, setIsBatchLoading] = useState(false);

  const value = useMemo(
    () => ({ selectedExecution, setSelectedExecution, isBatchLoading, setIsBatchLoading }),
    [selectedExecution, isBatchLoading],
  );

  return (
    <BatchExecutionsContext.Provider value={value}>{children}</BatchExecutionsContext.Provider>
  );
}

export function useBatchExecutions(): BatchExecutionsContextType {
  const context = useContext(BatchExecutionsContext);
  if (!context) {
    throw new Error('useBatchExecutions must be used within a BatchExecutionsProvider');
  }
  return context;
}

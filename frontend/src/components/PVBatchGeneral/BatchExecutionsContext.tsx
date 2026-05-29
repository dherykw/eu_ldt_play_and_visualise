import { createContext, useCallback, useContext, useMemo, useState } from 'react';

export interface SelectedExecution {
  layerId: string;
  executionId: string;
}

export type SelectedExecutions = Record<string, string>;

interface BatchExecutionsContextType {
  selectedExecution: SelectedExecution | null;
  selectedExecutions: SelectedExecutions;
  setSelectedExecution: (execution: SelectedExecution | null) => void;
  setSelectedExecutions: (executions: SelectedExecutions) => void;
  isBatchLoading: boolean;
  setIsBatchLoading: React.Dispatch<React.SetStateAction<boolean>>;
}

const BatchExecutionsContext = createContext<BatchExecutionsContextType | undefined>(undefined);

export function BatchExecutionsProvider({ children }: { readonly children: React.ReactNode }) {
  const [selectedExecutions, setSelectedExecutionsState] = useState<SelectedExecutions>({});
  const [isBatchLoading, setIsBatchLoading] = useState(false);

  const selectedExecution = useMemo(() => {
    const entries = Object.entries(selectedExecutions);
    if (entries.length === 0) return null;
    const [layerId, executionId] = entries[entries.length - 1];
    return { layerId, executionId };
  }, [selectedExecutions]);

  const setSelectedExecution = useCallback((execution: SelectedExecution | null) => {
    if (!execution) {
      setSelectedExecutionsState({});
    } else {
      setSelectedExecutionsState((prev) => ({
        ...prev,
        [execution.layerId]: execution.executionId,
      }));
    }
  }, []);

  const setSelectedExecutions = useCallback((executions: SelectedExecutions) => {
    setSelectedExecutionsState(executions);
  }, []);

  const value = useMemo(
    () => ({
      selectedExecution,
      selectedExecutions,
      setSelectedExecution,
      setSelectedExecutions,
      isBatchLoading,
      setIsBatchLoading,
    }),
    [
      selectedExecution,
      selectedExecutions,
      setSelectedExecution,
      setSelectedExecutions,
      isBatchLoading,
    ],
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

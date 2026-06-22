import { createContext, useCallback, useContext, useMemo, useState } from 'react';

export interface PlotExecution {
  plotId: string;
  executionId: string;
}

interface BatchPlotContextType {
  plotExecutions: PlotExecution[];
  setPlotExecution: (plotId: string, executionId: string) => void;
  removePlotExecution: (plotId: string) => void;
}

const BatchPlotContext = createContext<BatchPlotContextType | undefined>(undefined);

export function BatchPlotProvider({ children }: { readonly children: React.ReactNode }) {
  const [plotExecutions, setPlotExecutions] = useState<PlotExecution[]>([]);

  const setPlotExecution = useCallback((plotId: string, executionId: string) => {
    setPlotExecutions((prev) => {
      const index = prev.findIndex((e) => e.plotId === plotId);
      if (index !== -1) {
        const updated = [...prev];
        updated[index] = { plotId, executionId };
        return updated;
      }
      return [...prev, { plotId, executionId }];
    });
  }, []);

  const removePlotExecution = useCallback((plotId: string) => {
    setPlotExecutions((prev) => prev.filter((e) => e.plotId !== plotId));
  }, []);

  const value = useMemo(
    () => ({ plotExecutions, setPlotExecution, removePlotExecution }),
    [plotExecutions, setPlotExecution, removePlotExecution],
  );

  return <BatchPlotContext.Provider value={value}>{children}</BatchPlotContext.Provider>;
}

export function useBatchPlot(): BatchPlotContextType {
  const context = useContext(BatchPlotContext);
  if (!context) {
    throw new Error('useBatchPlot must be used within a BatchPlotProvider');
  }
  return context;
}

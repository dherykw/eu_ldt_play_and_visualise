import { Box, CircularProgress, Typography, useTheme } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApiService } from '../../context/ApiServiceContext';
import PVBatch from '../PVBatch/PVBatch';
import { useBatchPlot } from '../PVBatchGeneral/BatchPlotContext';

interface BatchData {
  parameters: { id: string; name: string; type: string; unit: string; values: string[] }[];
  executions: { id: string; parameters: { id: string; value: string }[] }[];
}

export interface PVBatchPlotProps {
  readonly plotId: string;
  readonly dataLayerId: string;
  readonly savedBatchExecutionId?: string;
}

export default function PVBatchPlot({
  plotId,
  dataLayerId,
  savedBatchExecutionId,
}: PVBatchPlotProps): React.ReactElement {
  const apiService = useApiService();
  const { setPlotExecution } = useBatchPlot();
  const [batchData, setBatchData] = useState<BatchData | null>(null);
  const [isFetchingBatch, setIsFetchingBatch] = useState(true);
  const selectedValuesRef = useRef<Record<string, string>>({});
  const theme = useTheme();
  const { t } = useTranslation();

  useEffect(() => {
    const fetchBatch = async () => {
      try {
        const response = await apiService.request<{ batch?: BatchData }>(
          `dataLayers/${dataLayerId}/updateLayer?type=geo`,
          'GET',
        );
        if (response.batch) {
          setBatchData(response.batch);
          const savedExecution = savedBatchExecutionId
            ? response.batch.executions.find((e) => e.id === savedBatchExecutionId)
            : null;
          response.batch.parameters.forEach((p) => {
            const savedParam = savedExecution?.parameters.find((ep) => ep.id === p.id);
            selectedValuesRef.current[p.id] = savedParam ? savedParam.value : p.values[0];
          });
          if (savedExecution) {
            setPlotExecution(plotId, savedExecution.id);
          }
        }
      } catch {
        // Silently fail
      } finally {
        setIsFetchingBatch(false);
      }
    };

    fetchBatch();
  }, [dataLayerId, apiService, savedBatchExecutionId, plotId, setPlotExecution]);

  const findMatchingExecution = () => {
    if (!batchData) return null;

    const allParamsSelected = batchData.parameters.every((p) => p.id in selectedValuesRef.current);
    if (!allParamsSelected) return null;

    return batchData.executions.find((execution) =>
      execution.parameters.every((ep) => selectedValuesRef.current[ep.id] === ep.value),
    );
  };

  const handleSliderChange = (parameterId: string, value: string) => {
    selectedValuesRef.current[parameterId] = value;

    const matchingExecution = findMatchingExecution();
    if (matchingExecution) {
      setPlotExecution(plotId, matchingExecution.id);
    }
  };

  if (isFetchingBatch) {
    return <CircularProgress size="14px" />;
  }

  if (!batchData) {
    return <></>;
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, marginBottom: '8px' }}>
        <Typography
          sx={{
            ...theme.typography.buttonBold,
            color: '#52585B',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          {t('common.batch')}
        </Typography>
      </Box>

      <PVBatch
        parameters={batchData.parameters}
        onChange={handleSliderChange}
        initialValues={selectedValuesRef.current}
      />
    </Box>
  );
}

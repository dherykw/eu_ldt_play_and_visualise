import { Box, CircularProgress, Typography, useTheme } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapBatchData } from '../Maps/maps.interfaces';
import PVBatch from '../PVBatch/PVBatch';
import { useBatchExecutions } from './BatchExecutionsContext';

export interface PVBatchGeneralProps {
  readonly batchData: MapBatchData[];
  readonly savedBatchExecutionId?: string;
}
export default function PVBatchGeneral({
  batchData,
  savedBatchExecutionId,
}: PVBatchGeneralProps): React.ReactElement {
  const selectedValuesRef = useRef<Record<string, Record<string, string>>>({});
  const { setSelectedExecution, isBatchLoading, setIsBatchLoading } = useBatchExecutions();
  const [loadingBatchId, setLoadingBatchId] = useState<string | null>(null);

  useEffect(() => {
    if (!isBatchLoading) {
      setLoadingBatchId(null);
    }
  }, [isBatchLoading]);
  const theme = useTheme();
  const { t } = useTranslation();

  if (Object.keys(selectedValuesRef.current).length === 0) {
    batchData.forEach((batch) => {
      selectedValuesRef.current[batch.id] = {};

      const savedExecution = savedBatchExecutionId
        ? batch.batch.executions.find((e) => e.id === savedBatchExecutionId)
        : null;

      batch.batch.parameters.forEach((p) => {
        const savedParam = savedExecution?.parameters.find((ep) => ep.id === p.id);
        selectedValuesRef.current[batch.id][p.id] = savedParam ? savedParam.value : p.values[0];
      });
    });
  }

  const findMatchingExecution = (batchId: string) => {
    const batch = batchData.find((b) => b.id === batchId);
    if (!batch) return null;

    const selectedParams = selectedValuesRef.current[batchId];
    if (!selectedParams) return null;

    const allParamsSelected = batch.batch.parameters.every((p) => p.id in selectedParams);
    if (!allParamsSelected) return null;

    return batch.batch.executions.find((execution) =>
      execution.parameters.every((ep) => selectedParams[ep.id] === ep.value),
    );
  };

  const handleSliderChange = (batchId: string) => (parameterId: string, value: string) => {
    if (!selectedValuesRef.current[batchId]) {
      selectedValuesRef.current[batchId] = {};
    }
    selectedValuesRef.current[batchId][parameterId] = value;

    const matchingExecution = findMatchingExecution(batchId);
    if (matchingExecution) {
      setLoadingBatchId(batchId);
      setIsBatchLoading(true);
      setSelectedExecution({ layerId: batchId, executionId: matchingExecution.id });
    }
  };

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
        {loadingBatchId !== null && <CircularProgress size="14px" />}
      </Box>

      <Box>
        {batchData.map((batch) => (
          <PVBatch
            key={batch.id}
            parameters={batch.batch.parameters}
            onChange={handleSliderChange(batch.id)}
            disabled={loadingBatchId === batch.id}
            initialValues={selectedValuesRef.current[batch.id]}
          />
        ))}
      </Box>
    </Box>
  );
}

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionDetails, AccordionSummary, Box, Typography } from '@mui/material';
import { useRef, useState } from 'react';
import { MapBatchData } from '../Maps/maps.interfaces';
import PVBatch from '../PVBatch/PVBatch';

export interface PVBatchGeneralProps {
  readonly batchData: MapBatchData[];
}
export default function PVBatchGeneral({ batchData }: PVBatchGeneralProps): React.ReactElement {
  const selectedValuesRef = useRef<Record<string, Record<string, string>>>({});
  const [selectedExecutionId, setSelectedExecutionId] = useState<string | null>(null);
  console.log('SELECTED EXECUTION', selectedExecutionId);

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
    setSelectedExecutionId(matchingExecution ? matchingExecution.id : null);
  };

  return (
    <Box>
      <Accordion>
        <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ margin: '0px' }}>
          <Typography sx={{ margin: '0px' }}>Batch</Typography>
        </AccordionSummary>
        <AccordionDetails>
          {batchData.map((batch) => (
            <PVBatch
              key={batch.id}
              parameters={batch.batch.parameters}
              onChange={handleSliderChange(batch.id)}
            />
          ))}
        </AccordionDetails>
      </Accordion>
    </Box>
  );
}

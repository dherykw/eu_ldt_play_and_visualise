import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import PVSlider from '../PVSlider/PVSlider';

export interface PVBatchParameter {
  id: string;
  name: string;
  type: string;
  unit: string;
  values: string[];
}

export interface PVBatchProps {
  readonly parameters: PVBatchParameter[];
  readonly onChange?: (parameterId: string, value: string) => void;
}

function PVBatchSlider({
  parameter,
  onChange,
}: {
  readonly parameter: PVBatchParameter;
  readonly onChange?: (parameterId: string, value: string) => void;
}): React.ReactElement {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    onChange?.(parameter.id, parameter.values[0]);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Box>
      <Typography variant="body2" data-testid={`pv-batch-value-${parameter.id}`}>
        {parameter.name}: {parameter.values[index]} {parameter.unit}
      </Typography>
      <PVSlider
        value={index}
        onChange={(_event, newValue) => {
          const newIndex = newValue as number;
          setIndex(newIndex);
          onChange?.(parameter.id, parameter.values[newIndex]);
        }}
        min={0}
        max={parameter.values.length - 1}
        step={1}
        aria-label={`batch-slider-${parameter.id}`}
        data-testid={`pv-batch-slider-${parameter.id}`}
      />
    </Box>
  );
}

export default function PVBatch({ parameters, onChange }: PVBatchProps): React.ReactElement {
  return (
    <Box>
      {parameters.map((parameter) => (
        <PVBatchSlider key={parameter.id} parameter={parameter} onChange={onChange} />
      ))}
    </Box>
  );
}

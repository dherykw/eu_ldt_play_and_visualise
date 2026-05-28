import { useTheme } from '@mui/material';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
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
  readonly disabled?: boolean;
  readonly initialValues?: Record<string, string>;
}

function PVBatchSlider({
  parameter,
  onChange,
  disabled,
  initialValue,
}: {
  readonly parameter: PVBatchParameter;
  readonly onChange?: (parameterId: string, value: string) => void;
  readonly disabled?: boolean;
  readonly initialValue?: string;
}): React.ReactElement {
  const getInitialIndex = () => {
    if (!initialValue) return 0;
    const idx = parameter.values.indexOf(initialValue);
    return idx >= 0 ? idx : 0;
  };

  const [index, setIndex] = useState(getInitialIndex);

  const theme = useTheme();

  return (
    <Box>
      <Typography
        sx={{ ...theme.typography.bodySmall, color: '#52585B' }}
        data-testid={`pv-batch-value-${parameter.id}`}
      >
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
        disabled={disabled}
        valueLabelDisplay="off"
        aria-label={`batch-slider-${parameter.id}`}
        data-testid={`pv-batch-slider-${parameter.id}`}
      />
    </Box>
  );
}

export default function PVBatch({
  parameters,
  onChange,
  disabled,
  initialValues,
}: PVBatchProps): React.ReactElement {
  return (
    <Box>
      {parameters.map((parameter) => (
        <PVBatchSlider
          key={parameter.id}
          parameter={parameter}
          onChange={onChange}
          disabled={disabled}
          initialValue={initialValues?.[parameter.id]}
        />
      ))}
    </Box>
  );
}

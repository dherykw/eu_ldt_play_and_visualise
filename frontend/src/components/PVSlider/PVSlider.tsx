// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import Box from '@mui/material/Box';
import Slider from '@mui/material/Slider';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { useMemo } from 'react';
import getComponentStyles from '../../theme/getComponentStyles';

export interface PVSliderMark {
  value: number;
  label?: string;
}

export interface PVSliderProps {
  readonly value: number;
  readonly onChange: (event: Event, value: number | number[]) => void;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly marks?: boolean | PVSliderMark[];
  readonly label?: string;
  readonly disabled?: boolean;
  readonly valueLabelDisplay?: 'on' | 'auto' | 'off';
  readonly 'aria-label'?: string;
  readonly 'data-testid'?: string;
  readonly variants?: {
    scope?: string;
  };
}

export default function PVSlider(props: PVSliderProps) {
  const {
    value,
    onChange,
    min = 0,
    max = 100,
    step = 1,
    marks = true,
    label,
    disabled = false,
    valueLabelDisplay = 'auto',
    'aria-label': ariaLabel,
    'data-testid': dataTestId,
    variants = {},
  } = props;

  const theme = useTheme();

  const sliderStyles = getComponentStyles(theme, 'PVSlider', {
    ...variants,
  });

  const computedMarks = useMemo(() => {
    if (marks === true) {
      const range = max - min;
      const count = Math.round(range / step);
      const maxPosition = range * 0.98;
      return Array.from({ length: count + 1 }, (_, i) => ({
        value: min + (i / count) * maxPosition,
      }));
    }
    return marks;
  }, [marks, min, max, step]);

  return (
    <Box data-testid={dataTestId}>
      {label && <Typography gutterBottom>{label}</Typography>}
      <Slider
        sx={sliderStyles}
        value={value}
        onChange={onChange}
        min={min}
        max={max}
        step={step}
        marks={computedMarks}
        disabled={disabled}
        valueLabelDisplay={valueLabelDisplay}
        aria-label={ariaLabel}
      />
    </Box>
  );
}

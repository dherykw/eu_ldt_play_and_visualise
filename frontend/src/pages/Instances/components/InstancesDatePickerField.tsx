// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { Box } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { Dayjs } from 'dayjs';
import 'dayjs/locale/es';

interface InstancesDatePickerFieldProps {
  readonly label: string;
  readonly value: Dayjs | null;
  readonly onChange: (newValue: Dayjs | null) => void;
  readonly error?: string;
  readonly minDate?: Dayjs;
  readonly required?: boolean;
}

function InstancesDatePickerField({
  label,
  value,
  onChange,
  error = '',
  minDate,
  required = true,
}: InstancesDatePickerFieldProps) {
  return (
    <Box sx={{ width: '318px' }}>
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
        <DatePicker
          label={label}
          value={value}
          onChange={onChange}
          minDate={minDate}
          slotProps={{
            textField: {
              sx: { height: '48px', width: '100%' },
              error: !!error,
              helperText: error,
              required,
            },
          }}
        />
      </LocalizationProvider>
    </Box>
  );
}

export default InstancesDatePickerField;

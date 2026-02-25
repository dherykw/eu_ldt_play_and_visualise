// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { Box } from '@mui/material';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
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
    <Box sx={{ width: '100%' }}>
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
        <DatePicker
          label={label}
          value={value}
          onChange={onChange}
          minDate={minDate}
          slotProps={{
            textField: {
              sx: {
                width: '100%',
                backgroundColor: '#fff',
                '& .MuiInputBase-root': {
                  height: '48px !important',
                  minHeight: '48px !important',
                  maxHeight: '48px !important',
                  backgroundColor: '#fff',
                  color: '#21272A',
                },
                '& .MuiOutlinedInput-root': {
                  height: '48px !important',
                  minHeight: '48px !important',
                  maxHeight: '48px !important',
                },
                '& .MuiPickersInputBase-root': {
                  height: '48px !important',
                  minHeight: '48px !important',
                  maxHeight: '48px !important',
                  backgroundColor: '#fff',
                  color: '#21272A',
                },
                '& .MuiPickersOutlinedInput-root': {
                  height: '48px !important',
                  minHeight: '48px !important',
                  maxHeight: '48px !important',
                  backgroundColor: '#fff',
                  color: '#21272A',
                },
                '& .MuiPickersInputBase-sectionContent': {
                  color: '#21272A !important',
                  opacity: 1,
                  textTransform: 'lowercase',
                },
                '& .MuiPickersSectionList-root': {
                  color: '#21272A !important',
                  opacity: 1,
                },
                '& .MuiPickersInputBase-sectionsContainer': {
                  color: '#21272A !important',
                  opacity: 1,
                },
                '& .MuiPickersOutlinedInput-sectionsContainer': {
                  color: '#21272A !important',
                  opacity: 1,
                },
                '& .MuiSvgIcon-root': {
                  color: '#21272A',
                },
                '& .MuiInputLabel-root': {
                  color: '#3F484A',
                },
                '& .MuiInputLabel-root.Mui-focused': {
                  color: '#3F484A',
                },
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#6F797A',
                },
                '& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#6F797A',
                },
                '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#6F797A',
                },
                '& .MuiPickersOutlinedInput-notchedOutline': {
                  borderColor: '#6F797A',
                },
                '& .MuiPickersOutlinedInput-root:hover .MuiPickersOutlinedInput-notchedOutline': {
                  borderColor: '#6F797A',
                },
                '& .MuiPickersOutlinedInput-root.Mui-focused .MuiPickersOutlinedInput-notchedOutline':
                  {
                    borderColor: '#6F797A',
                  },
              },
              error: !!error,
              helperText: error,
              required,
              InputLabelProps: { shrink: true },
            },
          }}
        />
      </LocalizationProvider>
    </Box>
  );
}

export default InstancesDatePickerField;

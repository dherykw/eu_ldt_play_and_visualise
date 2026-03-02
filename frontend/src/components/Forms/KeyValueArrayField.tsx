// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import { Box, Button, IconButton, Stack, TextField, Typography } from '@mui/material';
import {
  ArrayPath,
  Control,
  Controller,
  FieldArray,
  FieldValues,
  Path,
  useFieldArray,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { inputStyleSx } from '../../assets/styles/ComponentStyles';

interface KeyValueInputFieldProps<TFormValues extends FieldValues> {
  readonly control: Control<TFormValues>;
  readonly name: Path<TFormValues>;
  readonly label: string;
  readonly placeholder: string;
  readonly 'data-testid': string;
  readonly sx?: object;
}

function KeyValueInputField<TFormValues extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  'data-testid': dataTestId,
  sx,
}: KeyValueInputFieldProps<TFormValues>) {
  const { t } = useTranslation();

  return (
    <Controller
      name={name}
      control={control}
      rules={{ required: t('common.required_field') }}
      render={({ field: { onChange, onBlur, value, ref }, fieldState: { error } }) => (
        <TextField
          label={label}
          placeholder={placeholder}
          variant="outlined"
          size="small"
          margin="dense"
          error={!!error}
          helperText={error?.message}
          onChange={onChange}
          onBlur={onBlur}
          value={value}
          inputRef={ref}
          slotProps={{
            input: { sx: inputStyleSx },
            inputLabel: { shrink: true },
            htmlInput: { 'data-testid': dataTestId },
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              height: '56px !important',
              minHeight: '56px',
            },
            '& .MuiOutlinedInput-input': {
              height: 'auto',
              padding: '16px 14px',
            },
            ...sx,
          }}
        />
      )}
    />
  );
}

interface KeyValueArrayFieldProps<
  TFormValues extends FieldValues,
  TName extends ArrayPath<TFormValues>,
> {
  readonly control: Control<TFormValues>;
  readonly name: TName;
  readonly label: string;
}

function KeyValueArrayField<TFormValues extends FieldValues, TName extends ArrayPath<TFormValues>>({
  control,
  name,
  label,
}: KeyValueArrayFieldProps<TFormValues, TName>) {
  const { t } = useTranslation();
  const { fields, append, remove } = useFieldArray({
    control,
    name,
  });

  const handleAppend = () => {
    append({ key: '', value: '' } as FieldArray<TFormValues, TName>);
  };

  const buttonStyles = {
    borderRadius: '8px',
    padding: '10px 16px 10px 12px',
    gap: '8px',
    background: 'none',
    border: 'none',
    color: '#004494',
    textTransform: 'none',
    fontSize: '14px',
    fontWeight: 700,
    '&:hover': {
      background: 'rgba(0, 0, 0, 0.04)',
    },
  };

  return (
    <Box data-testid={`${name}-field`}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography sx={{ fontWeight: 600, fontSize: '14px', color: '#1D1B20' }}>
          {label}
        </Typography>
        <Button
          onClick={handleAppend}
          data-testid={`${name}-add-button`}
          sx={buttonStyles}
          startIcon={<AddOutlinedIcon fontSize="small" />}
        >
          {t('common.addHeader')}
        </Button>
      </Box>
      <Stack spacing={1}>
        {fields.map((item, index) => (
          <Stack direction="row" spacing={1} key={`${item.id}-${index}`} alignItems="flex-start">
            <KeyValueInputField
              control={control}
              name={`${name}.${index}.key` as Path<TFormValues>}
              label={t('common.key') + ' *'}
              placeholder={t('common.keyName')}
              data-testid={`${name}-key-${index}`}
              sx={{ maxWidth: '570px', width: '100%', flex: 1 }}
            />
            <KeyValueInputField
              control={control}
              name={`${name}.${index}.value` as Path<TFormValues>}
              label={t('common.value') + ' *'}
              placeholder={t('common.value')}
              data-testid={`${name}-value-${index}`}
              sx={{ maxWidth: '570px', width: '100%', flex: 1 }}
            />

            <IconButton
              aria-label={t('common.delete')}
              onClick={() => remove(index)}
              data-testid={`${name}-delete-${index}`}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#21272A',
                mt: '7px !important',
              }}
            >
              <DeleteOutlineOutlinedIcon />
            </IconButton>
          </Stack>
        ))}
      </Stack>
    </Box>
  );
}

export default KeyValueArrayField;

KeyValueInputField.defaultProps = {
  sx: {},
};

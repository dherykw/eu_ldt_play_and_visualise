// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import DeleteIcon from '@mui/icons-material/Delete';
import { Box, IconButton, Stack, TextField, Typography } from '@mui/material';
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
import PVButton from '../PVButton/PVButton';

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
            input: { className: 'input-style' },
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

  return (
    <Box data-testid={`${name}-field`}>
      <Typography variant="subtitle1" gutterBottom>
        {label}
      </Typography>
      <Stack spacing={1} sx={{ mt: 1 }}>
        {fields.map((item, index) => (
          <Stack direction="row" spacing={1} key={`${item.id}-${index}`} alignItems="flex-start">
            <KeyValueInputField
              control={control}
              name={`${name}.${index}.key` as Path<TFormValues>}
              label={t('common.key') + ' *'}
              placeholder={t('common.key')}
              data-testid={`${name}-key-${index}`}
              sx={{ flex: '1 1 30%' }}
            />
            <KeyValueInputField
              control={control}
              name={`${name}.${index}.value` as Path<TFormValues>}
              label={t('common.value') + ' *'}
              placeholder={t('common.value')}
              data-testid={`${name}-value-${index}`}
              sx={{ flex: '1 1 70%' }}
            />

            <IconButton
              aria-label={t('common.delete')}
              onClick={() => remove(index)}
              color="error"
              data-testid={`${name}-delete-${index}`}
              sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <DeleteIcon />
            </IconButton>
          </Stack>
        ))}
      </Stack>

      <PVButton
        onClick={handleAppend}
        data-testid={`${name}-add-button`}
        variants={{ type: 'primary', scope: 'add' }}
      >
        <AddCircleOutlineIcon fontSize="small" />
        {t('common.add')}
      </PVButton>
    </Box>
  );
}

export default KeyValueArrayField;

KeyValueInputField.defaultProps = {
  sx: {},
};

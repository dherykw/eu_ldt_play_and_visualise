import {
  useFieldArray,
  Controller,
  Control,
  FieldValues,
  Path,
  ArrayPath,
  FieldArray,
} from 'react-hook-form';
import { Box, TextField, Button, IconButton, Typography, Stack } from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import DeleteIcon from '@mui/icons-material/Delete';
import { useTranslation } from 'react-i18next';

interface KeyValueArrayFieldProps<
  TFormValues extends FieldValues,
  TName extends ArrayPath<TFormValues>,
> {
  control: Control<TFormValues>;
  name: TName;
  label: string;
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
    <Box sx={{ p: 2 }} data-testid={`${name}-field`}>
      <Typography variant="subtitle1" gutterBottom>
        {label}
      </Typography>
      <Stack spacing={2}>
        {fields.map((item, index) => (
          <Stack direction="row" spacing={2} key={item.id} alignItems="flex-start">
            <Controller
              name={`${name}.${index}.key` as Path<TFormValues>}
              control={control}
              rules={{ required: t('common.required_field') }}
              render={({ field: { onChange, onBlur, value, ref }, fieldState: { error } }) => (
                <TextField
                  label={t('common.key')}
                  placeholder={t('common.key')}
                  variant="outlined"
                  size="small"
                  margin="dense"
                  error={!!error}
                  helperText={error?.message || ' '}
                  onChange={onChange}
                  onBlur={onBlur}
                  value={value}
                  inputRef={ref}
                  sx={{ flex: '1 1 30%' }}
                  slotProps={{
                    formHelperText: { sx: { minHeight: '1.25em' } },
                    inputLabel: { shrink: true },
                    htmlInput: { 'data-testid': `${name}-key-${index}` },
                  }}
                />
              )}
            />

            <Controller
              name={`${name}.${index}.value` as Path<TFormValues>}
              control={control}
              rules={{ required: t('common.required_field') }}
              render={({ field: { onChange, onBlur, value, ref }, fieldState: { error } }) => (
                <TextField
                  label={t('common.value')}
                  placeholder={t('common.value')}
                  variant="outlined"
                  size="small"
                  margin="dense"
                  error={!!error}
                  helperText={error?.message || ' '}
                  onChange={onChange}
                  onBlur={onBlur}
                  value={value}
                  inputRef={ref}
                  sx={{ flex: '1 1 60%' }}
                  slotProps={{
                    formHelperText: { sx: { minHeight: '1.25em' } },
                    inputLabel: { shrink: true },
                    htmlInput: { 'data-testid': `${name}-value-${index}` },
                  }}
                />
              )}
            />

            <IconButton
              aria-label={t('common.delete')}
              onClick={() => remove(index)}
              color="error"
              data-testid={`${name}-delete-${index}`}
            >
              <DeleteIcon />
            </IconButton>
          </Stack>
        ))}
      </Stack>

      <Button
        type="button"
        variant="text"
        startIcon={<AddCircleOutlineIcon />}
        onClick={handleAppend}
        sx={{ mt: 2 }}
        data-testid={`${name}-add-button`}
      >
        {t('common.add')}
      </Button>
    </Box>
  );
}

export default KeyValueArrayField;

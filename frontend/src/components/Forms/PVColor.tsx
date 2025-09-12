import {
  Box,
  Button,
  TextFieldProps as MTP,
  InputProps as MuiInputProps,
  Popover,
  SxProps,
  TextField,
  Theme,
} from '@mui/material';
import React from 'react';
import {
  Control,
  Controller,
  FieldValues,
  Path,
  PathValue,
  RegisterOptions as RHFRO,
} from 'react-hook-form';
import { Sketch } from '@uiw/react-color';
import { useTranslation } from 'react-i18next';

type BaseR<TF extends FieldValues, TN extends Path<TF>> = RHFRO<TF, TN>;

type CtrlR<TF extends FieldValues, TN extends Path<TF>> = Omit<BaseR<TF, TN>, 'disabled'>;

interface ExplicitMuiProps {
  variant?: MTP['variant'];
  size?: MTP['size'];
  color?: MTP['color'];
  disabled?: MTP['disabled'];
  multiline?: MTP['multiline'];
  rows?: MTP['rows'];
  InputProps?: Partial<MuiInputProps>;
  sx?: SxProps<Theme>;
  placeholder?: string;
}

interface Props<TF extends FieldValues, TN extends Path<TF> = Path<TF>> {
  readonly name: TN;
  readonly control: Control<TF>;
  readonly label: string;
  readonly rules?: CtrlR<TF, TN>;
  readonly defVal?: PathValue<TF, TN>;
  readonly muiProps?: ExplicitMuiProps;
}

function PVColor<TF extends FieldValues, TN extends Path<TF> = Path<TF>>({
  name,
  control,
  label,
  rules,
  defVal,
  muiProps,
}: Props<TF, TN>): React.ReactElement {
  const { t } = useTranslation();
  const { variant, size, color, disabled, multiline, rows, InputProps, sx } = muiProps ?? {};

  const defaultSx = { margin: 0, ...sx };
  const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
  const [draft, setDraft] = React.useState<string>(String(defVal ?? '#000000ff'));
  const fieldHeight = (size ?? 'small') === 'small' ? 40 : 56;

  const mergedInputProps: Partial<MuiInputProps> = {
    readOnly: true,
    sx: {
      '& .MuiInputBase-root': { position: 'relative', minHeight: fieldHeight },
      '& .MuiInputAdornment-root': { margin: 0 },
    },
    ...InputProps,
  };

  const openPicker = (value: string) => (e: React.MouseEvent<HTMLElement>) => {
    setDraft(value || String(defVal ?? '#000000ff'));
    setAnchorEl(e.currentTarget);
  };

  const cancelPicker = (value: string) => () => {
    setDraft(value || String(defVal ?? '#000000ff'));
    setAnchorEl(null);
  };

  const applyPicker = (onChange: (v: string) => void) => () => {
    onChange(draft);
    setAnchorEl(null);
  };

  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={defVal}
      render={({ field, fieldState }) => (
        <>
          <TextField
            name={field.name}
            value={field.value ?? ''}
            onBlur={field.onBlur}
            inputRef={field.ref}
            label={label}
            fullWidth
            margin="none"
            error={!!fieldState.error}
            helperText={fieldState.error?.message}
            variant={variant ?? 'outlined'}
            size={size ?? 'small'}
            color={color}
            disabled={disabled}
            multiline={multiline}
            rows={rows}
            placeholder={label}
            sx={defaultSx}
            onClick={openPicker(field.value)}
            slotProps={{
              input: {
                ...mergedInputProps,
                startAdornment: (
                  <Box
                    sx={{
                      position: 'absolute',
                      inset: (size ?? 'small') === 'small' ? 10 : 12,
                      borderRadius: 1,
                      bgcolor: field.value || '#000000',
                      border: '1px solid rgba(0,0,0,0.2)',
                      pointerEvents: 'none',
                    }}
                  />
                ),
              },
              inputLabel: { shrink: true },
            }}
          />
          <Popover
            open={!!anchorEl}
            anchorEl={anchorEl}
            onClose={(_, reason) => {
              if (reason === 'backdropClick') return;
              cancelPicker(field.value)();
            }}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
          >
            <Box sx={{ p: 2 }}>
              <Sketch
                color={draft}
                onChange={(c) => setDraft(c.hexa ?? c.hex)}
                data-testid={`${field.name}-color-selector`}
              />
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 1 }}>
                <Button
                  variant="contained"
                  color="primary"
                  size="small"
                  onClick={applyPicker(field.onChange)}
                  sx={{ textTransform: 'none' }}
                >
                  {t('common.ok')}
                </Button>
                <Button
                  variant="outlined"
                  color="secondary"
                  size="small"
                  onClick={cancelPicker(field.value)}
                  sx={{ textTransform: 'none' }}
                >
                  {t('common.cancel')}
                </Button>
              </Box>
            </Box>
          </Popover>
        </>
      )}
    />
  );
}

PVColor.defaultProps = {
  rules: {},
  defVal: undefined,
  muiProps: {},
};

export default PVColor;

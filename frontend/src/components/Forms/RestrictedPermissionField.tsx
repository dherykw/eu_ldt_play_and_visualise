// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { ExpandMore } from '@mui/icons-material';
import CheckBoxIcon from '@mui/icons-material/CheckBox';
import CheckBoxOutlineBlankIcon from '@mui/icons-material/CheckBoxOutlineBlank';
import CloseIcon from '@mui/icons-material/Close';
import {
  Autocomplete,
  AutocompleteRenderInputParams,
  Box,
  Chip,
  IconButton,
  TextField,
  Tooltip,
  useTheme,
} from '@mui/material';
import React from 'react';
import { Control, Controller, FieldValues, Path } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { inputStyleSx } from '../../assets/styles/ComponentStyles';

interface PVSelectOption {
  value: string;
  label: string;
}

export function getFilteredOptions(
  fieldName: 'restricted_read' | 'restricted_write',
  userPermissions: string[] | undefined,
  restrictedWriteValue: string[],
) {
  const permissionOptions =
    userPermissions?.map((permission) => ({
      label: permission,
      value: permission,
    })) ?? [];

  const filteredOptions =
    fieldName === 'restricted_read'
      ? permissionOptions.filter((option) => !restrictedWriteValue.includes(option.value))
      : permissionOptions;

  return filteredOptions;
}

interface RestrictedPermissionFieldProps<T extends FieldValues> {
  readonly name: Path<T>;
  readonly isReadOnly: boolean;
  readonly readOnlyValue?: string[];
  readonly label: string;
  readonly placeholder: string;
  readonly control: Control<T>;
  readonly options: { label: string; value: string }[];
}

export function RestrictedPermissionField<T extends FieldValues>({
  name,
  isReadOnly,
  readOnlyValue,
  label,
  placeholder,
  control,
  options,
}: RestrictedPermissionFieldProps<T>): React.ReactElement {
  const { t } = useTranslation();
  const theme = useTheme();

  if (isReadOnly) {
    return (
      <Box sx={{ width: '100%' }}>
        <TextField
          label={label}
          value=""
          fullWidth
          placeholder={placeholder}
          slotProps={{
            input: { sx: inputStyleSx, readOnly: true },
            inputLabel: { shrink: true },
          }}
        />
        {readOnlyValue && readOnlyValue.length > 0 && (
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 1,
              mt: 1,
            }}
          >
            {readOnlyValue.map((value) => (
              <Tooltip key={value} title={value} placement="top">
                <Chip
                  label={`\u200E${value}`}
                  sx={{
                    maxWidth: '100%',
                    height: '32px',
                    borderRadius: '8px',
                    '&.MuiChip-root': {
                      backgroundColor: 'transparent',
                    },
                    '& .MuiChip-label': {
                      ...theme.typography.labelLarge,
                      direction: 'rtl',
                      textAlign: 'left',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      fontWeight: 400,
                    },
                    border: '1px solid #BFC8CA',
                  }}
                />
              </Tooltip>
            ))}
          </Box>
        )}
      </Box>
    );
  }

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const selectedValues = (field.value as string[]) ?? [];
        const selectedOptions = options.filter((opt) => selectedValues.includes(opt.value));

        const handleRemoveChip = (valueToRemove: string) => {
          field.onChange(selectedValues.filter((v) => v !== valueToRemove));
        };

        return (
          <Box sx={{ width: '100%' }}>
            <Autocomplete
              multiple
              options={options}
              disableCloseOnSelect
              noOptionsText={t('common.noOptions')}
              getOptionLabel={(option: PVSelectOption) => option.label}
              popupIcon={<ExpandMore />}
              value={selectedOptions}
              onChange={(_, newValue) => {
                field.onChange(newValue.map((opt) => opt.value));
              }}
              onBlur={field.onBlur}
              slotProps={{ chip: { sx: { display: 'none' } } }}
              renderOption={(renderProps, option) => {
                const isSelected = selectedValues.includes(option.value);
                const { key, ...restProps } = renderProps;
                return (
                  <Tooltip key={key} title={option.label} placement="left">
                    <Box
                      component="li"
                      // eslint-disable-next-line react/jsx-props-no-spreading
                      {...restProps}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                      }}
                    >
                      {isSelected ? (
                        <CheckBoxIcon sx={{ color: 'primary.main', fontSize: 20 }} />
                      ) : (
                        <CheckBoxOutlineBlankIcon sx={{ color: 'grey.400', fontSize: 20 }} />
                      )}
                      <Box
                        component="span"
                        sx={{
                          direction: 'rtl',
                          textAlign: 'left',
                          textOverflow: 'ellipsis',
                          overflow: 'hidden',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        &lrm;{option.label}
                      </Box>
                    </Box>
                  </Tooltip>
                );
              }}
              renderInput={(params: AutocompleteRenderInputParams) => (
                <TextField
                  // eslint-disable-next-line react/jsx-props-no-spreading
                  {...params}
                  label={label}
                  margin="none"
                  fullWidth
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                  placeholder={placeholder}
                  slotProps={{
                    input: {
                      ...params.InputProps,
                    },
                    inputLabel: {
                      shrink: true,
                    },
                  }}
                  sx={{
                    '& .MuiInputBase-root': {
                      height: '56px',
                      paddingRight: '14px',
                      paddingLeft: '10px',
                      boxSizing: 'border-box',
                      backgroundColor: 'white',
                    },
                    '& .MuiInputBase-input': {
                      paddingLeft: '40px',
                      lineHeight: '44px',
                      height: '44px',
                      boxSizing: 'border-box',
                      backgroundColor: 'white',
                    },
                  }}
                />
              )}
            />
            {selectedOptions.length > 0 && (
              <Box
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 1,
                  mt: 1,
                }}
              >
                {selectedOptions.map((option) => (
                  <Tooltip key={option.value} title={option.label} placement="top">
                    <Chip
                      label={`\u200E${option.label}`}
                      onDelete={() => handleRemoveChip(option.value)}
                      deleteIcon={
                        <IconButton size="small">
                          <CloseIcon fontSize="small" sx={{ color: '#3F484A' }} />
                        </IconButton>
                      }
                      sx={{
                        maxWidth: '100%',
                        height: '32px',
                        borderRadius: '8px',
                        '&.MuiChip-root': {
                          backgroundColor: 'transparent',
                        },
                        '& .MuiChip-label': {
                          ...theme.typography.labelLarge,
                          direction: 'rtl',
                          textAlign: 'left',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          fontWeight: 400,
                        },
                        border: '1px solid #BFC8CA',
                      }}
                    />
                  </Tooltip>
                ))}
              </Box>
            )}
          </Box>
        );
      }}
    />
  );
}

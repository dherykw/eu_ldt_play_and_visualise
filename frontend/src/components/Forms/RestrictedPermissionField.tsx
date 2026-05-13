// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Control } from 'react-hook-form';

import { inputStyleSx, multiSelectInputStyleSx } from '../../assets/styles/ComponentStyles';
import { MapsFormData } from '../../models/maps.model';
import TextField from '@mui/material/TextField';
import PVSelect from './PVSelect';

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

interface RestrictedPermissionFieldProps {
  readonly name: 'restricted_read' | 'restricted_write';
  readonly isReadOnly: boolean;
  readonly readOnlyValue?: string[];
  readonly label: string;
  readonly placeholder: string;
  readonly control: Control<MapsFormData>;
  readonly options: { label: string; value: string }[];
}

export function RestrictedPermissionField({
  name,
  isReadOnly,
  readOnlyValue,
  label,
  placeholder,
  control,
  options,
}: RestrictedPermissionFieldProps): React.ReactElement {
  if (isReadOnly) {
    return (
      <TextField
        label={label}
        value={readOnlyValue?.join(' ') ?? ''}
        disabled
        fullWidth
        multiline
        maxRows={5}
        slotProps={{
          input: { sx: inputStyleSx },
          inputLabel: { shrink: true },
        }}
      />
    );
  }

  return (
    <PVSelect
      name={name}
      control={control}
      multiple
      label={label}
      options={options}
      maxChips={10}
      textFieldProps={{
        fullWidth: true,
        placeholder,
        sx: multiSelectInputStyleSx,
      }}
      autocompleteProps={{
        disableCloseOnSelect: true,
      }}
    />
  );
}

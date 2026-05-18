// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useEffect } from 'react';
import { Control, FieldValues, Path, useController, useWatch } from 'react-hook-form';

interface RestrictedPermissionsOptions {
  label: string;
  value: string;
}

interface UseRestrictedPermissionsReturn {
  restrictedReadValue: string[];
  restrictedWriteValue: string[];
  readOptions: RestrictedPermissionsOptions[];
  writeOptions: RestrictedPermissionsOptions[];
}

export function useRestrictedPermissions<T extends FieldValues>(
  control: Control<T>,
  userPermissions?: string[],
): UseRestrictedPermissionsReturn {
  const restrictedReadValue = useWatch({ control, name: 'restricted_read' as Path<T> }) ?? [];
  const restrictedWriteValue = useWatch({ control, name: 'restricted_write' as Path<T> }) ?? [];

  const { field: restrictedReadField } = useController({
    name: 'restricted_read' as Path<T>,
    control,
  });

  useEffect(() => {
    const filteredRead = (restrictedReadValue as string[]).filter(
      (perm) => !(restrictedWriteValue as string[]).includes(perm),
    );
    if (filteredRead.length !== (restrictedReadValue as string[]).length) {
      restrictedReadField.onChange(filteredRead);
    }
  }, [restrictedWriteValue, restrictedReadValue, restrictedReadField]);

  const permissionOptions =
    userPermissions?.map((permission) => ({
      label: permission,
      value: permission,
    })) ?? [];

  const readOptions = permissionOptions.filter(
    (option) => !(restrictedWriteValue as string[]).includes(option.value),
  );

  const writeOptions = permissionOptions;

  return {
    restrictedReadValue: restrictedReadValue as string[],
    restrictedWriteValue: restrictedWriteValue as string[],
    readOptions,
    writeOptions,
  };
}

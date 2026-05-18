// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Box } from '@mui/material';
import React from 'react';
import { Control, FieldValues, Path } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useRestrictedPermissions } from '../../hooks/useRestrictedPermissions';
import { MapScopeEnum } from '../../models/maps.model';
import { RestrictedPermissionField } from './RestrictedPermissionField';

interface RestrictedScopeProps<T extends FieldValues> {
  readonly control: Control<T>;
  readonly scopeValue: string;
  readonly isReadOnly: boolean;
  readonly readOnlyRestrictedRead?: string[];
  readonly readOnlyRestrictedWrite?: string[];
  readonly userPermissions?: string[];
}

export function RestrictedScope<T extends FieldValues>({
  control,
  scopeValue,
  isReadOnly,
  readOnlyRestrictedRead,
  readOnlyRestrictedWrite,
  userPermissions,
}: RestrictedScopeProps<T>): React.ReactElement | null {
  const { t } = useTranslation();
  const { readOptions, writeOptions } = useRestrictedPermissions(control, userPermissions);

  if (scopeValue !== MapScopeEnum.RESTRICTED) {
    return null;
  }

  return (
    <>
      <Box sx={{ flex: '1 1 48%', maxWidth: '402px', minWidth: 0, marginTop: '16px' }}>
        <RestrictedPermissionField
          name={'restricted_read' as Path<T>}
          isReadOnly={isReadOnly}
          readOnlyValue={readOnlyRestrictedRead}
          label={t('common.restricted_read')}
          placeholder={t('common.restricted_read_placeholder')}
          control={control}
          options={readOptions}
        />
      </Box>
      <Box sx={{ flex: '1 1 48%', maxWidth: '402px', minWidth: 0, marginTop: '16px' }}>
        <RestrictedPermissionField
          name={'restricted_write' as Path<T>}
          isReadOnly={isReadOnly}
          readOnlyValue={readOnlyRestrictedWrite}
          label={t('common.restricted_write')}
          placeholder={t('common.restricted_write_placeholder')}
          control={control}
          options={writeOptions}
        />
      </Box>
    </>
  );
}

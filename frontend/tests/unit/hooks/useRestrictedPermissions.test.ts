// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, waitFor } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { useRestrictedPermissions } from '../../../src/hooks/useRestrictedPermissions';

describe('useRestrictedPermissions', () => {
  it('should return filtered read options excluding write permissions', () => {
    const { result: formResult } = renderHook(() =>
      useForm({
        defaultValues: {
          restricted_read: ['perm1', 'perm2'],
          restricted_write: ['perm3'],
        },
      }),
    );

    const userPermissions = ['perm1', 'perm2', 'perm3', 'perm4'];

    const { result } = renderHook(() =>
      useRestrictedPermissions(formResult.current.control, userPermissions),
    );

    expect(result.current.restrictedReadValue).toEqual(['perm1', 'perm2']);
    expect(result.current.restrictedWriteValue).toEqual(['perm3']);
    expect(result.current.readOptions).toHaveLength(3);
    expect(result.current.readOptions).toEqual([
      { label: 'perm1', value: 'perm1' },
      { label: 'perm2', value: 'perm2' },
      { label: 'perm4', value: 'perm4' },
    ]);
    expect(result.current.writeOptions).toHaveLength(4);
    expect(result.current.writeOptions).toEqual([
      { label: 'perm1', value: 'perm1' },
      { label: 'perm2', value: 'perm2' },
      { label: 'perm3', value: 'perm3' },
      { label: 'perm4', value: 'perm4' },
    ]);
  });

  it('should remove read permissions that are also in write permissions', async () => {
    const { result: formResult } = renderHook(() =>
      useForm({
        defaultValues: {
          restricted_read: ['perm1', 'perm2', 'perm3'],
          restricted_write: ['perm2', 'perm3'],
        },
      }),
    );

    const userPermissions = ['perm1', 'perm2', 'perm3', 'perm4'];

    renderHook(() => useRestrictedPermissions(formResult.current.control, userPermissions));

    await waitFor(() => {
      const readValue = formResult.current.getValues('restricted_read');
      expect(readValue).toEqual(['perm1']);
    });
  });

  it('should return empty arrays when no permissions are set', () => {
    const { result: formResult } = renderHook(() => useForm());

    const userPermissions = ['perm1', 'perm2', 'perm3'];

    const { result } = renderHook(() =>
      useRestrictedPermissions(formResult.current.control, userPermissions),
    );

    expect(result.current.restrictedReadValue).toEqual([]);
    expect(result.current.restrictedWriteValue).toEqual([]);
  });

  it('should return empty options when userPermissions is undefined', () => {
    const { result: formResult } = renderHook(() =>
      useForm({
        defaultValues: {
          restricted_read: ['perm1'],
          restricted_write: ['perm2'],
        },
      }),
    );

    const { result } = renderHook(() => useRestrictedPermissions(formResult.current.control));

    expect(result.current.readOptions).toEqual([]);
    expect(result.current.writeOptions).toEqual([]);
  });
});

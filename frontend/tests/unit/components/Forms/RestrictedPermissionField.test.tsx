// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import React from 'react';
import { useForm } from 'react-hook-form';
import {
  getFilteredOptions,
  RestrictedPermissionField,
} from '../../../../src/components/Forms/RestrictedPermissionField';
import { MapsFormData } from '../../../../src/models/maps.model';

interface TestWrapperProps {
  readonly children: (methods: ReturnType<typeof useForm<MapsFormData>>) => React.ReactNode;
}

function TestWrapper({ children }: TestWrapperProps) {
  const methods = useForm<MapsFormData>();
  return <>{children(methods)}</>;
}

describe('RestrictedPermissionField', () => {
  describe('getFilteredOptions', () => {
    it('should filter out restricted_write values from restricted_read options', () => {
      const userPermissions = ['perm1', 'perm2', 'perm3', 'perm4'];
      const restrictedWriteValue = ['perm2'];

      const result = getFilteredOptions('restricted_read', userPermissions, restrictedWriteValue);

      expect(result).toEqual([
        { label: 'perm1', value: 'perm1' },
        { label: 'perm3', value: 'perm3' },
        { label: 'perm4', value: 'perm4' },
      ]);
      expect(result.find((opt) => opt.value === 'perm2')).toBeUndefined();
    });

    it('should not filter any values for restricted_write field', () => {
      const userPermissions = ['perm1', 'perm2', 'perm3', 'perm4'];
      const restrictedWriteValue = ['perm2'];

      const result = getFilteredOptions('restricted_write', userPermissions, restrictedWriteValue);

      expect(result).toEqual([
        { label: 'perm1', value: 'perm1' },
        { label: 'perm2', value: 'perm2' },
        { label: 'perm3', value: 'perm3' },
        { label: 'perm4', value: 'perm4' },
      ]);
    });

    it('should return empty array when userPermissions is undefined', () => {
      const result = getFilteredOptions('restricted_read', undefined, []);

      expect(result).toEqual([]);
    });
  });

  describe('RestrictedPermissionField component', () => {
    it('should render as a disabled TextField when isReadOnly is true', () => {
      const readOnlyValue = ['permission1', 'permission2'];
      const label = 'Read Only Field';

      render(
        <TestWrapper>
          {({ control }) => (
            <RestrictedPermissionField
              name="restricted_read"
              isReadOnly
              readOnlyValue={readOnlyValue}
              label={label}
              placeholder="Placeholder"
              control={control}
              options={[]}
            />
          )}
        </TestWrapper>,
      );

      const textField = screen.getByLabelText(label);
      expect(textField).toBeInTheDocument();
      expect(textField).toBeDisabled();
      expect(textField).toHaveValue('permission1, permission2');
    });

    it('should render empty value when isReadOnly is true and readOnlyValue is undefined', () => {
      const label = 'Read Only Field Empty';

      render(
        <TestWrapper>
          {({ control }) => (
            <RestrictedPermissionField
              name="restricted_read"
              isReadOnly
              readOnlyValue={undefined}
              label={label}
              placeholder="Placeholder"
              control={control}
              options={[]}
            />
          )}
        </TestWrapper>,
      );

      const textField = screen.getByLabelText(label);
      expect(textField).toBeInTheDocument();
      expect(textField).toBeDisabled();
      expect(textField).toHaveValue('');
    });

    it('should render as a PVSelect when isReadOnly is false', () => {
      const label = 'Editable Field';
      const placeholder = 'Select permissions';
      const options = [
        { label: 'Permission 1', value: 'perm1' },
        { label: 'Permission 2', value: 'perm2' },
      ];

      render(
        <TestWrapper>
          {({ control }) => (
            <RestrictedPermissionField
              name="restricted_write"
              isReadOnly={false}
              label={label}
              placeholder={placeholder}
              control={control}
              options={options}
            />
          )}
        </TestWrapper>,
      );

      const selectField = screen.getByLabelText(label);
      expect(selectField).toBeInTheDocument();
      expect(selectField).not.toBeDisabled();
    });
  });
});

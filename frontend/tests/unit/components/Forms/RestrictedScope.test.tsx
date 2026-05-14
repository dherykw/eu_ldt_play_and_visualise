// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import React from 'react';
import { useForm } from 'react-hook-form';
import { RestrictedScope } from '../../../../src/components/Forms/RestrictedScope';
import { MapScopeEnum, MapsFormData } from '../../../../src/models/maps.model';

interface TestWrapperProps {
  readonly children: (methods: ReturnType<typeof useForm<MapsFormData>>) => React.ReactNode;
}

function TestWrapper({ children }: TestWrapperProps) {
  const methods = useForm<MapsFormData>({
    defaultValues: {
      restricted_read: [],
      restricted_write: [],
    },
  });
  return <>{children(methods)}</>;
}

describe('RestrictedScope', () => {
  it('should render read and write permission fields when scope is RESTRICTED', () => {
    render(
      <TestWrapper>
        {({ control }) => (
          <RestrictedScope
            control={control}
            scopeValue="RESTRICTED"
            isReadOnly={false}
            userPermissions={['perm1', 'perm2', 'perm3']}
          />
        )}
      </TestWrapper>,
    );

    expect(screen.getByPlaceholderText('common.restricted_read_placeholder')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('common.restricted_write_placeholder')).toBeInTheDocument();
  });

  it('should return null when scope is not RESTRICTED', () => {
    const { container } = render(
      <TestWrapper>
        {({ control }) => (
          <RestrictedScope
            control={control}
            scopeValue={MapScopeEnum.PUBLIC}
            isReadOnly={false}
            userPermissions={['perm1', 'perm2', 'perm3']}
          />
        )}
      </TestWrapper>,
    );

    expect(container.firstChild).toBeNull();
  });
});

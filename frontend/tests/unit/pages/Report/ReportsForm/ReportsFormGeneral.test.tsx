// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import React from 'react';
import { useForm } from 'react-hook-form';
import { ReportsFormData } from '../../../../../src/models/reports.model';
import ReportsFormGeneral from '../../../../../src/pages/Report/ReportsForm/ReportsFormGeneral';

jest.mock('../../../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: () => ({
    user: { permissions: ['perm1', 'perm2'] },
  }),
}));

interface TestWrapperProps {
  readonly children: (methods: ReturnType<typeof useForm<ReportsFormData>>) => React.ReactNode;
}

function TestWrapper({ children }: TestWrapperProps) {
  const methods = useForm<ReportsFormData>({
    defaultValues: {
      name: '',
      description: '',
      scope: 'PRIVATE',
      restricted_read: [],
      restricted_write: [],
    },
  });
  return <>{children(methods)}</>;
}

describe('ReportsFormGeneral', () => {
  it('renders the accordion title correctly', () => {
    render(
      <TestWrapper>
        {({ control }) => (
          <ReportsFormGeneral
            control={control}
            validator={jest.fn(() => Promise.resolve(true))}
            currentErrorMessage=""
            mapImage="http://example.com/image.png"
            isLoadingMap={false}
          />
        )}
      </TestWrapper>,
    );
    expect(screen.getByText('domains.reports.sections.information')).toBeInTheDocument();
  });

  it('renders the Name field', () => {
    render(
      <TestWrapper>
        {({ control }) => (
          <ReportsFormGeneral
            control={control}
            validator={jest.fn(() => Promise.resolve(true))}
            currentErrorMessage=""
            mapImage="http://example.com/image.png"
            isLoadingMap={false}
          />
        )}
      </TestWrapper>,
    );
    expect(screen.getByPlaceholderText('domains.reports.fields.name')).toBeInTheDocument();
  });

  it('renders the Description field', () => {
    render(
      <TestWrapper>
        {({ control }) => (
          <ReportsFormGeneral
            control={control}
            validator={jest.fn(() => Promise.resolve(true))}
            currentErrorMessage=""
            mapImage="http://example.com/image.png"
            isLoadingMap={false}
          />
        )}
      </TestWrapper>,
    );
    expect(screen.getByPlaceholderText('domains.reports.fields.description')).toBeInTheDocument();
  });

  it('renders the description character counter with initial value 0/160', () => {
    render(
      <TestWrapper>
        {({ control }) => (
          <ReportsFormGeneral
            control={control}
            validator={jest.fn(() => Promise.resolve(true))}
            currentErrorMessage=""
            mapImage="http://example.com/image.png"
            isLoadingMap={false}
          />
        )}
      </TestWrapper>,
    );
    expect(screen.getByText('0/160')).toBeInTheDocument();
  });

  it('renders the Scope radio group with all options', () => {
    render(
      <TestWrapper>
        {({ control }) => (
          <ReportsFormGeneral
            control={control}
            validator={jest.fn(() => Promise.resolve(true))}
            currentErrorMessage=""
            mapImage="http://example.com/image.png"
            isLoadingMap={false}
          />
        )}
      </TestWrapper>,
    );
    expect(screen.getByText('domains.reports.fields.scope')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.scope.private')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.scope.restricted')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.scope.public')).toBeInTheDocument();
  });

  it('renders the map image when valid image provided and not loading', () => {
    render(
      <TestWrapper>
        {({ control }) => (
          <ReportsFormGeneral
            control={control}
            validator={jest.fn(() => Promise.resolve(true))}
            currentErrorMessage=""
            mapImage="http://example.com/image.png"
            isLoadingMap={false}
          />
        )}
      </TestWrapper>,
    );
    const img = screen.getByRole('img', { name: 'Map' });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('src', 'http://example.com/image.png');
  });

  it('does not render the map image when isLoadingMap is true', () => {
    render(
      <TestWrapper>
        {({ control }) => (
          <ReportsFormGeneral
            control={control}
            validator={jest.fn(() => Promise.resolve(true))}
            currentErrorMessage=""
            mapImage="http://example.com/image.png"
            isLoadingMap
          />
        )}
      </TestWrapper>,
    );
    const img = screen.queryByRole('img', { name: 'Map' });
    expect(img).not.toBeInTheDocument();
  });

  it('does not render the map image when mapImage is null', () => {
    render(
      <TestWrapper>
        {({ control }) => (
          <ReportsFormGeneral
            control={control}
            validator={jest.fn(() => Promise.resolve(true))}
            currentErrorMessage=""
            mapImage={null}
            isLoadingMap={false}
          />
        )}
      </TestWrapper>,
    );
    const img = screen.queryByRole('img', { name: 'Map' });
    expect(img).not.toBeInTheDocument();
  });
});

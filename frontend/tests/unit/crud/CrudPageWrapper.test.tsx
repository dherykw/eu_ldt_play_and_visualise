// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { ReactNode } from 'react';
import { CrudPageWrapper } from '../../../src/crud/CrudPageWrapper';

jest.mock('../../../src/hooks/useCrudPage', () => ({
  useCrudPage: () => ({
    crudViewProps: {
      components: { Filters: () => null, List: () => null },
      uiFlags: { showList: true },
      pageTitle: 'Municipalities',
      pageActions: [],
      activeSnackbars: [],
      listHookError: null,
      items: [],
      currentRecord: null,
      currentFilters: [],
      isMutating: false,
      handlers: {
        onFiltersChange: jest.fn(),
        onNew: jest.fn(),
        onSave: jest.fn(),
        onFormChange: jest.fn(),
        onClosePanel: jest.fn(),
        onConfirmRemove: jest.fn(),
        onCancelRemove: jest.fn(),
        onToggleView: jest.fn(),
        listActions: { onEdit: jest.fn(), onRemove: jest.fn() },
      },
      text: { domain: 'municipalities', deleteTitle: 'Delete', deleteBody: 'Confirm' },
      t: (key: string) => key,
      activeView: 'list' as const,
    },
  }),
}));

interface TestModel {
  id: string;
  name: string;
}

interface TestFormData {
  name: string;
}

describe('CrudPageWrapper', () => {
  it('should apply contextWrapper when provided', () => {
    const contextWrapper = (children: ReactNode) => (
      <section aria-label="Custom Context">{children}</section>
    );

    render(
      <CrudPageWrapper<TestModel, TestFormData>
        domain="municipalities"
        domainKey="municipalities"
        breadcrumb={{ label: 'Municipalities', path: '/municipalities' }}
        components={{ Filters: () => null, List: () => null, FormComponent: () => null }}
        contextWrapper={contextWrapper}
      />,
    );

    expect(screen.getByRole('region', { name: 'Custom Context' })).toBeInTheDocument();
    expect(screen.getByText('Municipalities')).toBeInTheDocument();
  });

  it('should render without contextWrapper', () => {
    render(
      <CrudPageWrapper<TestModel, TestFormData>
        domain="municipalities"
        domainKey="municipalities"
        breadcrumb={{ label: 'Municipalities', path: '/municipalities' }}
        components={{ Filters: () => null, List: () => null, FormComponent: () => null }}
      />,
    );

    expect(screen.getByText('Municipalities')).toBeInTheDocument();
  });
});

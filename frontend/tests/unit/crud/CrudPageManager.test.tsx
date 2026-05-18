// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { useActiveSession } from '../../../src/context/ActiveSessionContext';
import { CrudPageManager } from '../../../src/crud/CrudPageManager';

const mockListData = {
  data: [],
  pagination: { total: 0, page: 1, pageSize: 10, totalPages: 0 },
  handlePageChange: jest.fn(),
  handlePageSizeChange: jest.fn(),
  currentPageSize: 10,
  error: null,
  setTrigger: jest.fn(),
  loading: false,
};

const mockMutateData = {
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
  loading: false,
  error: null,
};

jest.mock('../../../src/hooks/useList', () => ({
  __esModule: true,
  default: () => mockListData,
}));

jest.mock('../../../src/hooks/useMutate', () => ({
  __esModule: true,
  default: () => mockMutateData,
}));

jest.mock('../../../src/hooks/useMutationCompletion', () => ({
  useMutationCompletion: () => {},
}));

jest.mock('../../../src/context/BreadcrumbContext', () => ({
  useBreadcrumb: () => ({ setBreadcrumbs: jest.fn() }),
}));

jest.mock('../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: jest.fn(() => ({
    user: null,
    setUser: jest.fn(),
    setExpiredActiveSession: jest.fn(),
  })),
}));

jest.mock('../../../src/context/ReadOnlyContext', () => ({
  useReadOnly: () => ({ setIsReadOnly: jest.fn() }),
}));

jest.mock('../../../src/context/ApiServiceContext', () => ({
  useApiService: () => ({ request: jest.fn() }),
}));

interface TestModel {
  id: string;
  name: string;
}

interface TestFormData {
  name: string;
}

const TestWrapper = ({ children }: { readonly children: ReactNode }) => (
  <MemoryRouter>{children}</MemoryRouter>
);

const TestFilters = () => <div>Test Filters</div>;
const TestList = () => <div>Test List</div>;
const TestForm = () => <div>Test Form</div>;

describe('CrudPageManager', () => {
  it('should apply contextWrapper when provided', () => {
    const contextWrapper = (children: ReactNode) => (
      <section aria-label="Custom Context">{children}</section>
    );

    render(
      <TestWrapper>
        <CrudPageManager<TestModel, TestFormData>
          domain="municipalities"
          domainKey="municipalities"
          breadcrumb={{ label: 'Municipalities', path: '/municipalities' }}
          components={{ Filters: TestFilters, List: TestList, FormComponent: TestForm }}
          contextWrapper={contextWrapper}
        />
      </TestWrapper>,
    );

    const customSection = screen.getByRole('region', { name: 'Custom Context' });
    expect(customSection).toBeInTheDocument();

    const article = screen.getByRole('article');
    expect(customSection).toContainElement(article);
  });

  it('should render without contextWrapper', () => {
    const { container } = render(
      <TestWrapper>
        <CrudPageManager<TestModel, TestFormData>
          domain="municipalities"
          domainKey="municipalities"
          breadcrumb={{ label: 'Municipalities', path: '/municipalities' }}
          components={{ Filters: TestFilters, List: TestList, FormComponent: TestForm }}
        />
      </TestWrapper>,
    );

    expect(screen.queryByRole('region', { name: 'Custom Context' })).not.toBeInTheDocument();
    expect(screen.getByRole('article')).toBeInTheDocument();
    expect(container.querySelector('[data-testid="municipalities-container"]')).toBeInTheDocument();
  });

  it('should handle domain as function', () => {
    const domainFunction = jest.fn(() => 'municipalities');

    render(
      <TestWrapper>
        <CrudPageManager<TestModel, TestFormData>
          domain={domainFunction}
          domainKey="municipalities"
          breadcrumb={{ label: 'Municipalities', path: '/municipalities' }}
          components={{ Filters: TestFilters, List: TestList, FormComponent: TestForm }}
        />
      </TestWrapper>,
    );

    expect(domainFunction).toHaveBeenCalled();
    expect(screen.getByRole('article')).toBeInTheDocument();
  });

  it('should not show create button when user is anonymous and data is empty', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: null,
      setUser: jest.fn(),
      setExpiredActiveSession: jest.fn(),
    });

    render(
      <TestWrapper>
        <CrudPageManager<TestModel, TestFormData>
          domain="municipalities"
          domainKey="municipalities"
          breadcrumb={{ label: 'Municipalities', path: '/municipalities' }}
          components={{ Filters: TestFilters, List: TestList, FormComponent: TestForm }}
        />
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: /municipalities\.create_button/i }),
      ).not.toBeInTheDocument();
    });
  });

  it('should not show create button when user has USER role and data is empty', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: { roles: ['User'] },
      setUser: jest.fn(),
      setExpiredActiveSession: jest.fn(),
    });

    render(
      <TestWrapper>
        <CrudPageManager<TestModel, TestFormData>
          domain="municipalities"
          domainKey="municipalities"
          breadcrumb={{ label: 'Municipalities', path: '/municipalities' }}
          components={{ Filters: TestFilters, List: TestList, FormComponent: TestForm }}
        />
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.queryByTestId('no-records-action')).not.toBeInTheDocument();
      expect(screen.queryByTestId('no-records-description')).not.toBeInTheDocument();
    });
  });

  it('should show create button and description when user has ADMIN role and data is empty', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: { roles: ['Admin'] },
      setUser: jest.fn(),
      setExpiredActiveSession: jest.fn(),
    });

    render(
      <TestWrapper>
        <CrudPageManager<TestModel, TestFormData>
          domain="municipalities"
          domainKey="municipalities"
          breadcrumb={{ label: 'Municipalities', path: '/municipalities' }}
          components={{ Filters: TestFilters, List: TestList, FormComponent: TestForm }}
        />
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('no-records-action')).toBeInTheDocument();
      expect(screen.getByTestId('no-records-description')).toBeInTheDocument();
    });
  });

  it('should show create button and description when user has TECHNICIAN role and data is empty', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: { roles: ['Technician'] },
      setUser: jest.fn(),
      setExpiredActiveSession: jest.fn(),
    });

    render(
      <TestWrapper>
        <CrudPageManager<TestModel, TestFormData>
          domain="municipalities"
          domainKey="municipalities"
          breadcrumb={{ label: 'Municipalities', path: '/municipalities' }}
          components={{ Filters: TestFilters, List: TestList, FormComponent: TestForm }}
        />
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('no-records-action')).toBeInTheDocument();
      expect(screen.getByTestId('no-records-description')).toBeInTheDocument();
    });
  });
});

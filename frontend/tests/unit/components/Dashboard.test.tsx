// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { Dashboard } from '../../../src/pages/Dashboard/Dashboard';

// Import BreadcrumbProvider *after* the mock setup if it's from the mocked module
import { BreadcrumbProvider } from '../../../src/context/BreadcrumbContext';

const mockSetBreadcrumbs = jest.fn();

jest.mock('../../../src/context/BreadcrumbContext', () => {
  // Import and spread the actual module to keep other exports (like BreadcrumbProvider)
  const actual = jest.requireActual('../../../src/context/BreadcrumbContext');
  return {
    ...actual,
    useBreadcrumb: () => ({
      setBreadcrumbs: mockSetBreadcrumbs,
    }),
  };
});

describe('Dashboard component', () => {
  beforeEach(() => {
    mockSetBreadcrumbs.mockClear();
  });

  it('should render without crashing', () => {
    render(
      <BreadcrumbProvider>
        <Dashboard />
      </BreadcrumbProvider>,
    );
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('should call setBreadcrumbs with the correct crumbs on mount', () => {
    render(
      <BreadcrumbProvider>
        <Dashboard />
      </BreadcrumbProvider>,
    );

    expect(mockSetBreadcrumbs).toHaveBeenCalledTimes(1);
    expect(mockSetBreadcrumbs).toHaveBeenCalledWith([]);
  });
});

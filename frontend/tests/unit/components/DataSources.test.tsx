import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import { BREADCRUMBS } from '../../../src/config/routes.const';
import { DataSources } from '../../../src/pages/DataSources/DataSources';

const mockSetBreadcrumbs = jest.fn();
const mockUseTranslation = jest.fn(() => ({
  t: (key: string) => key, // Mock translation function
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => mockUseTranslation(),
}));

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

// Import BreadcrumbProvider *after* the mock setup if it's from the mocked module
import { BreadcrumbProvider } from '../../../src/context/BreadcrumbContext';

describe('DataSources component', () => {
  beforeEach(() => {
    mockSetBreadcrumbs.mockClear();
  });

  it('should render without crashing', () => {
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    expect(screen.getByText(BREADCRUMBS.DATASOURCES.label)).toBeInTheDocument();
  });

  it('should call setBreadcrumbs with the correct crumbs on mount', () => {
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );

    expect(mockSetBreadcrumbs).toHaveBeenCalledTimes(1);
    expect(mockSetBreadcrumbs).toHaveBeenCalledWith([BREADCRUMBS.DATASOURCES]);
  });

  it('should toggle filters when the filter button is clicked', async () => {
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );

    const filterButton = screen.getByRole('button', { name: 'toggle filters' });
    fireEvent.click(filterButton);

    const filterSection = screen.getByText('dataSources.filters.title');
    expect(filterSection).toBeInTheDocument();

    fireEvent.click(filterButton);
    expect(screen.queryByText('dataSources.filters.title')).not.toBeInTheDocument();
  });

  it('should call handleNewDataSource when the "New Data Source" button is clicked', () => {
    mockUseTranslation.mockImplementation(() => ({
      t: (key: string) => {
        if (key === 'dataSources.actions.newDataSourceButton') {
          return 'New Data Source';
        }
        return key;
      },
    }));

    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );

    const newDataSourceButton = screen.getByRole('button', { name: 'New Data Source' });
    fireEvent.click(newDataSourceButton);
  });

  it('should render the filter section when showFilters is true', () => {
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );

    const filterButton = screen.getByRole('button', { name: 'toggle filters' });
    fireEvent.click(filterButton);

    const filterSection = screen.getByText('dataSources.filters.title');
    expect(filterSection).toBeInTheDocument();
  });

  it('should not render the filter section when showFilters is false', () => {
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );

    expect(screen.queryByText('dataSources.filters.title')).not.toBeInTheDocument();
  });
});

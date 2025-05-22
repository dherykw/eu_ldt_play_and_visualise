import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import { BREADCRUMBS } from '../../../src/config/routes.const';
import DataSources from '../../../src/pages/DataSources/DataSources';
import { BreadcrumbProvider } from '../../../src/context/BreadcrumbContext';
import useList from '../../../src/hooks/useList';
import { DataSource } from '../../../src/models/datasources.model';

jest.mock('../../../src/hooks/useList');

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

describe('DataSources component', () => {
  beforeEach(() => {
    mockSetBreadcrumbs.mockClear();
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: null,
      getAll: jest.fn(),
    });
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

  it('should render no records state', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: null,
      getAll: jest.fn(),
    });

    render(
      <BreadcrumbProvider>
        <DataSources defaultState="no_records" />
      </BreadcrumbProvider>,
    );

    expect(screen.getByText('domains.datasources.no_data')).toBeInTheDocument();
  });

  it('should toggle filters when the filter button is clicked', async () => {
    render(
      <BreadcrumbProvider>
        <DataSources defaultState="list" />
      </BreadcrumbProvider>,
    );
    const filterButton = screen.getByRole('button', { name: 'toggle filters' });
    fireEvent.click(filterButton);
    const filterSection = screen.getByTestId('filters-container');
    expect(filterSection).toBeInTheDocument();
    fireEvent.click(filterButton);
    expect(screen.queryByTestId('filters-container')).not.toBeInTheDocument();
  });

  it('should render the filter section when showFilters is true', () => {
    render(
      <BreadcrumbProvider>
        <DataSources defaultState="list" />
      </BreadcrumbProvider>,
    );
    const filterButton = screen.getByRole('button', { name: 'toggle filters' });
    fireEvent.click(filterButton);
    const filterSection = screen.getByTestId('filters-container');
    expect(filterSection).toBeInTheDocument();
  });

  it('should not render the filter section when showFilters is false', () => {
    render(
      <BreadcrumbProvider>
        <DataSources defaultState="list" />
      </BreadcrumbProvider>,
    );
    expect(screen.queryByText('dataSources.filters.title')).not.toBeInTheDocument();
  });

  it('should render an article with the class main-page-article', () => {
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    const article = screen.getByTestId('main-page-article');
    expect(article).toBeInTheDocument();
    expect(article).toHaveClass('main-page-article');
  });

  it('should render a list of data sources when dataSources is not empty', () => {
    const testData: DataSource[] = [
      { id: '3fbb1b78-e205-419f-8f23-32c8f1ec47f3', name: 'Source 1' },
      { id: '519942b2-2acd-44b3-bc3d-8639a1b48e0a', name: 'Source 2' },
    ];

    (useList as jest.Mock).mockReturnValue({
      data: testData,
      loading: false,
      error: null,
      getAll: jest.fn(),
    });

    render(
      <BreadcrumbProvider>
        <DataSources defaultState="list" />
      </BreadcrumbProvider>,
    );

    expect(screen.getByText('Source 1')).toBeInTheDocument();
    expect(screen.getByText('Source 2')).toBeInTheDocument();
  });

  it('should render all data-testid elements', () => {
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );

    expect(screen.getByTestId('datasources-container')).toBeInTheDocument();
    expect(screen.getByTestId('main-page-article')).toBeInTheDocument();
  });
});

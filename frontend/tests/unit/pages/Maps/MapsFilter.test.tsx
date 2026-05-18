// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IFilter, IFilterOperator } from '../../../../src/config/interfaces';
import { useActiveSession } from '../../../../src/context/ActiveSessionContext';
import { useApiService } from '../../../../src/context/ApiServiceContext';
import MapsFilter from '../../../../src/pages/Maps/MapsFilter';
import { IApiService } from '../../../../src/services/api/IApiService';

jest.mock('../../../../src/context/ApiServiceContext');
jest.mock('../../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: jest.fn(),
}));

const mockUseApiService = useApiService as jest.MockedFunction<typeof useApiService>;
const mockUseActiveSession = useActiveSession as jest.Mock;

describe('MapsFilter Component', () => {
  const mockOnFiltersChange = jest.fn();
  const mockGetAll = jest.fn();

  beforeEach(() => {
    mockOnFiltersChange.mockClear();
    mockGetAll.mockClear();
    mockUseActiveSession.mockReturnValue({
      user: { sub: 'test-sub', name: 'Test User', roles: ['Admin'] },
      expiredActiveSession: false,
      setExpiredActiveSession: jest.fn(),
      setUser: jest.fn(),
    });
    mockUseApiService.mockReturnValue({
      getAll: mockGetAll,
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      request: jest.fn(),
      subscribeToSse: jest.fn(),
    } as IApiService);
  });

  it('renders without crashing', async () => {
    mockGetAll.mockResolvedValue([]);
    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });
    await waitFor(() => {
      expect(mockGetAll).toHaveBeenCalled();
    });
    expect(screen.getByTestId('filters-container')).toBeInTheDocument();
  });

  it('renders search field', async () => {
    mockGetAll.mockResolvedValue([]);
    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });
    await waitFor(() => {
      expect(mockGetAll).toHaveBeenCalled();
    });
    expect(screen.getByPlaceholderText('common.search')).toBeInTheDocument();
  });

  it('fetches data layers on mount', async () => {
    mockGetAll.mockResolvedValue([]);
    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });
    await waitFor(() => {
      expect(mockGetAll).toHaveBeenCalledWith('dataLayers', {
        filters: [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }],
      });
    });
  });

  it('shows filter panel when filter icon is clicked', async () => {
    mockGetAll.mockResolvedValue([]);
    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });
    await waitFor(() => {
      expect(mockGetAll).toHaveBeenCalled();
    });
    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);
    expect(screen.getByTestId('filters-panel')).toBeInTheDocument();
  });

  it('displays scope filter chip when applied', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [{ field: 'scope_type', op: IFilterOperator.EQ, value: 'PUBLIC' }];
    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });
    await waitFor(() => {
      expect(mockGetAll).toHaveBeenCalled();
    });
    expect(screen.getByTestId('applied-scope-filter-box')).toBeInTheDocument();
  });

  it('displays style filter chip when applied', async () => {
    const mockDataLayers = [{ id: 'dl-1', name: 'Base Layer', type: 'BASE' }];
    mockGetAll.mockResolvedValue(mockDataLayers);
    const filters: IFilter[] = [{ field: 'style_url', op: IFilterOperator.EQ, value: 'dl-1' }];

    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });

    await waitFor(() => {
      expect(mockGetAll).toHaveBeenCalledWith('dataLayers', {
        filters: [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }],
      });
    });

    await waitFor(() => {
      expect(screen.getByTestId('applied-style-filter-box')).toBeInTheDocument();
    });
  });

  it('displays style filter chip with raw value when data layer not found', async () => {
    const mockDataLayers = [{ id: 'dl-1', name: 'Base Layer', type: 'BASE' }];
    mockGetAll.mockResolvedValue(mockDataLayers);
    const filters: IFilter[] = [
      { field: 'style_url', op: IFilterOperator.EQ, value: 'unknown-id' },
    ];
    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });
    await waitFor(() => {
      expect(screen.getByTestId('applied-style-filter-box')).toBeInTheDocument();
      expect(screen.getByText('unknown-id')).toBeInTheDocument();
    });
  });

  it('displays style filter chip with raw value when data layer name is empty', async () => {
    const mockDataLayers = [{ id: 'dl-2', name: '', type: 'BASE' }];
    mockGetAll.mockResolvedValue(mockDataLayers);
    const filters: IFilter[] = [{ field: 'style_url', op: IFilterOperator.EQ, value: 'dl-2' }];
    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });
    await waitFor(() => {
      expect(screen.getByTestId('applied-style-filter-box')).toBeInTheDocument();
      expect(screen.getByText('dl-2')).toBeInTheDocument();
    });
  });

  it('displays style filter chip with raw value when dataLayersMap is empty', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [{ field: 'style_url', op: IFilterOperator.EQ, value: 'some-id' }];
    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });
    await waitFor(() => {
      expect(screen.getByTestId('applied-style-filter-box')).toBeInTheDocument();
      expect(screen.getByText('some-id')).toBeInTheDocument();
    });
  });

  it('removes scope filter when chip is removed', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [{ field: 'scope_type', op: IFilterOperator.EQ, value: 'PRIVATE' }];
    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });
    await waitFor(() => {
      expect(mockGetAll).toHaveBeenCalled();
    });
    const removeButton = screen.getByTestId('remove-applied-scope-filter-box-button');
    fireEvent.click(removeButton);
    expect(mockOnFiltersChange).toHaveBeenCalled();
  });

  it('disables apply button when no filter values are selected', async () => {
    mockGetAll.mockResolvedValue([]);
    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });
    await waitFor(() => {
      expect(mockGetAll).toHaveBeenCalled();
    });
    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);
    await waitFor(() => {
      const applyButton = screen.getByText('common.apply').closest('button');
      expect(applyButton).toBeDisabled();
    });
  });

  it('applies scope filter when selecting from autocomplete', async () => {
    const user = userEvent.setup();
    mockGetAll.mockResolvedValue([]);
    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByLabelText('domains.maps.fields.scope')).toBeInTheDocument();
    });

    const scopeInput = screen.getByRole('combobox', { name: 'domains.maps.fields.scope' });
    await user.click(scopeInput);

    await waitFor(() => {
      expect(screen.getByText('domains.maps.scopeTypes.PUBLIC')).toBeInTheDocument();
    });

    const option = screen.getByText('domains.maps.scopeTypes.PUBLIC');
    await user.click(option);

    await waitFor(() => {
      expect(scopeInput).toHaveValue('domains.maps.scopeTypes.PUBLIC');
    });

    // Apply filters
    const applyButton = screen.getByRole('button', { name: 'common.apply' });
    expect(applyButton).not.toBeDisabled();
    await user.click(applyButton);

    await waitFor(() => {
      expect(mockOnFiltersChange).toHaveBeenCalledWith([
        { field: 'scope_type', op: IFilterOperator.EQ, value: 'PUBLIC' },
      ]);
    });
  });

  it('applies style filter when selecting from autocomplete', async () => {
    const user = userEvent.setup();
    const mockDataLayers = [{ id: 'dl-1', name: 'Base Layer', type: 'BASE' }];
    mockGetAll.mockResolvedValue(mockDataLayers);
    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByLabelText('domains.maps.fields.style')).toBeInTheDocument();
    });

    const styleInput = screen.getByRole('combobox', { name: 'domains.maps.fields.style' });
    await user.click(styleInput);

    await waitFor(() => {
      expect(screen.getByText('Base Layer')).toBeInTheDocument();
    });

    const option = screen.getByText('Base Layer');
    await user.click(option);

    await waitFor(() => {
      expect(styleInput).toHaveValue('Base Layer');
    });

    // Apply filters
    const applyButton = screen.getByRole('button', { name: 'common.apply' });
    expect(applyButton).not.toBeDisabled();
    await user.click(applyButton);

    await waitFor(() => {
      expect(mockOnFiltersChange).toHaveBeenCalledWith([
        { field: 'style_url', op: IFilterOperator.EQ, value: 'dl-1' },
      ]);
    });
  });

  it('resets scope and style when reset button is clicked', async () => {
    const mockDataLayers = [{ id: 'dl-1', name: 'Base Layer', type: 'BASE' }];
    mockGetAll.mockResolvedValue(mockDataLayers);
    const filters: IFilter[] = [
      { field: 'scope_type', op: IFilterOperator.EQ, value: 'PUBLIC' },
      { field: 'style_url', op: IFilterOperator.EQ, value: 'dl-1' },
    ];
    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });

    await waitFor(() => {
      expect(mockGetAll).toHaveBeenCalledWith('dataLayers', {
        filters: [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }],
      });
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByText('common.reset')).toBeInTheDocument();
    });

    const resetButton = screen.getByText('common.reset');
    fireEvent.click(resetButton);

    await waitFor(() => {
      const applyButton = screen.getByText('common.apply').closest('button');
      expect(applyButton).toBeDisabled();
    });
  });

  it('enables apply button when only scope is selected', async () => {
    const user = userEvent.setup();
    mockGetAll.mockResolvedValue([]);
    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    const scopeInput = screen.getByRole('combobox', { name: 'domains.maps.fields.scope' });
    await user.click(scopeInput);

    const option = screen.getByText('domains.maps.scopeTypes.PUBLIC');
    await user.click(option);

    await waitFor(() => {
      const applyButton = screen.getByRole('button', { name: 'common.apply' });
      expect(applyButton).not.toBeDisabled();
    });
  });

  it('enables apply button when only style is selected', async () => {
    const user = userEvent.setup();
    const mockDataLayers = [{ id: 'dl-1', name: 'Base Layer', type: 'BASE' }];
    mockGetAll.mockResolvedValue(mockDataLayers);
    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    const styleInput = screen.getByRole('combobox', { name: 'domains.maps.fields.style' });
    await user.click(styleInput);

    const option = screen.getByText('Base Layer');
    await user.click(option);

    await waitFor(() => {
      const applyButton = screen.getByRole('button', { name: 'common.apply' });
      expect(applyButton).not.toBeDisabled();
    });
  });

  it('displays style filter chip with empty string from dataLayersMap', async () => {
    const mockDataLayers = [{ id: 'dl-empty', name: '', type: 'BASE' }];
    mockGetAll.mockResolvedValue(mockDataLayers);
    const filters: IFilter[] = [{ field: 'style_url', op: IFilterOperator.EQ, value: 'dl-empty' }];
    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });
    await waitFor(() => {
      expect(screen.getByTestId('applied-style-filter-box')).toBeInTheDocument();
      expect(screen.getByText('dl-empty')).toBeInTheDocument();
    });
  });

  it('changes style selection in autocomplete', async () => {
    const user = userEvent.setup();
    const mockDataLayers = [
      { id: 'dl-1', name: 'Base Layer 1', type: 'BASE' },
      { id: 'dl-2', name: 'Base Layer 2', type: 'BASE' },
    ];
    mockGetAll.mockResolvedValue(mockDataLayers);
    const filters: IFilter[] = [{ field: 'style_url', op: IFilterOperator.EQ, value: 'dl-1' }];

    await waitFor(() => {
      render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      const styleInput = screen.getByRole('combobox', { name: 'domains.maps.fields.style' });
      expect(styleInput).toHaveValue('Base Layer 1');
    });

    const styleInput = screen.getByRole('combobox', { name: 'domains.maps.fields.style' });
    await user.click(styleInput);

    await waitFor(() => {
      expect(screen.getByText('Base Layer 2')).toBeInTheDocument();
    });

    const option = screen.getByText('Base Layer 2');
    await user.click(option);

    await waitFor(() => {
      expect(styleInput).toHaveValue('Base Layer 2');
    });
  });

  it('handles paginated response when fetching data layers', async () => {
    const mockPaginatedResponse = {
      data: [
        { id: 'dl-1', name: 'Base Layer 1', type: 'BASE' },
        { id: 'dl-2', name: 'Base Layer 2', type: 'BASE' },
      ],
      pagination: {
        total: 2,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      },
    };
    mockGetAll.mockResolvedValue(mockPaginatedResponse);

    const user = userEvent.setup();
    render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);

    await waitFor(() => {
      expect(mockGetAll).toHaveBeenCalledWith('dataLayers', {
        filters: [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }],
      });
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByLabelText('domains.maps.fields.style')).toBeInTheDocument();
    });

    const styleInput = screen.getByRole('combobox', { name: 'domains.maps.fields.style' });
    await user.click(styleInput);

    await waitFor(() => {
      expect(screen.getByText('Base Layer 1')).toBeInTheDocument();
      expect(screen.getByText('Base Layer 2')).toBeInTheDocument();
    });
  });

  describe('role-based filtering', () => {
    it('still shows filter icon when user has no Admin or Technician role', async () => {
      mockUseActiveSession.mockReturnValue({
        user: { sub: 'test-sub', name: 'Test User', roles: ['User'] },
        expiredActiveSession: false,
        setExpiredActiveSession: jest.fn(),
        setUser: jest.fn(),
      });
      mockGetAll.mockResolvedValue([]);
      await waitFor(() => {
        render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
      });
      expect(screen.getByRole('button', { name: 'filter icon' })).toBeInTheDocument();
    });

    it('does not fetch data layers when user has no Admin or Technician role', async () => {
      mockUseActiveSession.mockReturnValue({
        user: { sub: 'test-sub', name: 'Test User', roles: ['User'] },
        expiredActiveSession: false,
        setExpiredActiveSession: jest.fn(),
        setUser: jest.fn(),
      });
      mockGetAll.mockResolvedValue([]);
      await waitFor(() => {
        render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
      });
      expect(mockGetAll).not.toHaveBeenCalled();
    });

    it('does not show style filter chip when user has no Admin or Technician role', async () => {
      mockUseActiveSession.mockReturnValue({
        user: { sub: 'test-sub', name: 'Test User', roles: ['User'] },
        expiredActiveSession: false,
        setExpiredActiveSession: jest.fn(),
        setUser: jest.fn(),
      });
      mockGetAll.mockResolvedValue([]);
      const filters: IFilter[] = [{ field: 'style_url', op: IFilterOperator.EQ, value: 'dl-1' }];
      await waitFor(() => {
        render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
      });
      expect(screen.queryByTestId('applied-style-filter-box')).not.toBeInTheDocument();
    });

    it('shows scope filter chip even without Admin or Technician role', async () => {
      mockUseActiveSession.mockReturnValue({
        user: { sub: 'test-sub', name: 'Test User', roles: ['User'] },
        expiredActiveSession: false,
        setExpiredActiveSession: jest.fn(),
        setUser: jest.fn(),
      });
      mockGetAll.mockResolvedValue([]);
      const filters: IFilter[] = [{ field: 'scope_type', op: IFilterOperator.EQ, value: 'PUBLIC' }];
      await waitFor(() => {
        render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
      });
      expect(screen.getByTestId('applied-scope-filter-box')).toBeInTheDocument();
    });

    it('shows filter icon when user has Technician role', async () => {
      mockUseActiveSession.mockReturnValue({
        user: { sub: 'test-sub', name: 'Test User', roles: ['Technician'] },
        expiredActiveSession: false,
        setExpiredActiveSession: jest.fn(),
        setUser: jest.fn(),
      });
      mockGetAll.mockResolvedValue([]);
      await waitFor(() => {
        render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
      });
      await waitFor(() => {
        expect(mockGetAll).toHaveBeenCalled();
      });
      expect(screen.getByRole('button', { name: 'filter icon' })).toBeInTheDocument();
    });

    it('does not show any filters when user is null', async () => {
      mockUseActiveSession.mockReturnValue({
        user: null,
        expiredActiveSession: false,
        setExpiredActiveSession: jest.fn(),
        setUser: jest.fn(),
      });
      mockGetAll.mockResolvedValue([]);
      const filters: IFilter[] = [
        { field: 'scope_type', op: IFilterOperator.EQ, value: 'PUBLIC' },
        { field: 'style_url', op: IFilterOperator.EQ, value: 'dl-1' },
      ];
      await waitFor(() => {
        render(<MapsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
      });
      expect(screen.queryByTestId('applied-scope-filter-box')).not.toBeInTheDocument();
      expect(screen.queryByTestId('applied-style-filter-box')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'filter icon' })).not.toBeInTheDocument();
    });
  });
});

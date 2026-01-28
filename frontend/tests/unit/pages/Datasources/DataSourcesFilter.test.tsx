// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DataSourcesFilter from '../../../../src/pages/DataSources/DataSourcesFilter';
import { IFilter, IFilterOperator } from '../../../../src/config/interfaces';

describe('DataSourcesFilter Component', () => {
  const mockOnFiltersChange = jest.fn();

  beforeEach(() => {
    mockOnFiltersChange.mockClear();
  });

  it('renders without crashing', () => {
    render(<DataSourcesFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    expect(screen.getByTestId('filters-container')).toBeInTheDocument();
  });

  it('renders search field', () => {
    render(<DataSourcesFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    expect(screen.getByPlaceholderText('common.search')).toBeInTheDocument();
  });

  it('shows filter panel when filter icon is clicked', () => {
    render(<DataSourcesFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);
    expect(screen.getByTestId('filters-panel')).toBeInTheDocument();
  });

  it('displays source type filter chip when applied', () => {
    const filters: IFilter[] = [
      { field: 'sourceConfiguration.source_type_id', op: IFilterOperator.EQ, value: 'EXTERNAL' },
    ];
    render(<DataSourcesFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    expect(screen.getByTestId('applied-source-type-filter-box')).toBeInTheDocument();
  });

  it('displays security type filter chip when applied', () => {
    const filters: IFilter[] = [
      { field: 'securityConfiguration.security_type_id', op: IFilterOperator.EQ, value: 'OTHER' },
    ];
    render(<DataSourcesFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    expect(screen.getByTestId('applied-security-type-filter-box')).toBeInTheDocument();
  });

  it('removes source type filter when chip is removed', () => {
    const filters: IFilter[] = [
      { field: 'sourceConfiguration.source_type_id', op: IFilterOperator.EQ, value: 'EXTERNAL' },
    ];
    render(<DataSourcesFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    const removeButton = screen.getByTestId('remove-applied-source-type-filter-box-button');
    fireEvent.click(removeButton);
    expect(mockOnFiltersChange).toHaveBeenCalled();
  });

  it('removes security type filter when chip is removed', () => {
    const filters: IFilter[] = [
      { field: 'securityConfiguration.security_type_id', op: IFilterOperator.EQ, value: 'OTHER' },
    ];
    render(<DataSourcesFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    const removeButton = screen.getByTestId('remove-applied-security-type-filter-box-button');
    fireEvent.click(removeButton);
    expect(mockOnFiltersChange).toHaveBeenCalled();
  });

  it('disables apply button when no filter values are selected', async () => {
    render(<DataSourcesFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);
    await waitFor(() => {
      const applyButton = screen.getByText('common.apply').closest('button');
      expect(applyButton).toBeDisabled();
    });
  });

  it('applies source type filter when selecting from autocomplete', async () => {
    const user = userEvent.setup();
    render(<DataSourcesFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      expect(
        screen.getByLabelText('domains.dataSources.fields.sourceConfiguration.type'),
      ).toBeInTheDocument();
    });

    const sourceTypeInput = screen.getByRole('combobox', {
      name: 'domains.dataSources.fields.sourceConfiguration.type',
    });
    await user.click(sourceTypeInput);

    await waitFor(() => {
      expect(screen.getByText('domains.dataSources.sourceType.EXTERNAL')).toBeInTheDocument();
    });

    const option = screen.getByText('domains.dataSources.sourceType.EXTERNAL');
    await user.click(option);

    await waitFor(() => {
      expect(sourceTypeInput).toHaveValue('domains.dataSources.sourceType.EXTERNAL');
    });

    const applyButton = screen.getByRole('button', { name: 'common.apply' });
    expect(applyButton).not.toBeDisabled();
    await user.click(applyButton);

    await waitFor(() => {
      expect(mockOnFiltersChange).toHaveBeenCalledWith([
        { field: 'sourceConfiguration.source_type_id', op: IFilterOperator.EQ, value: 'EXTERNAL' },
      ]);
    });
  });

  it('applies security type filter when selecting from autocomplete', async () => {
    const user = userEvent.setup();
    render(<DataSourcesFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      expect(
        screen.getByLabelText('domains.dataSources.fields.securityConfiguration.type'),
      ).toBeInTheDocument();
    });

    const securityTypeInput = screen.getByRole('combobox', {
      name: 'domains.dataSources.fields.securityConfiguration.type',
    });
    await user.click(securityTypeInput);

    await waitFor(() => {
      expect(screen.getByText('domains.dataSources.securityType.OTHER')).toBeInTheDocument();
    });

    const option = screen.getByText('domains.dataSources.securityType.OTHER');
    await user.click(option);

    await waitFor(() => {
      expect(securityTypeInput).toHaveValue('domains.dataSources.securityType.OTHER');
    });

    const applyButton = screen.getByRole('button', { name: 'common.apply' });
    expect(applyButton).not.toBeDisabled();
    await user.click(applyButton);

    await waitFor(() => {
      expect(mockOnFiltersChange).toHaveBeenCalledWith([
        {
          field: 'securityConfiguration.security_type_id',
          op: IFilterOperator.EQ,
          value: 'OTHER',
        },
      ]);
    });
  });

  it('resets source type and security type when reset button is clicked', async () => {
    const filters: IFilter[] = [
      { field: 'sourceConfiguration.source_type_id', op: IFilterOperator.EQ, value: 'EXTERNAL' },
      { field: 'securityConfiguration.security_type_id', op: IFilterOperator.EQ, value: 'OTHER' },
    ];
    render(<DataSourcesFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);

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

  it('clears source type when autocomplete is cleared', async () => {
    const user = userEvent.setup();
    const filters: IFilter[] = [
      { field: 'sourceConfiguration.source_type_id', op: IFilterOperator.EQ, value: 'EXTERNAL' },
    ];
    render(<DataSourcesFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      const clearButtons = screen.getAllByTitle('Clear');
      expect(clearButtons.length).toBeGreaterThan(0);
    });

    const clearButtons = screen.getAllByTitle('Clear');
    await user.click(clearButtons[0]);

    await waitFor(() => {
      const applyButton = screen.getByText('common.apply').closest('button');
      expect(applyButton).toBeDisabled();
    });
  });

  it('clears security type when autocomplete is cleared', async () => {
    const user = userEvent.setup();
    const filters: IFilter[] = [
      { field: 'securityConfiguration.security_type_id', op: IFilterOperator.EQ, value: 'OTHER' },
    ];
    render(<DataSourcesFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      const clearButtons = screen.getAllByTitle('Clear');
      expect(clearButtons.length).toBeGreaterThan(0);
    });

    const clearButtons = screen.getAllByTitle('Clear');
    await user.click(clearButtons[0]);

    await waitFor(() => {
      const applyButton = screen.getByText('common.apply').closest('button');
      expect(applyButton).toBeDisabled();
    });
  });
});

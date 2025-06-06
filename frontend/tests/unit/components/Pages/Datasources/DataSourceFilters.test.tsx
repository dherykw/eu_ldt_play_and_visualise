import { render, screen, fireEvent } from '@testing-library/react';
import DataSourceFilters from '../../../../../src/pages/DataSources/DataSourceFilters';

describe('DataSourceFilters', () => {
  const mockOnFiltersChange = jest.fn();

  beforeEach(() => {
    mockOnFiltersChange.mockClear();
  });

  it('renders without errors and displays the search field', () => {
    render(<DataSourceFilters onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);

    expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('common.search')).toBeInTheDocument();
  });

  it('calls onFiltersChange with empty filters on initial mount', () => {
    render(<DataSourceFilters onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    expect(mockOnFiltersChange).toHaveBeenCalledWith([]);
  });

  it('handleSearchChange updates filters and calls onFiltersChange', () => {
    render(<DataSourceFilters onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);

    const searchInput = screen.getByPlaceholderText('common.search');
    fireEvent.change(searchInput, { target: { value: 'test' } });

    expect(mockOnFiltersChange).toHaveBeenCalledWith([{ field: 'name', op: 'lk', value: 'test' }]);
  });

  it('handleRemoveAllFilters clears filters and calls onFiltersChange', () => {
    render(<DataSourceFilters onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);

    const searchInput = screen.getByPlaceholderText('common.search');
    fireEvent.change(searchInput, { target: { value: 'test' } });

    // Ensure the filter is set before clearing
    expect(mockOnFiltersChange).toHaveBeenCalledWith([{ field: 'name', op: 'lk', value: 'test' }]);
    const removeAllButton = screen.getByRole('button', { name: 'Remove filter' });
    fireEvent.click(removeAllButton);

    expect(mockOnFiltersChange).toHaveBeenCalledWith([]);
  });
});

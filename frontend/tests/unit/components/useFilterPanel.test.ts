// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { renderHook, act } from '@testing-library/react';
import { useFilterPanel } from '../../../src/components/Filters/useFilterPanel';
import { IFilter, IFilterOperator } from '../../../src/config/interfaces';

describe('useFilterPanel hook', () => {
  const mockOnFiltersChange = jest.fn();
  const initialFilters: IFilter[] = [];

  beforeEach(() => {
    mockOnFiltersChange.mockClear();
  });

  it('initializes with panel closed', () => {
    const { result } = renderHook(() =>
      useFilterPanel({ currentFilters: initialFilters, onFiltersChange: mockOnFiltersChange }),
    );

    expect(result.current.showFiltersPanel).toBe(false);
  });

  it('toggles filter panel', () => {
    const { result } = renderHook(() =>
      useFilterPanel({ currentFilters: initialFilters, onFiltersChange: mockOnFiltersChange }),
    );

    act(() => {
      result.current.handleToggleFiltersPanel();
    });
    expect(result.current.showFiltersPanel).toBe(true);

    act(() => {
      result.current.handleToggleFiltersPanel();
    });
    expect(result.current.showFiltersPanel).toBe(false);
  });

  it('closes filter panel', () => {
    const { result } = renderHook(() =>
      useFilterPanel({ currentFilters: initialFilters, onFiltersChange: mockOnFiltersChange }),
    );

    act(() => {
      result.current.handleToggleFiltersPanel();
    });
    expect(result.current.showFiltersPanel).toBe(true);

    act(() => {
      result.current.handleCloseFiltersPanel();
    });
    expect(result.current.showFiltersPanel).toBe(false);
  });

  it('handles search change with new value', () => {
    const { result } = renderHook(() =>
      useFilterPanel({ currentFilters: initialFilters, onFiltersChange: mockOnFiltersChange }),
    );

    act(() => {
      result.current.handleSearchChange('test value');
    });

    expect(mockOnFiltersChange).toHaveBeenCalledWith([
      { field: 'name', op: IFilterOperator.LK, value: 'test value' },
    ]);
  });

  it('handles search change with empty value', () => {
    const filtersWithSearch: IFilter[] = [
      { field: 'name', op: IFilterOperator.LK, value: 'existing' },
    ];
    const { result } = renderHook(() =>
      useFilterPanel({
        currentFilters: filtersWithSearch,
        onFiltersChange: mockOnFiltersChange,
      }),
    );

    act(() => {
      result.current.handleSearchChange('');
    });

    expect(mockOnFiltersChange).toHaveBeenCalledWith([]);
  });

  it('uses custom search field name', () => {
    const { result } = renderHook(() =>
      useFilterPanel({
        currentFilters: initialFilters,
        onFiltersChange: mockOnFiltersChange,
        searchFieldName: 'customField',
      }),
    );

    act(() => {
      result.current.handleSearchChange('test');
    });

    expect(mockOnFiltersChange).toHaveBeenCalledWith([
      { field: 'customField', op: IFilterOperator.LK, value: 'test' },
    ]);
  });

  it('applies filters and closes panel', () => {
    const { result } = renderHook(() =>
      useFilterPanel({ currentFilters: initialFilters, onFiltersChange: mockOnFiltersChange }),
    );

    act(() => {
      result.current.handleToggleFiltersPanel();
    });
    expect(result.current.showFiltersPanel).toBe(true);

    act(() => {
      result.current.handleApplyFilters([
        { name: 'status', value: 'active' },
        { name: 'type', value: 'urgent', operator: IFilterOperator.LK },
      ]);
    });

    expect(mockOnFiltersChange).toHaveBeenCalledWith([
      { field: 'status', op: IFilterOperator.EQ, value: 'active' },
      { field: 'type', op: IFilterOperator.LK, value: 'urgent' },
    ]);
    expect(result.current.showFiltersPanel).toBe(false);
  });

  it('applies filters with empty value (skips)', () => {
    const { result } = renderHook(() =>
      useFilterPanel({ currentFilters: initialFilters, onFiltersChange: mockOnFiltersChange }),
    );

    act(() => {
      result.current.handleApplyFilters([
        { name: 'status', value: '' },
        { name: 'type', value: 'valid' },
      ]);
    });

    expect(mockOnFiltersChange).toHaveBeenCalledWith([
      { field: 'type', op: IFilterOperator.EQ, value: 'valid' },
    ]);
  });

  it('removes specific filter', () => {
    const filters: IFilter[] = [
      { field: 'name', op: IFilterOperator.LK, value: 'test' },
      { field: 'status', op: IFilterOperator.EQ, value: 'active' },
    ];
    const { result } = renderHook(() =>
      useFilterPanel({ currentFilters: filters, onFiltersChange: mockOnFiltersChange }),
    );

    act(() => {
      result.current.handleRemoveFilter('status');
    });

    expect(mockOnFiltersChange).toHaveBeenCalledWith([
      { field: 'name', op: IFilterOperator.LK, value: 'test' },
    ]);
  });

  it('removes all filters except search', () => {
    const filters: IFilter[] = [
      { field: 'name', op: IFilterOperator.LK, value: 'search term' },
      { field: 'status', op: IFilterOperator.EQ, value: 'active' },
      { field: 'type', op: IFilterOperator.EQ, value: 'urgent' },
    ];
    const { result } = renderHook(() =>
      useFilterPanel({ currentFilters: filters, onFiltersChange: mockOnFiltersChange }),
    );

    act(() => {
      result.current.handleRemoveAllFilters();
    });

    expect(mockOnFiltersChange).toHaveBeenCalledWith([
      { field: 'name', op: IFilterOperator.LK, value: 'search term' },
    ]);
  });

  it('gets filter value for existing filter', () => {
    const filters: IFilter[] = [{ field: 'status', op: IFilterOperator.EQ, value: 'active' }];
    const { result } = renderHook(() =>
      useFilterPanel({ currentFilters: filters, onFiltersChange: mockOnFiltersChange }),
    );

    expect(result.current.getFilterValue('status')).toBe('active');
  });

  it('gets empty string for non-existing filter', () => {
    const { result } = renderHook(() =>
      useFilterPanel({ currentFilters: initialFilters, onFiltersChange: mockOnFiltersChange }),
    );

    expect(result.current.getFilterValue('nonExisting')).toBe('');
  });

  it('preserves existing filters when applying new ones', () => {
    const existingFilters: IFilter[] = [
      { field: 'category', op: IFilterOperator.EQ, value: 'books' },
    ];
    const { result } = renderHook(() =>
      useFilterPanel({
        currentFilters: existingFilters,
        onFiltersChange: mockOnFiltersChange,
      }),
    );

    act(() => {
      result.current.handleApplyFilters([{ name: 'status', value: 'available' }]);
    });

    expect(mockOnFiltersChange).toHaveBeenCalledWith([
      { field: 'category', op: IFilterOperator.EQ, value: 'books' },
      { field: 'status', op: IFilterOperator.EQ, value: 'available' },
    ]);
  });

  it('replaces existing filter when applying new value for same field', () => {
    const existingFilters: IFilter[] = [{ field: 'status', op: IFilterOperator.EQ, value: 'old' }];
    const { result } = renderHook(() =>
      useFilterPanel({
        currentFilters: existingFilters,
        onFiltersChange: mockOnFiltersChange,
      }),
    );

    act(() => {
      result.current.handleApplyFilters([{ name: 'status', value: 'new' }]);
    });

    expect(mockOnFiltersChange).toHaveBeenCalledWith([
      { field: 'status', op: IFilterOperator.EQ, value: 'new' },
    ]);
  });
});

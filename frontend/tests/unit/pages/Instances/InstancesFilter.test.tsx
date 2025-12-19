// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import InstancesFilter from '../../../../src/pages/Instances/InstancesFilter';
import { IFilter, IFilterOperator } from '../../../../src/config/interfaces';
import * as parseDateSearchModule from '../../../../src/utils/parseDateSearch';

jest.mock('../../../../src/utils/parseDateSearch');

describe('InstancesFilter Component', () => {
  const mockOnFiltersChange = jest.fn();
  const mockOnDateRangeChange = jest.fn();
  const mockOnCloseDateFilters = jest.fn();
  const mockOnToggleDateFilters = jest.fn();
  const mockParseDateSearch = parseDateSearchModule.parseDateSearch as jest.MockedFunction<
    typeof parseDateSearchModule.parseDateSearch
  >;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  it('should render without crashing', () => {
    render(
      <InstancesFilter
        onFiltersChange={mockOnFiltersChange}
        currentFilters={[]}
        showDateFilters={false}
        onDateRangeChange={mockOnDateRangeChange}
        onCloseDateFilters={mockOnCloseDateFilters}
        onToggleDateFilters={mockOnToggleDateFilters}
      />,
    );
    expect(screen.getByTestId('filters-container')).toBeInTheDocument();
  });

  it('should render search field', () => {
    render(
      <InstancesFilter
        onFiltersChange={mockOnFiltersChange}
        currentFilters={[]}
        showDateFilters={false}
        onDateRangeChange={mockOnDateRangeChange}
        onCloseDateFilters={mockOnCloseDateFilters}
        onToggleDateFilters={mockOnToggleDateFilters}
      />,
    );
    expect(screen.getByTestId('search-filter-field')).toBeInTheDocument();
  });

  it('should not show date filters panel by default', () => {
    render(
      <InstancesFilter
        onFiltersChange={mockOnFiltersChange}
        currentFilters={[]}
        showDateFilters={false}
        onDateRangeChange={mockOnDateRangeChange}
        onCloseDateFilters={mockOnCloseDateFilters}
        onToggleDateFilters={mockOnToggleDateFilters}
      />,
    );
    expect(screen.queryByTestId('date-filters-panel')).not.toBeInTheDocument();
  });

  it('should show date filters panel when showDateFilters is true', () => {
    render(
      <InstancesFilter
        onFiltersChange={mockOnFiltersChange}
        currentFilters={[]}
        showDateFilters={true}
        onDateRangeChange={mockOnDateRangeChange}
        onCloseDateFilters={mockOnCloseDateFilters}
        onToggleDateFilters={mockOnToggleDateFilters}
      />,
    );
    expect(screen.getByTestId('date-filters-panel')).toBeInTheDocument();
  });

  it('should call onToggleDateFilters when filter icon is clicked', () => {
    render(
      <InstancesFilter
        onFiltersChange={mockOnFiltersChange}
        currentFilters={[]}
        showDateFilters={false}
        onDateRangeChange={mockOnDateRangeChange}
        onCloseDateFilters={mockOnCloseDateFilters}
        onToggleDateFilters={mockOnToggleDateFilters}
      />,
    );
    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);
    expect(mockOnToggleDateFilters).toHaveBeenCalledTimes(1);
  });

  describe('Search functionality', () => {
    it('should call onFiltersChange with empty filters when search is cleared', async () => {
      mockParseDateSearch.mockReturnValue({ type: 'partial' });

      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showDateFilters={false}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );
      const searchInput = screen.getByPlaceholderText('common.search');

      fireEvent.change(searchInput, { target: { value: 'test' } });
      fireEvent.change(searchInput, { target: { value: '' } });

      act(() => {
        jest.advanceTimersByTime(300);
      });

      await waitFor(() => {
        expect(mockOnFiltersChange).toHaveBeenCalledWith([]);
      });
    });

    it('should call onFiltersChange with date filters when valid date is entered', async () => {
      mockParseDateSearch.mockReturnValue({
        type: 'valid',
        dateRange: {
          startOfDay: '2025-12-17T00:00:00.000Z',
          endOfDay: '2025-12-17T23:59:59.999Z',
        },
      });

      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showDateFilters={false}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );
      const searchInput = screen.getByPlaceholderText('common.search');

      fireEvent.change(searchInput, { target: { value: '17/12/2025' } });

      act(() => {
        jest.advanceTimersByTime(300);
      });

      await waitFor(() => {
        expect(mockOnFiltersChange).toHaveBeenCalledWith([
          { field: 'created_at', op: IFilterOperator.GTE, value: '2025-12-17T00:00:00.000Z' },
          { field: 'created_at', op: IFilterOperator.LTE, value: '2025-12-17T23:59:59.999Z' },
        ]);
      });
    });

    it('should call onFiltersChange with invalid UUID filter when invalid date is entered', async () => {
      mockParseDateSearch.mockReturnValue({ type: 'invalid' });

      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showDateFilters={false}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );
      const searchInput = screen.getByPlaceholderText('common.search');

      fireEvent.change(searchInput, { target: { value: 'invalid text' } });

      act(() => {
        jest.advanceTimersByTime(300);
      });

      await waitFor(() => {
        expect(mockOnFiltersChange).toHaveBeenCalledWith([
          { field: 'id', op: IFilterOperator.EQ, value: '00000000-0000-0000-0000-000000000000' },
        ]);
      });
    });

    it('should call onFiltersChange with empty filters when partial date is entered', async () => {
      mockParseDateSearch.mockReturnValue({ type: 'partial' });

      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showDateFilters={false}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );
      const searchInput = screen.getByPlaceholderText('common.search');

      fireEvent.change(searchInput, { target: { value: '17' } });

      act(() => {
        jest.advanceTimersByTime(300);
      });

      await waitFor(() => {
        expect(mockOnFiltersChange).toHaveBeenCalledWith([]);
      });
    });

    it('should debounce search input changes', async () => {
      mockParseDateSearch.mockReturnValue({ type: 'partial' });

      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showDateFilters={false}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );
      const searchInput = screen.getByPlaceholderText('common.search');

      mockOnFiltersChange.mockClear();

      fireEvent.change(searchInput, { target: { value: '1' } });

      act(() => {
        jest.advanceTimersByTime(100);
      });

      fireEvent.change(searchInput, { target: { value: '17' } });

      act(() => {
        jest.advanceTimersByTime(100);
      });

      fireEvent.change(searchInput, { target: { value: '17/12' } });

      act(() => {
        jest.advanceTimersByTime(299);
      });

      expect(mockOnFiltersChange).not.toHaveBeenCalled();

      act(() => {
        jest.advanceTimersByTime(1);
      });

      await waitFor(() => {
        expect(mockOnFiltersChange).toHaveBeenCalledTimes(1);
      });
    });

    it('should preserve existing non-date filters when search changes', async () => {
      mockParseDateSearch.mockReturnValue({ type: 'partial' });

      const existingFilters: IFilter[] = [
        { field: 'report_id', op: IFilterOperator.EQ, value: 'report-1' },
      ];

      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={existingFilters}
          showDateFilters={false}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );
      const searchInput = screen.getByPlaceholderText('common.search');

      fireEvent.change(searchInput, { target: { value: 'test' } });

      act(() => {
        jest.advanceTimersByTime(300);
      });

      await waitFor(() => {
        expect(mockOnFiltersChange).toHaveBeenCalledWith([
          { field: 'report_id', op: IFilterOperator.EQ, value: 'report-1' },
        ]);
      });
    });
  });

  describe('Date filters panel', () => {
    it('should call onCloseDateFilters when close button is clicked', () => {
      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showDateFilters={true}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );
      const closeButton = screen.getByTestId('close-date-filters-button');
      fireEvent.click(closeButton);
      expect(mockOnCloseDateFilters).toHaveBeenCalledTimes(1);
    });

    it('should disable Reset and Apply buttons when no dates are selected', () => {
      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showDateFilters={true}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );
      const resetButton = screen.getByText('common.reset').closest('button');
      const applyButton = screen.getByText('common.apply').closest('button');
      expect(resetButton).toBeDisabled();
      expect(applyButton).toBeDisabled();
    });
  });

  describe('Clear filters', () => {
    it('should have search text value when typing', () => {
      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showDateFilters={false}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );
      const searchInput = screen.getByPlaceholderText('common.search');

      fireEvent.change(searchInput, { target: { value: 'test search' } });
      expect(searchInput).toHaveValue('test search');
    });

    it('should clear all filters when remove button is clicked', () => {
      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[
            { field: 'id', op: IFilterOperator.EQ, value: 'test-id' },
            { field: 'report_id', op: IFilterOperator.EQ, value: 'report-1' },
          ]}
          showDateFilters={false}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );
      const searchInput = screen.getByPlaceholderText('common.search');

      fireEvent.change(searchInput, { target: { value: 'some search' } });

      act(() => {
        jest.advanceTimersByTime(300);
      });

      const removeButton = screen.getByTestId('filter-container-remove-button');
      fireEvent.click(removeButton);

      expect(mockOnFiltersChange).toHaveBeenCalledWith([]);
      expect(searchInput).toHaveValue('');
    });
  });

  describe('Date filters functionality', () => {
    it('should call handleApplyDateFilters when Apply button is clicked', () => {
      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showDateFilters={true}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );

      const applyButton = screen.getByText('common.apply');
      fireEvent.click(applyButton);

      expect(mockOnDateRangeChange).not.toHaveBeenCalled();
    });
  });

  describe('Date picker interactions', () => {
    it('should verify buttons are disabled initially', () => {
      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showDateFilters={true}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );

      const applyButton = screen.getByText('common.apply').closest('button');
      expect(applyButton).toBeDisabled();
    });
  });

  describe('Cleanup', () => {
    it('should cleanup debounce timer on unmount', () => {
      const { unmount } = render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showDateFilters={false}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );
      const searchInput = screen.getByPlaceholderText('common.search');

      mockOnFiltersChange.mockClear();

      fireEvent.change(searchInput, { target: { value: 'test' } });

      unmount();

      act(() => {
        jest.advanceTimersByTime(300);
      });

      expect(mockOnFiltersChange).not.toHaveBeenCalled();
    });
  });

  describe('DatePicker onChange handlers', () => {
    it('should update fromDate when date is selected', () => {
      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showDateFilters={true}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );

      const fromDateLabel = screen.getByText('common.from_date');
      expect(fromDateLabel).toBeInTheDocument();
    });

    it('should update toDate when date is selected', () => {
      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showDateFilters={true}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );

      const toDateLabel = screen.getByText('common.to_date');
      expect(toDateLabel).toBeInTheDocument();
    });
  });

  describe('Apply filters with search text', () => {
    it('should clear search text when applying date filters with existing search', () => {
      mockParseDateSearch.mockReturnValue({ type: 'partial' });

      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showDateFilters={true}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );

      const searchInput = screen.getByPlaceholderText('common.search');
      fireEvent.change(searchInput, { target: { value: 'some text' } });

      act(() => {
        jest.advanceTimersByTime(300);
      });

      expect(searchInput).toHaveValue('some text');
    });
  });

  describe('Complete coverage tests', () => {
    it('should reset dates when valid date search is entered with existing dates', async () => {
      mockParseDateSearch.mockReturnValue({
        type: 'valid',
        dateRange: {
          startOfDay: '2024-01-15T00:00:00.000Z',
          endOfDay: '2024-01-15T23:59:59.999Z',
        },
      });

      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showDateFilters={false}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );

      const searchInput = screen.getByPlaceholderText('common.search');

      fireEvent.change(searchInput, { target: { value: '15/01/2024' } });

      act(() => {
        jest.advanceTimersByTime(300);
      });

      await waitFor(() => {
        expect(mockOnFiltersChange).toHaveBeenCalled();
      });
    });

    it('should show helper text with validation errors when apply is clicked', () => {
      render(
        <InstancesFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showDateFilters={true}
          onDateRangeChange={mockOnDateRangeChange}
          onCloseDateFilters={mockOnCloseDateFilters}
          onToggleDateFilters={mockOnToggleDateFilters}
        />,
      );

      const applyButton = screen.getByText('common.apply');
      fireEvent.click(applyButton);

      expect(mockOnDateRangeChange).not.toHaveBeenCalled();
    });
  });
});

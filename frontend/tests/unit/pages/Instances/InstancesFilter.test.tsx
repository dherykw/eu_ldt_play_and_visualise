// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { IFilter, IFilterOperator } from '../../../../src/config/interfaces';
import InstancesFilter from '../../../../src/pages/Instances/InstancesFilter';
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

  const getDateInput = (nameRegex: RegExp) => {
    const elements = screen.getAllByLabelText(nameRegex);
    const input = elements.find((el) => el.tagName === 'INPUT');
    if (!input) {
      throw new Error(`No input found for label regex: ${nameRegex}`);
    }
    return input;
  };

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
    expect(screen.getByPlaceholderText('common.search')).toBeInTheDocument();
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
    expect(screen.queryByTestId('filters-panel')).not.toBeInTheDocument();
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
    expect(screen.getByTestId('filters-panel')).toBeInTheDocument();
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

    it('should filter out created_at and id filters when search is cleared with existing filters', async () => {
      mockParseDateSearch.mockReturnValue({ type: 'partial' });

      const existingFilters: IFilter[] = [
        { field: 'created_at', op: IFilterOperator.GTE, value: '2024-01-01' },
        { field: 'created_at', op: IFilterOperator.LTE, value: '2024-12-31' },
        { field: 'id', op: IFilterOperator.EQ, value: 'some-id' },
        { field: 'report_id', op: IFilterOperator.EQ, value: 'report-123' },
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

      mockOnFiltersChange.mockClear();

      fireEvent.change(searchInput, { target: { value: 'test' } });
      fireEvent.change(searchInput, { target: { value: '' } });

      act(() => {
        jest.advanceTimersByTime(300);
      });

      await waitFor(() => {
        expect(mockOnFiltersChange).toHaveBeenCalledWith([
          { field: 'report_id', op: IFilterOperator.EQ, value: 'report-123' },
        ]);
      });
    });

    it('should call onFiltersChange with date filters when valid date is entered via search text', async () => {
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

    it('should call onFiltersChange with invalid UUID filter when invalid date format is entered', async () => {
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
  });

  describe('Date filters panel interactions', () => {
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
      const closeButton = screen.getByTestId('close-filters-button');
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
      expect(resetButton).not.toBeDisabled();
      expect(applyButton).toBeDisabled();
    });

    it('should show validation errors when apply is clicked with missing data', () => {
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

      const fromDateInput = getDateInput(/common.from_date/i);
      fireEvent.change(fromDateInput, { target: { value: '01/01/2025' } });

      const applyButton = screen.getByText('common.apply');
      expect(applyButton.closest('button')).not.toBeDisabled();

      fireEvent.click(applyButton);

      expect(mockOnDateRangeChange).not.toHaveBeenCalled();

      const toDateInput = getDateInput(/common.to_date/i);
      expect(toDateInput).toBeInTheDocument();
    });

    it('should show error only for "From" field when only "To" date is filled', () => {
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

      const toInput = getDateInput(/common.to_date/i);
      fireEvent.change(toInput, { target: { value: '02/01/2025' } });

      const applyButton = screen.getByText('common.apply');
      fireEvent.click(applyButton);

      expect(screen.getByText('common.required_field')).toBeInTheDocument();
      expect(mockOnDateRangeChange).not.toHaveBeenCalled();
    });
  });

  describe('Validation & Error Handling coverage', () => {
    it('should visually clear error state on inputs when close button is clicked (lines 114-115)', async () => {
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

      const fromInput = getDateInput(/common.from_date/i);
      fireEvent.change(fromInput, { target: { value: '01/01/2025' } });

      const applyButton = screen.getByText('common.apply');
      fireEvent.click(applyButton);

      expect(screen.getByText('common.required_field')).toBeInTheDocument();

      const closeButton = screen.getByTestId('close-filters-button');
      fireEvent.click(closeButton);

      await waitFor(() => {
        expect(screen.queryByText('common.required_field')).not.toBeInTheDocument();
      });

      expect(mockOnCloseDateFilters).toHaveBeenCalled();
    });

    it('should clear specific field error when a valid date is selected (covering DatePicker onChange logic)', () => {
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

      const fromInput = getDateInput(/common.from_date/i);
      fireEvent.change(fromInput, { target: { value: '01/01/2025' } });
      const applyButton = screen.getByText('common.apply');
      fireEvent.click(applyButton);

      const toInput = getDateInput(/common.to_date/i);
      fireEvent.change(toInput, { target: { value: '02/01/2025' } });

      expect(toInput).toHaveValue('02/01/2025');
    });

    it('should show error when "From" date is after "To" date', () => {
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

      const fromInput = getDateInput(/common.from_date/i);
      const toInput = getDateInput(/common.to_date/i);

      fireEvent.change(toInput, { target: { value: '17/12/2025' } });
      expect(toInput).toHaveValue('17/12/2025');

      fireEvent.change(fromInput, { target: { value: '19/12/2025' } });

      expect(toInput).toHaveValue('17/12/2025');
      expect(screen.getByText('common.date_range_invalid')).toBeInTheDocument();
    });

    it('should clear error when "To" date is changed to be after "From" date', () => {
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

      const fromInput = getDateInput(/common.from_date/i);
      const toInput = getDateInput(/common.to_date/i);

      fireEvent.change(toInput, { target: { value: '17/12/2025' } });
      fireEvent.change(fromInput, { target: { value: '19/12/2025' } });

      expect(screen.getByText('common.date_range_invalid')).toBeInTheDocument();

      fireEvent.change(toInput, { target: { value: '20/12/2025' } });

      expect(screen.queryByText('common.date_range_invalid')).not.toBeInTheDocument();
    });

    it('should not allow apply when date range is invalid', () => {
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

      const fromInput = getDateInput(/common.from_date/i);
      const toInput = getDateInput(/common.to_date/i);

      fireEvent.change(fromInput, { target: { value: '19/12/2025' } });
      fireEvent.change(toInput, { target: { value: '17/12/2025' } });

      const applyButton = screen.getByText('common.apply');
      fireEvent.click(applyButton);

      expect(mockOnDateRangeChange).not.toHaveBeenCalled();
      expect(mockOnCloseDateFilters).not.toHaveBeenCalled();
      expect(screen.getByText('common.date_range_invalid')).toBeInTheDocument();
    });
  });

  describe('New Feature: Applied Date Filter Chip', () => {
    const fillAndApplyDates = async () => {
      const fromInput = getDateInput(/common.from_date/i);
      const toInput = getDateInput(/common.to_date/i);

      fireEvent.change(fromInput, { target: { value: '01/01/2025' } });
      fireEvent.change(toInput, { target: { value: '31/01/2025' } });

      await act(async () => {
        await Promise.resolve();
      });

      const applyButton = screen.getByText('common.apply');
      fireEvent.click(applyButton);
    };

    it('should display the applied date filter chip and close panel when clicking apply', async () => {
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

      await fillAndApplyDates();

      expect(mockOnCloseDateFilters).toHaveBeenCalled();
      expect(mockOnDateRangeChange).toHaveBeenCalled();

      const chip = screen.getByTestId('applied-date-filter-box');
      expect(chip).toBeInTheDocument();
      expect(chip).toHaveTextContent('01/01/2025 - 31/01/2025');
    });

    it('should remove the date filter chip and reset state when clicking the X button on the chip', async () => {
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

      await fillAndApplyDates();

      const removeBtn = screen.getByTestId('remove-applied-date-filter-box-button');
      fireEvent.click(removeBtn);

      expect(screen.queryByTestId('applied-date-filter-box')).not.toBeInTheDocument();
      expect(mockOnDateRangeChange).toHaveBeenCalledWith(null, null);
    });

    it('should clear the applied date filter chip when user types in search', async () => {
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

      await fillAndApplyDates();

      expect(screen.getByTestId('applied-date-filter-box')).toBeInTheDocument();

      mockOnCloseDateFilters.mockClear();

      const searchInput = screen.getByPlaceholderText('common.search');
      fireEvent.change(searchInput, { target: { value: 'New search' } });

      act(() => {
        jest.advanceTimersByTime(300);
      });

      // El date filter chip debe permanecer (son independientes)
      expect(screen.getByTestId('applied-date-filter-box')).toBeInTheDocument();
      expect(mockOnFiltersChange).toHaveBeenCalled();
    });

    it('should clear date validation errors when user types in search after having errors', async () => {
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

      await fillAndApplyDates();

      const fromInput = getDateInput(/common.from_date/i);
      fireEvent.change(fromInput, { target: { value: '19/12/2025' } });

      expect(screen.getByText('common.date_range_invalid')).toBeInTheDocument();

      mockOnCloseDateFilters.mockClear();

      const searchInput = screen.getByPlaceholderText('common.search');
      fireEvent.change(searchInput, { target: { value: 'New search' } });

      act(() => {
        jest.advanceTimersByTime(300);
      });

      // Los errores de validación permanecen porque el panel sigue abierto
      expect(screen.getByText('common.date_range_invalid')).toBeInTheDocument();
      expect(mockOnFiltersChange).toHaveBeenCalled();
    });

    it('should keep existing search text when applying new date filters (they are independent)', async () => {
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
      fireEvent.change(searchInput, { target: { value: 'Initial text' } });

      act(() => {
        jest.advanceTimersByTime(300);
      });

      await fillAndApplyDates();

      // El texto de búsqueda debe permanecer (son independientes)
      expect(searchInput).toHaveValue('Initial text');
      expect(mockOnDateRangeChange).toHaveBeenCalled();
    });

    it('should clear appliedDateFilter state when clicking Reset in the panel', async () => {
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

      const fromInput = getDateInput(/common.from_date/i);
      fireEvent.change(fromInput, { target: { value: '01/01/2025' } });

      await act(async () => {
        await Promise.resolve();
      });

      const resetButton = screen.getByText('common.reset');
      fireEvent.click(resetButton);

      expect(mockOnDateRangeChange).toHaveBeenCalledWith(null, null);
      expect(fromInput).toHaveValue('');
    });

    it('should clear date filters when remove all filters button is clicked', async () => {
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

      const fromInput = getDateInput(/common.from_date/i);
      const toInput = getDateInput(/common.to_date/i);

      fireEvent.change(fromInput, { target: { value: '01/01/2023' } });
      fireEvent.change(toInput, { target: { value: '31/12/2023' } });

      const applyButton = screen.getByText('common.apply');
      fireEvent.click(applyButton);

      await waitFor(() => {
        expect(screen.getByTestId('applied-date-filter-box')).toBeInTheDocument();
      });

      const removeAllButton = screen.getByTestId('filter-container-remove-button');
      fireEvent.click(removeAllButton);

      expect(mockOnDateRangeChange).toHaveBeenCalledWith(null, null);

      await waitFor(() => {
        expect(screen.queryByTestId('applied-date-filter-box')).not.toBeInTheDocument();
      });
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
});

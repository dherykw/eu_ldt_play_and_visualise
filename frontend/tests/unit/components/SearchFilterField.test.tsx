// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import SearchFilterField from '../../../src/components/Filters/SearchFilterField';

describe('SearchFilterField', () => {
  it('renders without errors', () => {
    const onChange = jest.fn();
    render(<SearchFilterField value="" onChange={onChange} />);
    const searchInput = screen.getByPlaceholderText('common.search');
    expect(searchInput).toBeInTheDocument();
  });

  it('calls onChange prop when the input value changes', async () => {
    jest.useFakeTimers();
    const onChange = jest.fn();
    render(<SearchFilterField value="" onChange={onChange} />);
    const searchInput = screen.getByPlaceholderText('common.search');
    fireEvent.change(searchInput, { target: { value: 'test' } });

    jest.advanceTimersByTime(500);

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith('test');
    });

    jest.useRealTimers();
  });

  it('displays the placeholder text correctly', () => {
    const onChange = jest.fn();
    render(<SearchFilterField value="" onChange={onChange} placeholder="Custom Placeholder" />);
    const searchInput = screen.getByPlaceholderText('Custom Placeholder');
    expect(searchInput).toBeInTheDocument();
  });

  it('should have data-testid attributes', () => {
    render(<SearchFilterField value="" onChange={jest.fn()} />);
    const searchFilterField = screen.getByTestId('search-filter-field');
    const searchFilterInput = screen.getByTestId('search-filter-input');

    expect(searchFilterField).toBeInTheDocument();
    expect(searchFilterInput).toBeInTheDocument();
  });

  it('shows clear button when value is not empty', () => {
    render(<SearchFilterField value="test value" onChange={jest.fn()} />);
    const clearButton = screen.getByLabelText('clear search');
    expect(clearButton).toBeInTheDocument();
  });

  it('does not show clear button when value is empty', () => {
    render(<SearchFilterField value="" onChange={jest.fn()} />);
    const clearButton = screen.queryByLabelText('clear search');
    expect(clearButton).not.toBeInTheDocument();
  });

  it('calls onChange with empty string when clear button is clicked', () => {
    const onChange = jest.fn();
    render(<SearchFilterField value="test value" onChange={onChange} />);
    const clearButton = screen.getByLabelText('clear search');
    fireEvent.click(clearButton);
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('calls onFilterIconClick when filter icon is clicked', () => {
    const onFilterIconClick = jest.fn();
    render(
      <SearchFilterField value="" onChange={jest.fn()} onFilterIconClick={onFilterIconClick} />,
    );
    const filterIcon = screen.getByLabelText('filter icon');
    fireEvent.click(filterIcon);
    expect(onFilterIconClick).toHaveBeenCalledTimes(1);
  });

  it('does not render filter icon when onFilterIconClick is not provided', () => {
    render(<SearchFilterField value="" onChange={jest.fn()} />);
    const filterIcon = screen.queryByLabelText('filter icon');
    expect(filterIcon).not.toBeInTheDocument();
  });
});

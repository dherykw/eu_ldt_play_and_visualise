// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, screen, fireEvent } from '@testing-library/react';
import SearchFilterField from '../../../src/components/Filters/SearchFilterField';

describe('SearchFilterField', () => {
  it('renders without errors', () => {
    const onChange = jest.fn();
    render(<SearchFilterField value="" onChange={onChange} />);
    const searchInput = screen.getByPlaceholderText('common.search');
    expect(searchInput).toBeInTheDocument();
  });

  it('calls onChange prop when the input value changes', () => {
    const onChange = jest.fn();
    render(<SearchFilterField value="" onChange={onChange} />);
    const searchInput = screen.getByPlaceholderText('common.search');
    fireEvent.change(searchInput, { target: { value: 'test' } });
    expect(onChange).toHaveBeenNthCalledWith(1, 'test');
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
});

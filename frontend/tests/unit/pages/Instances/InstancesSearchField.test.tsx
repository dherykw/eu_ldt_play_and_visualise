// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import InstancesSearchField from '../../../../src/pages/Instances/InstancesSearchField';

describe('InstancesSearchField Component', () => {
  const mockOnChange = jest.fn();
  const mockOnFilterIconClick = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should render without crashing', () => {
    render(<InstancesSearchField value="" onChange={mockOnChange} />);
    expect(screen.getByTestId('search-filter-field')).toBeInTheDocument();
  });

  it('should render with default placeholder', () => {
    render(<InstancesSearchField value="" onChange={mockOnChange} />);
    const input = screen.getByPlaceholderText('common.search');
    expect(input).toBeInTheDocument();
  });

  it('should render with custom placeholder', () => {
    render(
      <InstancesSearchField
        value=""
        onChange={mockOnChange}
        placeholder="Custom placeholder text"
      />,
    );
    const input = screen.getByPlaceholderText('Custom placeholder text');
    expect(input).toBeInTheDocument();
  });

  it('should display the provided value', () => {
    render(<InstancesSearchField value="test value" onChange={mockOnChange} />);
    const input = screen.getByPlaceholderText('common.search');
    expect(input).toHaveValue('test value');
  });

  it('should display empty string when value is undefined', () => {
    render(<InstancesSearchField value={undefined} onChange={mockOnChange} />);
    const input = screen.getByPlaceholderText('common.search');
    expect(input).toHaveValue('');
  });

  it('should call onChange when input value changes', () => {
    render(<InstancesSearchField value="" onChange={mockOnChange} />);
    const input = screen.getByPlaceholderText('common.search');

    act(() => {
      fireEvent.change(input, { target: { value: 'new search text' } });
      jest.runAllTimers();
    });

    expect(mockOnChange).toHaveBeenCalledTimes(1);
    expect(mockOnChange).toHaveBeenCalledWith('new search text');
  });

  it('should render filter icon button', () => {
    render(
      <InstancesSearchField
        value=""
        onChange={mockOnChange}
        onFilterIconClick={mockOnFilterIconClick}
      />,
    );
    const filterButton = screen.getByRole('button', { name: 'filter icon' });
    expect(filterButton).toBeInTheDocument();
  });

  it('should call onFilterIconClick when filter icon is clicked', () => {
    render(
      <InstancesSearchField
        value=""
        onChange={mockOnChange}
        onFilterIconClick={mockOnFilterIconClick}
      />,
    );
    const filterButton = screen.getByRole('button', { name: 'filter icon' });

    fireEvent.click(filterButton);

    expect(mockOnFilterIconClick).toHaveBeenCalledTimes(1);
  });

  it('should not render filter icon button when onFilterIconClick is not provided', () => {
    render(<InstancesSearchField value="" onChange={mockOnChange} />);
    const filterButton = screen.queryByRole('button', { name: 'filter icon' });
    expect(filterButton).not.toBeInTheDocument();
  });

  it('should not render filter icon button when onFilterIconClick is explicitly undefined', () => {
    render(<InstancesSearchField value="" onChange={mockOnChange} onFilterIconClick={undefined} />);
    const filterButton = screen.queryByRole('button', { name: 'filter icon' });
    expect(filterButton).not.toBeInTheDocument();
  });

  it('should render with default width when width prop is not provided', () => {
    render(<InstancesSearchField value="" onChange={mockOnChange} />);
    const container = screen.getByTestId('search-filter-field');
    expect(container).toBeInTheDocument();
  });

  it('should render with custom width when width prop is provided', () => {
    const customWidth = { xs: '50%', sm: '200px' };
    render(<InstancesSearchField value="" onChange={mockOnChange} width={customWidth} />);
    const container = screen.getByTestId('search-filter-field');
    expect(container).toBeInTheDocument();
  });

  it('should handle multiple onChange calls', () => {
    render(<InstancesSearchField value="" onChange={mockOnChange} />);
    const input = screen.getByPlaceholderText('common.search');

    act(() => {
      fireEvent.change(input, { target: { value: 'first' } });
      jest.runAllTimers();
    });

    act(() => {
      fireEvent.change(input, { target: { value: 'second' } });
      jest.runAllTimers();
    });

    act(() => {
      fireEvent.change(input, { target: { value: 'third' } });
      jest.runAllTimers();
    });

    expect(mockOnChange).toHaveBeenCalledTimes(3);
    expect(mockOnChange).toHaveBeenNthCalledWith(1, 'first');
    expect(mockOnChange).toHaveBeenNthCalledWith(2, 'second');
    expect(mockOnChange).toHaveBeenNthCalledWith(3, 'third');
  });

  it('should handle special characters in input', () => {
    render(<InstancesSearchField value="" onChange={mockOnChange} />);
    const input = screen.getByPlaceholderText('common.search');

    act(() => {
      fireEvent.change(input, { target: { value: '!@#$%^&*()' } });
      jest.runAllTimers();
    });

    expect(mockOnChange).toHaveBeenCalledWith('!@#$%^&*()');
  });

  it('should handle numbers in input', () => {
    render(<InstancesSearchField value="" onChange={mockOnChange} />);
    const input = screen.getByPlaceholderText('common.search');

    act(() => {
      fireEvent.change(input, { target: { value: '12345' } });
      jest.runAllTimers();
    });

    expect(mockOnChange).toHaveBeenCalledWith('12345');
  });

  it('should handle empty string when clearing input', () => {
    render(<InstancesSearchField value="existing value" onChange={mockOnChange} />);
    const input = screen.getByPlaceholderText('common.search');

    act(() => {
      fireEvent.change(input, { target: { value: '' } });
      jest.runAllTimers();
    });

    expect(mockOnChange).toHaveBeenCalledWith('');
  });

  it('should clear input when clear button is clicked', () => {
    render(<InstancesSearchField value="test value" onChange={mockOnChange} />);

    const clearButton = screen.getByLabelText('clear search');
    fireEvent.click(clearButton);

    expect(mockOnChange).toHaveBeenCalledWith('');
  });
});

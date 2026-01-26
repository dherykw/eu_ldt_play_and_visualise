// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FilterAutocomplete from '../../../../src/components/Filters/FilterAutocomplete';

describe('FilterAutocomplete Component', () => {
  const mockOnChange = jest.fn();
  const mockOptions = ['Option 1', 'Option 2', 'Option 3'];

  beforeEach(() => {
    mockOnChange.mockClear();
  });

  it('renders without crashing', () => {
    render(
      <FilterAutocomplete
        value={null}
        onChange={mockOnChange}
        options={mockOptions}
        getOptionLabel={(option) => option}
        label="Test Label"
      />,
    );
    expect(screen.getByLabelText('Test Label')).toBeInTheDocument();
  });

  it('renders with initial value', () => {
    render(
      <FilterAutocomplete
        value="Option 1"
        onChange={mockOnChange}
        options={mockOptions}
        getOptionLabel={(option) => option}
        label="Test Label"
      />,
    );
    const input = screen.getByRole('combobox');
    expect(input).toHaveValue('Option 1');
  });

  it('displays placeholder text', () => {
    render(
      <FilterAutocomplete
        value={null}
        onChange={mockOnChange}
        options={mockOptions}
        getOptionLabel={(option) => option}
        label="Test Label"
      />,
    );
    expect(screen.getByPlaceholderText('common.search')).toBeInTheDocument();
  });

  it('calls onChange when selecting an option', async () => {
    const user = userEvent.setup();
    render(
      <FilterAutocomplete
        value={null}
        onChange={mockOnChange}
        options={mockOptions}
        getOptionLabel={(option) => option}
        label="Test Label"
      />,
    );

    const input = screen.getByRole('combobox');
    await user.click(input);

    await waitFor(() => {
      expect(screen.getByText('Option 2')).toBeInTheDocument();
    });

    const option = screen.getByText('Option 2');
    await user.click(option);

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalledWith('Option 2');
    });
  });

  it('calls onChange with null when clearing selection', async () => {
    const user = userEvent.setup();
    render(
      <FilterAutocomplete
        value="Option 1"
        onChange={mockOnChange}
        options={mockOptions}
        getOptionLabel={(option) => option}
        label="Test Label"
      />,
    );

    const clearButton = screen.getByTitle('Clear');
    await user.click(clearButton);

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalledWith(null);
    });
  });

  it('displays no options text when no options match', async () => {
    const user = userEvent.setup();
    render(
      <FilterAutocomplete
        value={null}
        onChange={mockOnChange}
        options={[]}
        getOptionLabel={(option) => option}
        label="Test Label"
      />,
    );

    const input = screen.getByRole('combobox');
    await user.click(input);

    await waitFor(() => {
      expect(screen.getByText('common.noOptions')).toBeInTheDocument();
    });
  });

  it('uses custom isOptionEqualToValue when provided', () => {
    const customIsEqual = jest.fn((option, value) => option === value);
    render(
      <FilterAutocomplete
        value="Option 1"
        onChange={mockOnChange}
        options={mockOptions}
        getOptionLabel={(option) => option}
        label="Test Label"
        isOptionEqualToValue={customIsEqual}
      />,
    );

    expect(screen.getByRole('combobox')).toHaveValue('Option 1');
  });

  it('applies custom testId when provided', () => {
    render(
      <FilterAutocomplete
        value={null}
        onChange={mockOnChange}
        options={mockOptions}
        getOptionLabel={(option) => option}
        label="Test Label"
        testId="custom-test-id"
      />,
    );

    expect(screen.getByTestId('custom-test-id')).toBeInTheDocument();
  });

  it('works with complex object options', async () => {
    const user = userEvent.setup();
    const objectOptions = [
      { id: '1', name: 'Item 1' },
      { id: '2', name: 'Item 2' },
    ];

    render(
      <FilterAutocomplete
        value={objectOptions[0]}
        onChange={mockOnChange}
        options={objectOptions}
        getOptionLabel={(option) => option.name}
        label="Test Label"
        isOptionEqualToValue={(option, value) => option.id === value?.id}
      />,
    );

    const input = screen.getByRole('combobox');
    expect(input).toHaveValue('Item 1');

    await user.click(input);

    await waitFor(() => {
      expect(screen.getByText('Item 2')).toBeInTheDocument();
    });

    const option = screen.getByText('Item 2');
    await user.click(option);

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalledWith(objectOptions[1]);
    });
  });
});

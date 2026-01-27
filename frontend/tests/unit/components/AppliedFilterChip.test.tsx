// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { fireEvent, render, screen } from '@testing-library/react';
import AppliedFilterChip from '../../../src/components/Filters/AppliedFilterChip';

describe('AppliedFilterChip Component', () => {
  it('renders label and value correctly', () => {
    render(<AppliedFilterChip label="Test Label" value="Test Value" onRemove={() => {}} />);

    expect(screen.getByText(/Test Label:/)).toBeInTheDocument();
    expect(screen.getByText('Test Value')).toBeInTheDocument();
  });

  it('calls onRemove when close button is clicked', () => {
    const onRemove = jest.fn();
    render(
      <AppliedFilterChip
        label="Test Label"
        value="Test Value"
        onRemove={onRemove}
        testId="test-filter"
      />,
    );

    const removeButton = screen.getByTestId('remove-test-filter-button');
    fireEvent.click(removeButton);

    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('renders without testId prop', () => {
    render(<AppliedFilterChip label="No ID" value="Value" onRemove={() => {}} />);

    expect(screen.getByText(/No ID:/)).toBeInTheDocument();
    expect(screen.queryByTestId('remove-undefined-button')).not.toBeInTheDocument();
  });

  it('renders with custom testId', () => {
    render(
      <AppliedFilterChip
        label="Custom"
        value="Value"
        onRemove={() => {}}
        testId="custom-filter-id"
      />,
    );

    expect(screen.getByTestId('custom-filter-id')).toBeInTheDocument();
    expect(screen.getByTestId('remove-custom-filter-id-button')).toBeInTheDocument();
  });
});

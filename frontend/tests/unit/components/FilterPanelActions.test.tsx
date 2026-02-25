// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { fireEvent, render, screen } from '@testing-library/react';
import FilterPanelActions from '../../../src/components/Filters/FilterPanelActions';

describe('FilterPanelActions Component', () => {
  const mockOnReset = jest.fn();
  const mockOnApply = jest.fn();

  beforeEach(() => {
    mockOnReset.mockClear();
    mockOnApply.mockClear();
  });

  it('renders reset and apply buttons', () => {
    render(<FilterPanelActions onReset={mockOnReset} onApply={mockOnApply} disabled={false} />);
    expect(screen.getByText('common.reset')).toBeInTheDocument();
    expect(screen.getByText('common.apply')).toBeInTheDocument();
  });

  it('calls onReset when reset button is clicked', () => {
    render(<FilterPanelActions onReset={mockOnReset} onApply={mockOnApply} disabled={false} />);
    const resetButton = screen.getByText('common.reset');
    fireEvent.click(resetButton);
    expect(mockOnReset).toHaveBeenCalledTimes(1);
  });

  it('calls onApply when apply button is clicked', () => {
    render(<FilterPanelActions onReset={mockOnReset} onApply={mockOnApply} disabled={false} />);
    const applyButton = screen.getByText('common.apply');
    fireEvent.click(applyButton);
    expect(mockOnApply).toHaveBeenCalledTimes(1);
  });

  it('disables apply button when disabled prop is true', () => {
    render(<FilterPanelActions onReset={mockOnReset} onApply={mockOnApply} disabled={true} />);
    const resetButton = screen.getByText('common.reset').closest('button');
    const applyButton = screen.getByText('common.apply').closest('button');
    expect(resetButton).not.toBeDisabled();
    expect(applyButton).toBeDisabled();
  });

  it('enables buttons when disabled prop is false', () => {
    render(<FilterPanelActions onReset={mockOnReset} onApply={mockOnApply} disabled={false} />);
    const resetButton = screen.getByText('common.reset').closest('button');
    const applyButton = screen.getByText('common.apply').closest('button');
    expect(resetButton).not.toBeDisabled();
    expect(applyButton).not.toBeDisabled();
  });
});

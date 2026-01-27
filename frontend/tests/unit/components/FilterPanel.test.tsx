// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render, screen, fireEvent } from '@testing-library/react';
import FilterPanel from '../../../src/components/Filters/FilterPanel';

describe('FilterPanel Component', () => {
  const mockOnClose = jest.fn();

  beforeEach(() => {
    mockOnClose.mockClear();
  });

  it('renders nothing when open is false', () => {
    const { container } = render(
      <FilterPanel open={false} onClose={mockOnClose}>
        <div>Content</div>
      </FilterPanel>,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders panel when open is true', () => {
    render(
      <FilterPanel open={true} onClose={mockOnClose}>
        <div>Panel Content</div>
      </FilterPanel>,
    );
    expect(screen.getByTestId('filters-panel')).toBeInTheDocument();
    expect(screen.getByText('Panel Content')).toBeInTheDocument();
  });

  it('renders close button', () => {
    render(
      <FilterPanel open={true} onClose={mockOnClose}>
        <div>Content</div>
      </FilterPanel>,
    );
    expect(screen.getByTestId('close-filters-button')).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', () => {
    render(
      <FilterPanel open={true} onClose={mockOnClose}>
        <div>Content</div>
      </FilterPanel>,
    );
    const closeButton = screen.getByTestId('close-filters-button');
    fireEvent.click(closeButton);
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('renders children correctly', () => {
    render(
      <FilterPanel open={true} onClose={mockOnClose}>
        <div data-testid="child-element">Child 1</div>
        <div data-testid="another-child">Child 2</div>
      </FilterPanel>,
    );
    expect(screen.getByTestId('child-element')).toBeInTheDocument();
    expect(screen.getByTestId('another-child')).toBeInTheDocument();
  });
});

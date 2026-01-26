// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render, screen } from '@testing-library/react';
import FilterPanelContent from '../../../src/components/Filters/FilterPanelContent';

describe('FilterPanelContent Component', () => {
  it('renders children correctly', () => {
    render(
      <FilterPanelContent>
        <div data-testid="child-1">Child 1</div>
        <div data-testid="child-2">Child 2</div>
      </FilterPanelContent>,
    );
    expect(screen.getByTestId('child-1')).toBeInTheDocument();
    expect(screen.getByTestId('child-2')).toBeInTheDocument();
  });

  it('renders single child', () => {
    render(
      <FilterPanelContent>
        <div data-testid="only-child">Only Child</div>
      </FilterPanelContent>,
    );
    expect(screen.getByTestId('only-child')).toBeInTheDocument();
  });

  it('renders multiple children', () => {
    render(
      <FilterPanelContent>
        <div>First</div>
        <div>Second</div>
        <div>Third</div>
      </FilterPanelContent>,
    );
    expect(screen.getByText('First')).toBeInTheDocument();
    expect(screen.getByText('Second')).toBeInTheDocument();
    expect(screen.getByText('Third')).toBeInTheDocument();
  });
});

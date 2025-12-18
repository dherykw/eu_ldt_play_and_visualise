// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render, screen, fireEvent } from '@testing-library/react';
import ReportsFormDetailsItemsList from '../../../../../../src/pages/Report/ReportsForm/shared/ReportsFormDetailsItemsList';
import { LayerItem } from '../../../../../../src/models/reports.model';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        'domains.reports.sections.layers': 'Layers',
        'domains.reports.sections.plots': 'Plots',
        'domains.reports.fields.name': 'Name',
      };
      return translations[key] || key;
    },
  }),
}));

describe('ReportsFormDetailsItemsList', () => {
  const mockItems: LayerItem[] = [
    { id: 'item-1', name: 'Item Alpha' },
    { id: 'item-2', name: 'Item Beta' },
    { id: 'item-3', name: 'Item Gamma' },
  ];

  describe('Rendering', () => {
    it('should render the component with custom title', () => {
      render(
        <ReportsFormDetailsItemsList
          items={mockItems}
          titleKey="domains.reports.sections.layers"
        />,
      );

      expect(screen.getByText('Layers')).toBeInTheDocument();
      expect(screen.getByText('Name')).toBeInTheDocument();
    });

    it('should render all items', () => {
      render(
        <ReportsFormDetailsItemsList items={mockItems} titleKey="domains.reports.sections.plots" />,
      );

      expect(screen.getByText('Item Alpha')).toBeInTheDocument();
      expect(screen.getByText('Item Beta')).toBeInTheDocument();
      expect(screen.getByText('Item Gamma')).toBeInTheDocument();
    });

    it('should render empty state when no items provided', () => {
      render(<ReportsFormDetailsItemsList items={[]} titleKey="domains.reports.sections.layers" />);

      expect(screen.getByText('Layers')).toBeInTheDocument();
      expect(screen.getByText('-')).toBeInTheDocument();
    });

    it('should render sort button', () => {
      render(
        <ReportsFormDetailsItemsList
          items={mockItems}
          titleKey="domains.reports.sections.layers"
        />,
      );

      const sortButton = screen.getByLabelText('sort');
      expect(sortButton).toBeInTheDocument();
    });
  });

  describe('Sorting functionality', () => {
    it('should display items in ascending order by default', () => {
      render(
        <ReportsFormDetailsItemsList
          items={mockItems}
          titleKey="domains.reports.sections.layers"
        />,
      );

      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Item Alpha');
      expect(rows[2]).toHaveTextContent('Item Beta');
      expect(rows[3]).toHaveTextContent('Item Gamma');
    });

    it('should display ArrowUpwardIcon when sort order is ascending', () => {
      render(
        <ReportsFormDetailsItemsList
          items={mockItems}
          titleKey="domains.reports.sections.layers"
        />,
      );

      const sortButton = screen.getByLabelText('sort');
      const upwardIcon = sortButton.querySelector('[data-testid="ArrowUpwardIcon"]');
      expect(upwardIcon).toBeInTheDocument();
    });

    it('should toggle to descending order when sort button is clicked', () => {
      render(
        <ReportsFormDetailsItemsList
          items={mockItems}
          titleKey="domains.reports.sections.layers"
        />,
      );

      const sortButton = screen.getByLabelText('sort');
      fireEvent.click(sortButton);

      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Item Gamma');
      expect(rows[2]).toHaveTextContent('Item Beta');
      expect(rows[3]).toHaveTextContent('Item Alpha');
    });

    it('should display ArrowDownwardIcon when sort order is descending', () => {
      render(
        <ReportsFormDetailsItemsList
          items={mockItems}
          titleKey="domains.reports.sections.layers"
        />,
      );

      const sortButton = screen.getByLabelText('sort');
      fireEvent.click(sortButton);

      const downwardIcon = sortButton.querySelector('[data-testid="ArrowDownwardIcon"]');
      expect(downwardIcon).toBeInTheDocument();
    });

    it('should toggle back to ascending order on second click', () => {
      render(
        <ReportsFormDetailsItemsList
          items={mockItems}
          titleKey="domains.reports.sections.layers"
        />,
      );

      const sortButton = screen.getByLabelText('sort');
      fireEvent.click(sortButton);
      fireEvent.click(sortButton);

      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Item Alpha');
      expect(rows[2]).toHaveTextContent('Item Beta');
      expect(rows[3]).toHaveTextContent('Item Gamma');
    });

    it('should maintain sort state across multiple toggles', () => {
      render(
        <ReportsFormDetailsItemsList
          items={mockItems}
          titleKey="domains.reports.sections.layers"
        />,
      );

      const sortButton = screen.getByLabelText('sort');

      fireEvent.click(sortButton);
      fireEvent.click(sortButton);
      fireEvent.click(sortButton);

      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Item Gamma');
      expect(rows[2]).toHaveTextContent('Item Beta');
      expect(rows[3]).toHaveTextContent('Item Alpha');
    });
  });

  describe('Edge cases', () => {
    it('should handle single item correctly', () => {
      const singleItem: LayerItem[] = [{ id: 'item-1', name: 'Single Item' }];
      render(
        <ReportsFormDetailsItemsList
          items={singleItem}
          titleKey="domains.reports.sections.layers"
        />,
      );

      expect(screen.getByText('Single Item')).toBeInTheDocument();
      const rows = screen.getAllByRole('row');
      expect(rows).toHaveLength(2);
    });

    it('should sort items with special characters correctly', () => {
      const specialItems: LayerItem[] = [
        { id: '1', name: 'Ñandu' },
        { id: '2', name: 'Apple' },
        { id: '3', name: 'Zebra' },
      ];
      render(
        <ReportsFormDetailsItemsList
          items={specialItems}
          titleKey="domains.reports.sections.layers"
        />,
      );

      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Apple');
      expect(rows[2]).toHaveTextContent('Ñandu');
      expect(rows[3]).toHaveTextContent('Zebra');
    });

    it('should handle items with identical names', () => {
      const duplicateItems: LayerItem[] = [
        { id: '1', name: 'Duplicate' },
        { id: '2', name: 'Duplicate' },
        { id: '3', name: 'Duplicate' },
      ];
      render(
        <ReportsFormDetailsItemsList
          items={duplicateItems}
          titleKey="domains.reports.sections.layers"
        />,
      );

      const duplicateElements = screen.getAllByText('Duplicate');
      expect(duplicateElements).toHaveLength(3);
    });

    it('should render different titles based on titleKey prop', () => {
      const { rerender } = render(
        <ReportsFormDetailsItemsList
          items={mockItems}
          titleKey="domains.reports.sections.layers"
        />,
      );

      expect(screen.getByText('Layers')).toBeInTheDocument();

      rerender(
        <ReportsFormDetailsItemsList items={mockItems} titleKey="domains.reports.sections.plots" />,
      );

      expect(screen.getByText('Plots')).toBeInTheDocument();
    });
  });
});

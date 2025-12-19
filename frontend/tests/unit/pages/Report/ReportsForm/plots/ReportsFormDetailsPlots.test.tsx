// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render, screen, fireEvent } from '@testing-library/react';
import ReportsFormDetailsPlots from '../../../../../../src/pages/Report/ReportsForm/plots/ReportsFormDetailsPlots';
import { LayerItem } from '../../../../../../src/models/reports.model';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        'domains.reports.sections.plots': 'Plots',
        'domains.reports.fields.name': 'Name',
      };
      return translations[key] || key;
    },
  }),
}));

describe('ReportsFormDetailsPlots', () => {
  const mockPlotItems: LayerItem[] = [
    { id: 'plot-1', name: 'Plot Alpha' },
    { id: 'plot-2', name: 'Plot Beta' },
    { id: 'plot-3', name: 'Plot Gamma' },
  ];

  describe('Rendering', () => {
    it('should render the component with title', () => {
      render(<ReportsFormDetailsPlots selectedPlotItems={mockPlotItems} />);

      expect(screen.getByText('Plots')).toBeInTheDocument();
      expect(screen.getByText('Name')).toBeInTheDocument();
    });

    it('should render all plot items', () => {
      render(<ReportsFormDetailsPlots selectedPlotItems={mockPlotItems} />);

      expect(screen.getByText('Plot Alpha')).toBeInTheDocument();
      expect(screen.getByText('Plot Beta')).toBeInTheDocument();
      expect(screen.getByText('Plot Gamma')).toBeInTheDocument();
    });

    it('should render empty state when no items provided', () => {
      render(<ReportsFormDetailsPlots selectedPlotItems={[]} />);

      expect(screen.getByText('Plots')).toBeInTheDocument();
      expect(screen.getByText('-')).toBeInTheDocument();
    });

    it('should render sort button', () => {
      render(<ReportsFormDetailsPlots selectedPlotItems={mockPlotItems} />);

      const sortButton = screen.getByLabelText('sort');
      expect(sortButton).toBeInTheDocument();
    });
  });

  describe('Sorting functionality', () => {
    it('should display items in ascending order by default', () => {
      render(<ReportsFormDetailsPlots selectedPlotItems={mockPlotItems} />);

      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Plot Alpha');
      expect(rows[2]).toHaveTextContent('Plot Beta');
      expect(rows[3]).toHaveTextContent('Plot Gamma');
    });

    it('should display ArrowUpwardIcon when sort order is ascending', () => {
      render(<ReportsFormDetailsPlots selectedPlotItems={mockPlotItems} />);

      const sortButton = screen.getByLabelText('sort');
      const upwardIcon = sortButton.querySelector('[data-testid="ArrowUpwardIcon"]');
      expect(upwardIcon).toBeInTheDocument();
    });

    it('should toggle to descending order when sort button is clicked', () => {
      render(<ReportsFormDetailsPlots selectedPlotItems={mockPlotItems} />);

      const sortButton = screen.getByLabelText('sort');
      fireEvent.click(sortButton);

      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Plot Gamma');
      expect(rows[2]).toHaveTextContent('Plot Beta');
      expect(rows[3]).toHaveTextContent('Plot Alpha');
    });

    it('should display ArrowDownwardIcon when sort order is descending', () => {
      render(<ReportsFormDetailsPlots selectedPlotItems={mockPlotItems} />);

      const sortButton = screen.getByLabelText('sort');
      fireEvent.click(sortButton);

      const downwardIcon = sortButton.querySelector('[data-testid="ArrowDownwardIcon"]');
      expect(downwardIcon).toBeInTheDocument();
    });

    it('should toggle back to ascending order when clicked twice', () => {
      render(<ReportsFormDetailsPlots selectedPlotItems={mockPlotItems} />);

      const sortButton = screen.getByLabelText('sort');
      fireEvent.click(sortButton);
      fireEvent.click(sortButton);

      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Plot Alpha');
      expect(rows[2]).toHaveTextContent('Plot Beta');
      expect(rows[3]).toHaveTextContent('Plot Gamma');
    });

    it('should sort items case-insensitively', () => {
      const mixedCasePlots: LayerItem[] = [
        { id: 'plot-1', name: 'zebra Plot' },
        { id: 'plot-2', name: 'Alpha Plot' },
        { id: 'plot-3', name: 'beta Plot' },
      ];

      render(<ReportsFormDetailsPlots selectedPlotItems={mixedCasePlots} />);

      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Alpha Plot');
      expect(rows[2]).toHaveTextContent('beta Plot');
      expect(rows[3]).toHaveTextContent('zebra Plot');
    });
  });

  describe('Edge cases', () => {
    it('should handle single item', () => {
      const singleItem: LayerItem[] = [{ id: 'plot-1', name: 'Single Plot' }];

      render(<ReportsFormDetailsPlots selectedPlotItems={singleItem} />);

      expect(screen.getByText('Single Plot')).toBeInTheDocument();
    });

    it('should handle items with identical names', () => {
      const duplicateNames: LayerItem[] = [
        { id: 'plot-1', name: 'Same Name' },
        { id: 'plot-2', name: 'Same Name' },
      ];

      render(<ReportsFormDetailsPlots selectedPlotItems={duplicateNames} />);

      const sameNameElements = screen.getAllByText('Same Name');
      expect(sameNameElements).toHaveLength(2);
    });

    it('should handle items with special characters in name', () => {
      const specialCharPlots: LayerItem[] = [
        { id: 'plot-1', name: 'Plot-123 (Special)' },
        { id: 'plot-2', name: 'Plot@#$%' },
      ];

      render(<ReportsFormDetailsPlots selectedPlotItems={specialCharPlots} />);

      expect(screen.getByText('Plot-123 (Special)')).toBeInTheDocument();
      expect(screen.getByText('Plot@#$%')).toBeInTheDocument();
    });

    it('should handle items with very long names', () => {
      const longNamePlots: LayerItem[] = [
        {
          id: 'plot-1',
          name: 'This is a very long plot name that should be handled correctly by the component',
        },
      ];

      render(<ReportsFormDetailsPlots selectedPlotItems={longNamePlots} />);

      expect(
        screen.getByText(
          'This is a very long plot name that should be handled correctly by the component',
        ),
      ).toBeInTheDocument();
    });

    it('should handle empty string names', () => {
      const emptyNamePlots: LayerItem[] = [
        { id: 'plot-1', name: '' },
        { id: 'plot-2', name: 'Valid Name' },
      ];

      render(<ReportsFormDetailsPlots selectedPlotItems={emptyNamePlots} />);

      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('');
      expect(rows[2]).toHaveTextContent('Valid Name');
    });
  });

  describe('Styling', () => {
    it('should apply container styles', () => {
      const { container } = render(<ReportsFormDetailsPlots selectedPlotItems={mockPlotItems} />);

      const boxElement = container.querySelector('[class*="MuiBox-root"]');
      expect(boxElement).toBeInTheDocument();
    });

    it('should render table with proper structure', () => {
      render(<ReportsFormDetailsPlots selectedPlotItems={mockPlotItems} />);

      expect(screen.getByRole('table')).toBeInTheDocument();
    });

    it('should not render bottom border on last row', () => {
      render(<ReportsFormDetailsPlots selectedPlotItems={mockPlotItems} />);

      const rows = screen.getAllByRole('row');
      const lastDataRow = rows.at(-1);
      const lastCell = lastDataRow?.querySelector('td');

      expect(lastCell).toHaveStyle({ borderBottom: 'none' });
    });

    it('should render bottom border on non-last rows when multiple items exist', () => {
      render(<ReportsFormDetailsPlots selectedPlotItems={mockPlotItems} />);

      const rows = screen.getAllByRole('row');
      const firstDataRow = rows[1];
      const firstCell = firstDataRow.querySelector('td');

      expect(firstCell).toHaveStyle({ borderBottom: '1px solid #D2D7DB' });
    });
  });

  describe('Accessibility', () => {
    it('should have accessible sort button with aria-label', () => {
      render(<ReportsFormDetailsPlots selectedPlotItems={mockPlotItems} />);

      const sortButton = screen.getByLabelText('sort');
      expect(sortButton).toHaveAttribute('aria-label', 'sort');
    });

    it('should have proper table structure for screen readers', () => {
      render(<ReportsFormDetailsPlots selectedPlotItems={mockPlotItems} />);

      expect(screen.getByRole('table')).toBeInTheDocument();
      const rows = screen.getAllByRole('row');
      expect(rows.length).toBeGreaterThan(0);
    });
  });
});

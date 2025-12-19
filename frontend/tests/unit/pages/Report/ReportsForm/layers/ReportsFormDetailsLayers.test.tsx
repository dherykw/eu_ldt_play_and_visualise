// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render, screen, fireEvent } from '@testing-library/react';
import ReportsFormDetailsLayers from '../../../../../../src/pages/Report/ReportsForm/layers/ReportsFormDetailsLayers';
import { LayerItem } from '../../../../../../src/models/reports.model';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        'domains.reports.sections.layers': 'Layers',
        'domains.reports.fields.name': 'Name',
      };
      return translations[key] || key;
    },
  }),
}));

describe('ReportsFormDetailsLayers', () => {
  const mockLayerItems: LayerItem[] = [
    { id: 'layer-1', name: 'Layer Alpha' },
    { id: 'layer-2', name: 'Layer Beta' },
    { id: 'layer-3', name: 'Layer Gamma' },
  ];

  describe('Rendering', () => {
    it('should render the component with title', () => {
      render(<ReportsFormDetailsLayers selectedLayerItems={mockLayerItems} />);

      expect(screen.getByText('Layers')).toBeInTheDocument();
      expect(screen.getByText('Name')).toBeInTheDocument();
    });

    it('should render all layer items', () => {
      render(<ReportsFormDetailsLayers selectedLayerItems={mockLayerItems} />);

      expect(screen.getByText('Layer Alpha')).toBeInTheDocument();
      expect(screen.getByText('Layer Beta')).toBeInTheDocument();
      expect(screen.getByText('Layer Gamma')).toBeInTheDocument();
    });

    it('should render empty state when no items provided', () => {
      render(<ReportsFormDetailsLayers selectedLayerItems={[]} />);

      expect(screen.getByText('Layers')).toBeInTheDocument();
      expect(screen.getByText('-')).toBeInTheDocument();
    });

    it('should render sort button', () => {
      render(<ReportsFormDetailsLayers selectedLayerItems={mockLayerItems} />);

      const sortButton = screen.getByLabelText('sort');
      expect(sortButton).toBeInTheDocument();
    });
  });

  describe('Sorting functionality', () => {
    it('should display items in ascending order by default', () => {
      render(<ReportsFormDetailsLayers selectedLayerItems={mockLayerItems} />);

      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Layer Alpha');
      expect(rows[2]).toHaveTextContent('Layer Beta');
      expect(rows[3]).toHaveTextContent('Layer Gamma');
    });

    it('should display ArrowUpwardIcon when sort order is ascending', () => {
      render(<ReportsFormDetailsLayers selectedLayerItems={mockLayerItems} />);

      const sortButton = screen.getByLabelText('sort');
      const upwardIcon = sortButton.querySelector('[data-testid="ArrowUpwardIcon"]');
      expect(upwardIcon).toBeInTheDocument();
    });

    it('should toggle to descending order when sort button is clicked', () => {
      render(<ReportsFormDetailsLayers selectedLayerItems={mockLayerItems} />);

      const sortButton = screen.getByLabelText('sort');
      fireEvent.click(sortButton);

      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Layer Gamma');
      expect(rows[2]).toHaveTextContent('Layer Beta');
      expect(rows[3]).toHaveTextContent('Layer Alpha');
    });

    it('should display ArrowDownwardIcon when sort order is descending', () => {
      render(<ReportsFormDetailsLayers selectedLayerItems={mockLayerItems} />);

      const sortButton = screen.getByLabelText('sort');
      fireEvent.click(sortButton);

      const downwardIcon = sortButton.querySelector('[data-testid="ArrowDownwardIcon"]');
      expect(downwardIcon).toBeInTheDocument();
    });

    it('should toggle back to ascending order when clicked twice', () => {
      render(<ReportsFormDetailsLayers selectedLayerItems={mockLayerItems} />);

      const sortButton = screen.getByLabelText('sort');
      fireEvent.click(sortButton);
      fireEvent.click(sortButton);

      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Layer Alpha');
      expect(rows[2]).toHaveTextContent('Layer Beta');
      expect(rows[3]).toHaveTextContent('Layer Gamma');
    });

    it('should sort items case-insensitively', () => {
      const mixedCaseLayers: LayerItem[] = [
        { id: 'layer-1', name: 'zebra Layer' },
        { id: 'layer-2', name: 'Alpha Layer' },
        { id: 'layer-3', name: 'beta Layer' },
      ];

      render(<ReportsFormDetailsLayers selectedLayerItems={mixedCaseLayers} />);

      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Alpha Layer');
      expect(rows[2]).toHaveTextContent('beta Layer');
      expect(rows[3]).toHaveTextContent('zebra Layer');
    });
  });

  describe('Edge cases', () => {
    it('should handle single item', () => {
      const singleItem: LayerItem[] = [{ id: 'layer-1', name: 'Single Layer' }];

      render(<ReportsFormDetailsLayers selectedLayerItems={singleItem} />);

      expect(screen.getByText('Single Layer')).toBeInTheDocument();
    });

    it('should handle items with identical names', () => {
      const duplicateNames: LayerItem[] = [
        { id: 'layer-1', name: 'Same Name' },
        { id: 'layer-2', name: 'Same Name' },
      ];

      render(<ReportsFormDetailsLayers selectedLayerItems={duplicateNames} />);

      const sameNameElements = screen.getAllByText('Same Name');
      expect(sameNameElements).toHaveLength(2);
    });

    it('should handle items with special characters in name', () => {
      const specialCharLayers: LayerItem[] = [
        { id: 'layer-1', name: 'Layer-123 (Special)' },
        { id: 'layer-2', name: 'Layer@#$%' },
      ];

      render(<ReportsFormDetailsLayers selectedLayerItems={specialCharLayers} />);

      expect(screen.getByText('Layer-123 (Special)')).toBeInTheDocument();
      expect(screen.getByText('Layer@#$%')).toBeInTheDocument();
    });

    it('should handle items with very long names', () => {
      const longNameLayers: LayerItem[] = [
        {
          id: 'layer-1',
          name: 'This is a very long layer name that should be handled correctly by the component',
        },
      ];

      render(<ReportsFormDetailsLayers selectedLayerItems={longNameLayers} />);

      expect(
        screen.getByText(
          'This is a very long layer name that should be handled correctly by the component',
        ),
      ).toBeInTheDocument();
    });

    it('should handle empty string names', () => {
      const emptyNameLayers: LayerItem[] = [
        { id: 'layer-1', name: '' },
        { id: 'layer-2', name: 'Valid Name' },
      ];

      render(<ReportsFormDetailsLayers selectedLayerItems={emptyNameLayers} />);

      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('');
      expect(rows[2]).toHaveTextContent('Valid Name');
    });
  });

  describe('Styling', () => {
    it('should apply container styles', () => {
      const { container } = render(
        <ReportsFormDetailsLayers selectedLayerItems={mockLayerItems} />,
      );

      const boxElement = container.querySelector('[class*="MuiBox-root"]');
      expect(boxElement).toBeInTheDocument();
    });

    it('should render table with proper structure', () => {
      render(<ReportsFormDetailsLayers selectedLayerItems={mockLayerItems} />);

      expect(screen.getByRole('table')).toBeInTheDocument();
    });

    it('should not render bottom border on last row', () => {
      render(<ReportsFormDetailsLayers selectedLayerItems={mockLayerItems} />);

      const rows = screen.getAllByRole('row');
      const lastDataRow = rows.at(-1);
      const lastCell = lastDataRow?.querySelector('td');

      expect(lastCell).toHaveStyle({ borderBottom: 'none' });
    });

    it('should render bottom border on non-last rows when multiple items exist', () => {
      render(<ReportsFormDetailsLayers selectedLayerItems={mockLayerItems} />);

      const rows = screen.getAllByRole('row');
      const firstDataRow = rows[1];
      const firstCell = firstDataRow.querySelector('td');

      expect(firstCell).toHaveStyle({ borderBottom: '1px solid #D2D7DB' });
    });
  });

  describe('Accessibility', () => {
    it('should have accessible sort button with aria-label', () => {
      render(<ReportsFormDetailsLayers selectedLayerItems={mockLayerItems} />);

      const sortButton = screen.getByLabelText('sort');
      expect(sortButton).toHaveAttribute('aria-label', 'sort');
    });

    it('should have proper table structure for screen readers', () => {
      render(<ReportsFormDetailsLayers selectedLayerItems={mockLayerItems} />);

      expect(screen.getByRole('table')).toBeInTheDocument();
      const rows = screen.getAllByRole('row');
      expect(rows.length).toBeGreaterThan(0);
    });
  });
});

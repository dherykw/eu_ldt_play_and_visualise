// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { GridColDef } from '@mui/x-data-grid';
import { render, screen } from '@testing-library/react';
import ViewProperties from '../../../src/components/ViewProperties/ViewProperties';

interface PropertyRow {
  id: number;
  property: string;
  value: string | number | null | undefined;
}

describe('ViewProperties Component', () => {
  const mockRows: PropertyRow[] = [
    { id: 1, property: 'Name', value: 'Test Property' },
    { id: 2, property: 'Type', value: 'String' },
    { id: 3, property: 'Length', value: 255 },
    { id: 4, property: 'Required', value: 'true' },
    { id: 5, property: 'Default', value: null },
  ];

  const mockColumns: GridColDef[] = [
    { field: 'property', headerName: 'Property', width: 200 },
    { field: 'value', headerName: 'Value', width: 300 },
  ];

  describe('Component Structure', () => {
    it('should render within a div container', () => {
      const { container } = render(<ViewProperties rows={mockRows} columns={mockColumns} />);

      expect(container.firstChild).toBeInstanceOf(HTMLDivElement);
    });

    it('should never render title since it is not implemented', () => {
      render(<ViewProperties rows={mockRows} columns={mockColumns} />);

      expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    });

    it('should always render PVDataGrid component', () => {
      render(<ViewProperties rows={mockRows} columns={mockColumns} />);

      expect(screen.getByRole('grid')).toBeInTheDocument();
    });
  });

  describe('Data Handling', () => {
    it('should handle empty rows array', () => {
      render(<ViewProperties rows={[]} columns={mockColumns} />);

      expect(screen.getByRole('grid')).toBeInTheDocument();
    });

    it('should handle empty columns array', () => {
      render(<ViewProperties rows={mockRows} columns={[]} />);

      expect(screen.getByRole('grid')).toBeInTheDocument();
    });

    it('should handle rows with null values', () => {
      const rowsWithNulls: PropertyRow[] = [
        { id: 1, property: 'Test1', value: null },
        { id: 2, property: 'Test2', value: undefined },
        { id: 3, property: 'Test3', value: '' },
        { id: 4, property: 'Test4', value: 0 },
      ];

      render(<ViewProperties rows={rowsWithNulls} columns={mockColumns} />);

      expect(screen.getByRole('grid')).toBeInTheDocument();
    });

    it('should handle different value types', () => {
      const mixedValueRows: PropertyRow[] = [
        { id: 1, property: 'StringValue', value: 'text' },
        { id: 2, property: 'NumberValue', value: 42 },
        { id: 3, property: 'NegativeNumber', value: -10 },
        { id: 4, property: 'DecimalNumber', value: 3.14 },
      ];

      render(<ViewProperties rows={mixedValueRows} columns={mockColumns} />);

      expect(screen.getByRole('grid')).toBeInTheDocument();
    });
  });

  describe('Column Configuration', () => {
    it('should render with provided columns', () => {
      const customColumns: GridColDef[] = [
        { field: 'property', headerName: 'Custom Property', width: 250 },
        { field: 'value', headerName: 'Custom Value', width: 350 },
        { field: 'description', headerName: 'Description', width: 400 },
      ];

      render(<ViewProperties rows={mockRows} columns={customColumns} />);

      expect(screen.getByRole('grid')).toBeInTheDocument();
      expect(screen.getByText('Custom Property')).toBeInTheDocument();
      expect(screen.getByText('Custom Value')).toBeInTheDocument();
      expect(screen.getByText('Description')).toBeInTheDocument();
    });

    it('should handle columns with different field types', () => {
      const diverseColumns: GridColDef[] = [
        { field: 'name', headerName: 'Name', width: 200 },
        { field: 'type', headerName: 'Type', width: 150 },
        { field: 'property', headerName: 'Property', width: 200 },
        { field: 'value', headerName: 'Value', width: 300 },
      ];

      render(<ViewProperties rows={mockRows} columns={diverseColumns} />);

      expect(screen.getByRole('grid')).toBeInTheDocument();
    });
  });

  describe('Integration', () => {
    it('should render complete component with all required props', () => {
      render(<ViewProperties rows={mockRows} columns={mockColumns} />);

      expect(screen.getByRole('grid')).toBeInTheDocument();

      expect(screen.getByText('Property')).toBeInTheDocument();
      expect(screen.getByText('Value')).toBeInTheDocument();
    });

    it('should render minimal component with only required props', () => {
      render(<ViewProperties rows={mockRows} columns={mockColumns} />);

      expect(screen.queryByRole('heading')).not.toBeInTheDocument();

      expect(screen.getByRole('grid')).toBeInTheDocument();
    });
  });
});

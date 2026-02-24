// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { GridColDef, GridValidRowModel } from '@mui/x-data-grid';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PVDataGrid from '../../../../src/components/PVDataGrid/PVDataGrid';

interface MockRow extends GridValidRowModel {
  id: string;
  col1: string;
  col2: string;
}

interface MockRowWithCustomId extends GridValidRowModel {
  customIdField: string;
  col1: string;
  col2: string;
}

const mockColumns: GridColDef<MockRow>[] = [
  { field: 'col1', headerName: 'Column 1', width: 150 },
  { field: 'col2', headerName: 'Column 2', width: 150 },
];

const generateMockRows = (count: number): MockRow[] => {
  const rows = Array.from({ length: count }, (_, i) => ({
    id: `${i + 1}`,
    col1: `Column 1 Row ${i + 1}`,
    col2: `Column 2 Row ${i + 1}`,
  }));
  return rows;
};

describe('PVDataGrid', () => {
  it('renders with default props and covers default branches', async () => {
    const rowsWithMoreThanDefaultPageSize = generateMockRows(6);
    render(
      <PVDataGrid
        rows={rowsWithMoreThanDefaultPageSize}
        columns={mockColumns}
        pageSize={5}
        variants={{}}
      />,
    );

    // Check that only 5 rows are visible (excluding the header row)
    const dataRows = screen.getAllByRole('row').filter((row) => {
      const isColumnHeader = row.querySelector('[role="columnheader"]');
      return !isColumnHeader;
    });
    expect(dataRows).toHaveLength(5);

    // Check for default checkboxSelection (false) - no checkboxes should be present
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();

    // Check for default disableRowSelectionOnClick (true) - rows should not be selectable by click
    const user = userEvent.setup();
    const firstRow = screen.getByText('Column 1 Row 1').closest('.MuiDataGrid-row');
    expect(firstRow).toBeInTheDocument();
    if (firstRow) {
      await user.click(firstRow);
      // Expect the row NOT to have the 'Mui-selected' class
      expect(firstRow).not.toHaveClass('Mui-selected');
    }
    expect(screen.getByText('common.rowsPerPage')).toBeInTheDocument();
  });

  it('renders with checkboxSelection set to true', () => {
    const twoRows = generateMockRows(2);
    render(<PVDataGrid rows={twoRows} columns={mockColumns} checkboxSelection variants={{}} />);

    // Check that checkboxes are present (header checkbox + one for each row)
    expect(screen.getAllByRole('checkbox')).toHaveLength(twoRows.length + 1);
  });

  it('renders with disableRowSelectionOnClick set to false', async () => {
    const user = userEvent.setup();
    const twoRows = generateMockRows(2);
    render(
      <PVDataGrid
        rows={twoRows}
        columns={mockColumns}
        disableRowSelectionOnClick={false}
        variants={{}}
      />,
    );

    // Simulate a click on a row to ensure it's selectable (proxy for prop being active)
    const firstRow = screen.getByText('Column 1 Row 1').closest('.MuiDataGrid-row');
    expect(firstRow).toBeInTheDocument();
    if (firstRow) {
      await user.click(firstRow);
      // Check if the row has the 'Mui-selected' class, indicating it's selectable
      expect(firstRow).toHaveClass('Mui-selected');
    }
  });

  it('renders with a custom pageSize', () => {
    const rowsWithMoreThanCustomPageSize = generateMockRows(11);
    render(
      <PVDataGrid
        rows={rowsWithMoreThanCustomPageSize}
        columns={mockColumns}
        pageSize={10}
        variants={{}}
      />,
    );

    // Check that only 10 rows are visible (excluding the header row)
    const dataRows = screen.getAllByRole('row').filter((row) => {
      const isColumnHeader = row.querySelector('[role="columnheader"]');
      return !isColumnHeader;
    });
    expect(dataRows).toHaveLength(10);
    expect(screen.getByText('common.rowsPerPage')).toBeInTheDocument();
  });

  it('renders "No rows" when no data is provided', () => {
    render(<PVDataGrid rows={[]} columns={mockColumns} variants={{}} />);
    expect(screen.getByText('common.noRows')).toBeInTheDocument();
    expect(screen.getByText('common.rowsPerPage')).toBeInTheDocument();
  });

  it('hides pagination when hidePagination is true', () => {
    const rowsWithMoreThanDefaultPageSize = generateMockRows(15);
    render(
      <PVDataGrid
        rows={rowsWithMoreThanDefaultPageSize}
        columns={mockColumns}
        hidePagination={true}
        variants={{}}
      />,
    );

    expect(screen.queryByText('common.rowsPerPage')).not.toBeInTheDocument();

    const gridElement = screen.getByRole('grid');
    expect(gridElement).toHaveAttribute('aria-rowcount', '16');
    expect(screen.getByText('Column 1 Row 1')).toBeInTheDocument();
  });

  it('shows pagination by default when hidePagination is not set', () => {
    const rowsWithMoreThanDefaultPageSize = generateMockRows(15);
    render(
      <PVDataGrid rows={rowsWithMoreThanDefaultPageSize} columns={mockColumns} variants={{}} />,
    );

    expect(screen.getByText('common.rowsPerPage')).toBeInTheDocument();

    expect(screen.getByText('Column 1 Row 1')).toBeInTheDocument();
    expect(screen.getByText('Column 1 Row 10')).toBeInTheDocument();
    expect(screen.queryByText('Column 1 Row 11')).not.toBeInTheDocument();
  });

  it('displays all rows when hidePagination is true even with pageSize set', () => {
    const rowsWithMoreThanPageSize = generateMockRows(20);
    render(
      <PVDataGrid
        rows={rowsWithMoreThanPageSize}
        columns={mockColumns}
        pageSize={5}
        hidePagination={true}
        variants={{}}
      />,
    );

    expect(screen.queryByText('common.rowsPerPage')).not.toBeInTheDocument();
    const gridElement = screen.getByRole('grid');
    expect(gridElement).toHaveAttribute('aria-rowcount', '21');
    expect(screen.getByText('Column 1 Row 1')).toBeInTheDocument();
  });

  it('uses custom getRowId function to extract row ids', () => {
    const customRows: MockRowWithCustomId[] = [
      { id: 'duplicate-id', customIdField: 'custom-1', col1: 'Row 1', col2: 'Data 1' },
      { id: 'duplicate-id', customIdField: 'custom-2', col1: 'Row 2', col2: 'Data 2' },
    ];

    const customColumns: GridColDef<MockRowWithCustomId>[] = [
      { field: 'col1', headerName: 'Column 1', width: 150 },
      { field: 'col2', headerName: 'Column 2', width: 150 },
    ];

    render(
      <PVDataGrid
        rows={customRows}
        columns={customColumns}
        getRowId={(row) => row.customIdField}
        variants={{}}
      />,
    );

    expect(screen.getByText('Row 1')).toBeInTheDocument();
    expect(screen.getByText('Row 2')).toBeInTheDocument();

    // Verify that the rows are rendered with the correct custom ids
    const gridElement = screen.getByRole('grid');
    expect(gridElement).toHaveAttribute('aria-rowcount', '3'); // 2 rows + 1 header
  });

  describe('Server-side pagination', () => {
    it('displays all provided rows without client-side slicing', () => {
      const pageRows = generateMockRows(10);
      render(
        <PVDataGrid
          rows={pageRows}
          columns={mockColumns}
          serverPagination={true}
          totalRows={45}
          currentPage={0}
          currentPageSize={10}
          variants={{}}
        />,
      );

      const dataRows = screen.getAllByRole('row').filter((row) => {
        const isColumnHeader = row.querySelector('[role="columnheader"]');
        return !isColumnHeader;
      });
      expect(dataRows).toHaveLength(10);
      expect(screen.getByText('Column 1 Row 1')).toBeInTheDocument();
      expect(screen.getByText('Column 1 Row 10')).toBeInTheDocument();
    });

    it('uses totalRows for pagination count instead of rows.length', () => {
      const pageRows = generateMockRows(10);
      render(
        <PVDataGrid
          rows={pageRows}
          columns={mockColumns}
          serverPagination={true}
          totalRows={45}
          currentPage={0}
          currentPageSize={10}
          variants={{}}
        />,
      );

      expect(screen.getByText('1–10 common.of 45')).toBeInTheDocument();
      expect(screen.queryByText('1–10 common.of 10')).not.toBeInTheDocument();
    });

    it('respects controlled currentPage and currentPageSize props', () => {
      const pageRows = generateMockRows(20);
      render(
        <PVDataGrid
          rows={pageRows}
          columns={mockColumns}
          serverPagination={true}
          totalRows={100}
          currentPage={2}
          currentPageSize={20}
          variants={{}}
        />,
      );

      expect(screen.getByText('41–60 common.of 100')).toBeInTheDocument();
    });

    it('calls onPageChange callback with new page number', async () => {
      const user = userEvent.setup();
      const onPageChange = jest.fn();
      const pageRows = generateMockRows(10);

      render(
        <PVDataGrid
          rows={pageRows}
          columns={mockColumns}
          serverPagination={true}
          totalRows={45}
          currentPage={0}
          currentPageSize={10}
          onPageChange={onPageChange}
          variants={{}}
        />,
      );

      const nextPageButton = screen.getByLabelText('Go to next page');
      await user.click(nextPageButton);

      expect(onPageChange).toHaveBeenCalledTimes(1);
      expect(onPageChange).toHaveBeenCalledWith(1);
    });

    it('calls onPageSizeChange callback with new page size', async () => {
      const user = userEvent.setup();
      const onPageSizeChange = jest.fn();
      const pageRows = generateMockRows(10);

      render(
        <PVDataGrid
          rows={pageRows}
          columns={mockColumns}
          serverPagination={true}
          totalRows={45}
          currentPage={0}
          currentPageSize={10}
          onPageSizeChange={onPageSizeChange}
          variants={{}}
        />,
      );

      const rowsPerPageSelect = screen.getByRole('combobox');
      await user.click(rowsPerPageSelect);

      const option20 = screen.getByRole('option', { name: '20' });
      await user.click(option20);

      expect(onPageSizeChange).toHaveBeenCalledTimes(1);
      expect(onPageSizeChange).toHaveBeenCalledWith(20);
    });

    it('maintains client-side pagination when serverPagination=false', async () => {
      const user = userEvent.setup();
      const allRows = generateMockRows(25);

      render(
        <PVDataGrid
          rows={allRows}
          columns={mockColumns}
          serverPagination={false}
          pageSize={10}
          variants={{}}
        />,
      );

      expect(screen.getByText('Column 1 Row 1')).toBeInTheDocument();
      expect(screen.getByText('Column 1 Row 10')).toBeInTheDocument();
      expect(screen.queryByText('Column 1 Row 11')).not.toBeInTheDocument();
      expect(screen.getByText('1–10 common.of 25')).toBeInTheDocument();

      const nextPageButton = screen.getByLabelText('Go to next page');
      await user.click(nextPageButton);

      expect(screen.getByText('Column 1 Row 11')).toBeInTheDocument();
      expect(screen.getByText('Column 1 Row 20')).toBeInTheDocument();
      expect(screen.queryByText('Column 1 Row 1')).not.toBeInTheDocument();
      expect(screen.getByText('11–20 common.of 25')).toBeInTheDocument();
    });

    it('defaults to 10 when currentPageSize is not provided', () => {
      const pageRows = generateMockRows(10);
      render(
        <PVDataGrid
          rows={pageRows}
          columns={mockColumns}
          serverPagination={true}
          totalRows={45}
          currentPage={0}
          variants={{}}
        />,
      );

      expect(screen.getByText('1–10 common.of 45')).toBeInTheDocument();
    });

    it('does not call onPageChange in client-side pagination mode', async () => {
      const user = userEvent.setup();
      const onPageChange = jest.fn();
      const allRows = generateMockRows(25);

      render(
        <PVDataGrid
          rows={allRows}
          columns={mockColumns}
          serverPagination={false}
          pageSize={10}
          onPageChange={onPageChange}
          variants={{}}
        />,
      );

      const nextPageButton = screen.getByLabelText('Go to next page');
      await user.click(nextPageButton);

      expect(onPageChange).not.toHaveBeenCalled();
      expect(screen.getByText('Column 1 Row 11')).toBeInTheDocument();
    });

    it('resets to page 0 when page size changes in client-side pagination', async () => {
      const user = userEvent.setup();
      const allRows = generateMockRows(50);

      render(
        <PVDataGrid
          rows={allRows}
          columns={mockColumns}
          serverPagination={false}
          pageSize={10}
          variants={{}}
        />,
      );

      const nextPageButton = screen.getByLabelText('Go to next page');
      await user.click(nextPageButton);
      await user.click(nextPageButton);

      expect(screen.getByText('21–30 common.of 50')).toBeInTheDocument();
      expect(screen.getByText('Column 1 Row 21')).toBeInTheDocument();

      const rowsPerPageSelect = screen.getByRole('combobox');
      await user.click(rowsPerPageSelect);
      const option20 = screen.getByRole('option', { name: '20' });
      await user.click(option20);

      expect(screen.getByText('1–20 common.of 50')).toBeInTheDocument();
      expect(screen.getByText('Column 1 Row 1')).toBeInTheDocument();
      expect(screen.queryByText('Column 1 Row 21')).not.toBeInTheDocument();
    });
  });
});

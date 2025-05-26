// import type { GridColDef } from '@mui/x-data-grid';
// import { render, screen } from '@testing-library/react';
// import GenericDataGrid from '../../../../src/components/PVDataGrid/PVDataGrid';

// interface MockRow {
//   id: number;
//   name: string;
// }

// describe('GenericDataGrid', () => {
//   const mockRows: MockRow[] = [
//     { id: 1, name: 'Jon Snow' },
//     { id: 2, name: 'Arya Stark' },
//   ];

//   const mockColumns: GridColDef<MockRow>[] = [
//     { field: 'id', headerName: 'ID', flex: 1 },
//     { field: 'name', headerName: 'Name', flex: 1 },
//   ];

//   it('renders the data grid with given rows and columns', () => {
//     render(
//       <GenericDataGrid
//         rows={mockRows}
//         columns={mockColumns}
//         pageSize={5}
//         checkboxSelection={false}
//       />
//     );

//     // Verifica que el encabezado y una celda estén presentes
//     expect(screen.getByText('ID')).toBeInTheDocument();
//     expect(screen.getByText('Name')).toBeInTheDocument();
//     expect(screen.getByText('Jon Snow')).toBeInTheDocument();
//     expect(screen.getByText('Arya Stark')).toBeInTheDocument();
//   });
// });


// import type { GridColDef } from '@mui/x-data-grid';
// import { render, screen } from '@testing-library/react';
// import GenericDataGrid from '../../../../src/components/PVDataGrid/PVDataGrid';

// interface MockRow {
//   id: number;
//   name: string;
// }

// describe('GenericDataGrid', () => {
//   const mockRows: MockRow[] = [
//     { id: 1, name: 'Jon Snow' },
//     { id: 2, name: 'Arya Stark' },
//   ];

//   const mockColumns: GridColDef<MockRow>[] = [
//     { field: 'id', headerName: 'ID', flex: 1 },
//     { field: 'name', headerName: 'Name', flex: 1 },
//   ];

//   it('renders the data grid with given rows and columns', () => {
//     render(
//       <GenericDataGrid
//         rows={mockRows}
//         columns={mockColumns}
//         pageSize={5}
//         checkboxSelection={false}
//         disableRowSelectionOnClick={true}
//       />
//     );

//     // Verifica encabezados y celdas
//     expect(screen.getByText('ID')).toBeInTheDocument();
//     expect(screen.getByText('Name')).toBeInTheDocument();
//     expect(screen.getByText('Jon Snow')).toBeInTheDocument();
//     expect(screen.getByText('Arya Stark')).toBeInTheDocument();
//   });

//   it('uses default props when optional props are not provided', () => {
//     render(
//       <GenericDataGrid
//         rows={[{ id: 3, name: 'Sansa Stark' }]}
//         columns={[
//           { field: 'id', headerName: 'ID', flex: 1 },
//           { field: 'name', headerName: 'Name', flex: 1 },
//         ]}
//         // Sin pageSize, checkboxSelection ni disableRowSelectionOnClick
//       />
//     );

//     // Verifica que se renderice correctamente con props por defecto
//     expect(screen.getByText('Sansa Stark')).toBeInTheDocument();
//   });
// });


import type { GridColDef } from '@mui/x-data-grid';
import { render, screen } from '@testing-library/react';
import GenericDataGrid from '../../../../src/components/PVDataGrid/PVDataGrid';

interface MockRow {
  id: number;
  name: string;
}

describe('GenericDataGrid', () => {
  const testRows: MockRow[] = [
    { id: 1, name: 'Test User 1' },
    { id: 2, name: 'Test User 2' },
  ];

  const testColumns: GridColDef<MockRow>[] = [
    { field: 'id', headerName: 'ID', flex: 1 },
    { field: 'name', headerName: 'Name', flex: 1 },
  ];

  it('renders the data grid with provided test rows and columns', () => {
    render(
      <GenericDataGrid
        rows={testRows}
        columns={testColumns}
        pageSize={5}
        checkboxSelection={false}
        disableRowSelectionOnClick={true}
      />
    );

    expect(screen.getByText('ID')).toBeInTheDocument();
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Test User 1')).toBeInTheDocument();
    expect(screen.getByText('Test User 2')).toBeInTheDocument();
  });

  it('uses default props when optional props are not provided', () => {
    render(
      <GenericDataGrid
        rows={[{ id: 3, name: 'Sample Name' }]}
        columns={[
          { field: 'id', headerName: 'ID', flex: 1 },
          { field: 'name', headerName: 'Name', flex: 1 },
        ]}
        // No pageSize, checkboxSelection, or disableRowSelectionOnClick
      />
    );

    expect(screen.getByText('Sample Name')).toBeInTheDocument();
  });
});

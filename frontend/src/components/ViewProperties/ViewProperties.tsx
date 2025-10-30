// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { GridColDef, GridValidRowModel } from '@mui/x-data-grid';
import PVDataGrid from '../PVDataGrid/PVDataGrid';

interface PropertyRow extends GridValidRowModel {
  id: number;
  property: string;
  value: string | number | null | undefined;
}

interface ViewPropertiesProps {
  readonly rows: PropertyRow[];
  readonly columns: GridColDef<PropertyRow>[];
}

function ViewProperties({ rows, columns }: ViewPropertiesProps) {
  const customAlignedColumns = columns.map((column) => ({
    ...column,
    align: column.field === 'property' ? ('left' as const) : ('center' as const),
    headerAlign: 'center' as const,
  }));

  return (
    <PVDataGrid
      variants={{ scope: 'mapDetails' }}
      rows={rows}
      columns={customAlignedColumns}
      pageSize={5}
      checkboxSelection={false}
      disableRowSelectionOnClick
      height={373}
    />
  );
}

export default ViewProperties;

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
  readonly title?: string;
}

function ViewProperties({ rows, columns, title }: ViewPropertiesProps) {
  const customAlignedColumns = columns.map((column) => ({
    ...column,
    align: column.field === 'property' ? ('left' as const) : ('center' as const),
    headerAlign: 'center' as const,
  }));

  return (
    <div>
      {title && <h3>{title}</h3>}
      <PVDataGrid
        rows={rows}
        columns={customAlignedColumns}
        pageSize={8}
        checkboxSelection={false}
        disableRowSelectionOnClick
        height={570}
      />
    </div>
  );
}

ViewProperties.defaultProps = {
  title: undefined,
};

export default ViewProperties;

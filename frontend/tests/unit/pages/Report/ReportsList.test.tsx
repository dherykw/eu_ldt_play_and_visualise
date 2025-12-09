// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { fireEvent, render, screen } from '@testing-library/react';
import { GridColDef, GridRenderCellParams } from '@mui/x-data-grid';
import GenericDataGrid from '../../../../src/components/PVDataGrid/PVDataGrid';
import { PVActionsMenuItem } from '../../../../src/components/PVDataGrid/PVActionsMenu';
import { ReportsModel } from '../../../../src/models/reports.model';
import ReportsList from '../../../../src/pages/Report/ReportsList';
import { ListActions } from '../../../../src/crud/CrudView';

interface MockBaseModel {
  id: string | number;
}

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('../../../../src/components/PVDataGrid/PVActionsMenu', () => ({
  __esModule: true,
  default: jest.fn(
    <T extends MockBaseModel>({
      record,
      actions,
    }: {
      record: T;
      actions: PVActionsMenuItem<T>[];
    }) => (
      <div>
        <button aria-label="More actions" data-testid="more-actions-button" type="button">
          ...
        </button>
        <div data-testid="pv-actions-menu">
          {actions.map((action: PVActionsMenuItem<T>) => (
            <button
              key={action.label}
              type="button"
              onClick={() => action.onClick(record)}
              data-testid={`${action.label.toLowerCase().replace('common.', '')}-button`}
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>
    ),
  ),
  createDefaultPVActions: jest.fn((t, onEdit, onRemove) => {
    const actions: PVActionsMenuItem<ReportsModel>[] = [];
    if (onEdit) {
      actions.push({
        label: t('common.edit'),
        icon: EditOutlinedIcon,
        onClick: onEdit,
      });
    }
    if (onRemove) {
      actions.push({
        label: t('common.remove'),
        icon: DeleteOutlinedIcon,
        onClick: onRemove,
      });
    }
    return actions;
  }),
}));

jest.mock('../../../../src/components/PVDataGrid/PVDataGrid', () => ({
  __esModule: true,
  default: jest.fn(
    ({
      rows,
      columns,
      checkboxSelection,
      testId,
    }: {
      rows: ({ id: string | number } & Record<string, unknown>)[];
      columns: GridColDef[];
      checkboxSelection: boolean;
      testId: string;
    }) => (
      <div data-testid={testId}>
        {checkboxSelection && <span data-testid="checkbox-selection" />}
        {rows.map((row) => (
          <div key={row.id} data-testid={`row-${row.id}`}>
            {columns.map((col) => {
              const val = row[col.field];
              const value = col.valueGetter
                ? (col.valueGetter as (val: unknown, row: unknown) => unknown)(val, row)
                : val;

              if (col.renderCell) {
                const cellParams = {
                  row,
                  value,
                  api: undefined,
                  id: row.id,
                  field: col.field,
                  rowNode: undefined,
                  colDef: col as unknown as GridRenderCellParams['colDef'],
                  cellMode: 'view',
                  hasFocus: false,
                  tabIndex: 0,
                } as unknown as GridRenderCellParams;

                return (
                  <div key={col.field} data-testid={`cell-${row.id}-${col.field}`}>
                    {col.renderCell(cellParams)}
                  </div>
                );
              }
              return (
                <div key={col.field} data-testid={`cell-${row.id}-${col.field}`}>
                  {value as React.ReactNode}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    ),
  ),
}));

const mockReports: ReportsModel[] = [
  {
    id: '1',
    name: 'Report 1',
    description: 'Description 1',
    instances: 5,
    map_id: 'map1',
    owner_id: 'owner1',
    scope: 'PUBLIC',
    layers: [],
    plots: [],
    frecuency: '',
    createdAt: new Date('2025-01-01T00:00:00Z'),
    updatedAt: new Date('2025-01-02T00:00:00Z'),
  },
  {
    id: '2',
    name: 'Report 2',
    description: 'Description 2',
    instances: undefined,
    map_id: 'map2',
    owner_id: 'owner2',
    scope: 'PRIVATE',
    layers: [],
    plots: [],
    frecuency: '',
    createdAt: new Date('2025-01-03T00:00:00Z'),
    updatedAt: new Date('2025-01-04T00:00:00Z'),
  },
];

const mockOnEdit = jest.fn();
const mockOnRemove = jest.fn();

describe('ReportsList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly with provided data', () => {
    render(
      <ReportsList
        data={mockReports}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByTestId('data-list')).toBeInTheDocument();
    expect(screen.getByText('Report 1')).toBeInTheDocument();
    expect(screen.getByText('Report 2')).toBeInTheDocument();
  });

  it('displays the correct report name in the name column', () => {
    render(
      <ReportsList
        data={mockReports}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    expect(screen.queryByText('domains.reports.fields.name')).not.toBeInTheDocument();
    expect(screen.getByText('Report 1')).toBeInTheDocument();
    expect(screen.getByText('Report 2')).toBeInTheDocument();
  });

  it('renders the description correctly with title attribute', () => {
    render(
      <ReportsList
        data={mockReports}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    const desc1 = screen.getByText('Description 1');
    const desc2 = screen.getByText('Description 2');

    expect(desc1).toBeInTheDocument();
    expect(desc1).toHaveAttribute('title', 'Description 1');
    expect(desc2).toBeInTheDocument();
    expect(desc2).toHaveAttribute('title', 'Description 2');
  });

  it('handles instances valueGetter correctly', () => {
    render(
      <ReportsList
        data={mockReports}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('renders the PVActionsMenu for each row', () => {
    render(
      <ReportsList
        data={mockReports}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    expect(actionMenus).toHaveLength(mockReports.length);
  });

  it('calls onEdit when Edit action is clicked', async () => {
    render(
      <ReportsList
        data={mockReports}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    const editButtons = await screen.findAllByTestId('edit-button');
    fireEvent.click(editButtons[0]);

    expect(mockOnEdit).toHaveBeenCalledTimes(1);
    expect(mockOnEdit).toHaveBeenCalledWith(mockReports[0]);
  });

  it('calls onRemove when Remove action is clicked', async () => {
    render(
      <ReportsList
        data={mockReports}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    const removeButtons = await screen.findAllByTestId('remove-button');
    fireEvent.click(removeButtons[0]);

    expect(mockOnRemove).toHaveBeenCalledTimes(1);
    expect(mockOnRemove).toHaveBeenCalledWith(mockReports[0]);
  });

  it('handles missing actions gracefully', async () => {
    render(
      <ReportsList
        data={mockReports}
        actions={{} as ListActions<ReportsModel>}
        checkboxSelection={false}
      />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    const editButtons = screen.queryAllByTestId('edit-button');
    const removeButtons = screen.queryAllByTestId('remove-button');

    if (editButtons.length > 0) {
      fireEvent.click(editButtons[0]);
    }
    if (removeButtons.length > 0) {
      fireEvent.click(removeButtons[0]);
    }

    expect(mockOnEdit).not.toHaveBeenCalled();
    expect(mockOnRemove).not.toHaveBeenCalled();
  });

  it('checkboxSelection prop correctly passes to GenericDataGrid', () => {
    const { rerender } = render(
      <ReportsList
        data={mockReports}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection
      />,
    );

    expect(screen.getByTestId('checkbox-selection')).toBeInTheDocument();

    rerender(
      <ReportsList
        data={mockReports}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    expect(screen.queryByTestId('checkbox-selection')).not.toBeInTheDocument();
  });

  it('defines the actions column configuration correctly', () => {
    render(
      <ReportsList
        data={mockReports}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    const mockGenericDataGrid = GenericDataGrid as unknown as jest.Mock;
    const lastCall = mockGenericDataGrid.mock.calls.at(-1)[0];
    const columns = lastCall.columns as GridColDef[];
    const actionsColumn = columns.find((col) => col.field === 'actions');

    expect(actionsColumn).toBeDefined();
    expect(actionsColumn?.sortable).toBe(false);
    expect(actionsColumn?.filterable).toBe(false);
    expect(actionsColumn?.disableColumnMenu).toBe(true);
  });

  it('handles empty data array gracefully', () => {
    render(
      <ReportsList
        data={[]}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByTestId('data-list')).toBeInTheDocument();
    expect(screen.queryByText('Report 1')).not.toBeInTheDocument();
  });
});

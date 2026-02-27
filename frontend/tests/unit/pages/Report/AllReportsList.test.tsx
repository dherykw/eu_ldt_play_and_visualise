// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Paez
 */
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { fireEvent, render, screen } from '@testing-library/react';
import { GridColDef, GridRenderCellParams } from '@mui/x-data-grid';
import { PVActionsMenuItem } from '../../../../src/components/PVDataGrid/PVActionsMenu';
import { ReportsModel } from '../../../../src/models/reports.model';
import AllReportsList from '../../../../src/pages/Report/AllReportsList';
import { ListActions } from '../../../../src/crud/CrudView';

interface MockBaseModel {
  id: string | number;
}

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
              data-testid={`${action.label.toLowerCase().replaceAll(/\s+/g, '-').replaceAll('common.', '').replaceAll('domains.reports.', '')}-button`}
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
    frecuency: 'DTSTART:20260212T100000Z\nRRULE:FREQ=WEEKLY;WKST=SU;BYDAY=MO',
    createdAt: new Date('2025-01-01T00:00:00Z'),
    updatedAt: new Date('2025-01-02T00:00:00Z'),
    map: {
      name: 'Test Map 1',
      scope: 'PUBLIC',
    },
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
    map: {
      name: 'Test Map 2',
      scope: 'PRIVATE',
    },
  },
];

const mockOnEdit = jest.fn();
const mockOnRemove = jest.fn();
const mockOnDetails = jest.fn();
const mockOnInstanceHistory = jest.fn();

describe('AllReportsList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly with all reports data', () => {
    render(
      <AllReportsList
        data={mockReports}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByTestId('data-list')).toBeInTheDocument();
    expect(screen.getByText('Report 1')).toBeInTheDocument();
    expect(screen.getByText('Report 2')).toBeInTheDocument();
    expect(screen.getByTestId('row-1')).toBeInTheDocument();
    expect(screen.getByTestId('row-2')).toBeInTheDocument();
  });

  it('displays map names correctly', () => {
    render(
      <AllReportsList
        data={mockReports}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByText('Test Map 1')).toBeInTheDocument();
    expect(screen.getByText('Test Map 2')).toBeInTheDocument();
  });

  it('displays "-" when map property is missing', () => {
    const reportsWithoutMap = mockReports.map((report) => ({
      ...report,
      map: undefined,
    }));

    render(
      <AllReportsList
        data={reportsWithoutMap}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={false}
      />,
    );

    const mapCells = screen.getAllByTestId(/cell-\d+-map.name/);
    expect(mapCells[0]).toHaveTextContent('-');
    expect(mapCells[1]).toHaveTextContent('-');
  });

  it('displays scope with translation', () => {
    render(
      <AllReportsList
        data={mockReports}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByText('domains.reports.scope.public')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.scope.private')).toBeInTheDocument();
  });

  it('displays instances count correctly', () => {
    render(
      <AllReportsList
        data={mockReports}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('displays frequency labels correctly', () => {
    render(
      <AllReportsList
        data={mockReports}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByText('domains.reports.frequency.weekly')).toBeInTheDocument();
  });

  it('displays "-" for empty or invalid frequency and handles parseRRULE errors', () => {
    const reportsWithInvalidFrequency: ReportsModel[] = [
      {
        ...mockReports[0],
        frecuency: 'INVALID_RRULE',
      },
      {
        ...mockReports[1],
        frecuency: '',
      },
    ];

    render(
      <AllReportsList
        data={reportsWithInvalidFrequency}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={false}
      />,
    );

    const frequencyCells = screen.getAllByTestId(/cell-\d+-frecuency/);
    frequencyCells.forEach((cell) => {
      expect(cell).toHaveTextContent('-');
    });
  });

  it('displays formatted next_run date', () => {
    const reportsWithNextRun: ReportsModel[] = [
      {
        ...mockReports[0],
        updatedAt: new Date('2025-12-25T10:30:00Z'),
      },
    ];

    render(
      <AllReportsList
        data={reportsWithNextRun}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={false}
      />,
    );

    const nextRunCell = screen.getByTestId('cell-1-next_run');
    expect(nextRunCell).toBeInTheDocument();
  });

  it('calls onDetails when details button is clicked', () => {
    render(
      <AllReportsList
        data={mockReports}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={false}
      />,
    );

    const detailsButtons = screen.getAllByTestId('details-button');
    fireEvent.click(detailsButtons[0]);

    expect(mockOnDetails).toHaveBeenCalledWith(mockReports[0]);
  });

  it('calls onInstanceHistory when instance history button is clicked', () => {
    render(
      <AllReportsList
        data={mockReports}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={false}
      />,
    );

    const historyButtons = screen.getAllByTestId('instance_history-button');
    fireEvent.click(historyButtons[0]);

    expect(mockOnInstanceHistory).toHaveBeenCalledWith(mockReports[0]);
  });

  it('calls onEdit when edit button is clicked (non-user role)', () => {
    render(
      <AllReportsList
        data={mockReports}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={false}
        isUserRole={false}
      />,
    );

    const editButtons = screen.getAllByTestId('edit-button');
    fireEvent.click(editButtons[0]);

    expect(mockOnEdit).toHaveBeenCalledWith(mockReports[0]);
  });

  it('calls onRemove when remove button is clicked (non-user role)', () => {
    render(
      <AllReportsList
        data={mockReports}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={false}
        isUserRole={false}
      />,
    );

    const removeButtons = screen.getAllByTestId('remove-button');
    fireEvent.click(removeButtons[0]);

    expect(mockOnRemove).toHaveBeenCalledWith(mockReports[0]);
  });

  it('shows only details and history buttons for user role (no edit/remove)', () => {
    render(
      <AllReportsList
        data={mockReports}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={false}
        isUserRole={true}
      />,
    );

    expect(screen.queryByTestId('edit-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('remove-button')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('details-button')).toHaveLength(2);
    expect(screen.getAllByTestId('instance_history-button')).toHaveLength(2);
  });

  it('handles checkbox selection based on prop', () => {
    const { rerender } = render(
      <AllReportsList
        data={mockReports}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={true}
      />,
    );

    expect(screen.getByTestId('checkbox-selection')).toBeInTheDocument();

    rerender(
      <AllReportsList
        data={mockReports}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={false}
      />,
    );

    expect(screen.queryByTestId('checkbox-selection')).not.toBeInTheDocument();
  });

  it('renders correctly with empty data array', () => {
    render(
      <AllReportsList
        data={[]}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByTestId('data-list')).toBeInTheDocument();
    expect(screen.queryByTestId(/row-\d+/)).not.toBeInTheDocument();
  });

  it('handles all frequency types correctly', () => {
    const reportsWithDifferentFrequencies: ReportsModel[] = [
      {
        ...mockReports[0],
        id: '1',
        frecuency: 'DTSTART:20260212T100000Z\nRRULE:FREQ=WEEKLY;WKST=SU;BYDAY=MO',
      },
      {
        ...mockReports[0],
        id: '2',
        frecuency: 'DTSTART:20260212T100000Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=1',
      },
      {
        ...mockReports[0],
        id: '3',
        frecuency: 'DTSTART:20260212T100000Z\nRRULE:FREQ=DAILY;COUNT=1',
      },
      {
        ...mockReports[0],
        id: '4',
        frecuency: 'DTSTART:20260212T100000Z\nRRULE:FREQ=WEEKLY;WKST=MO;BYDAY=MO',
      },
    ];

    render(
      <AllReportsList
        data={reportsWithDifferentFrequencies}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onDetails: mockOnDetails,
          onInstanceHistory: mockOnInstanceHistory,
        }}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByText('domains.reports.frequency.weekly')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.frequency.monthly')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.frequency.oneTime')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.frequency.custom')).toBeInTheDocument();
  });

  it('handles partial actions gracefully', () => {
    const partialActions: Partial<ListActions<ReportsModel>> = {
      onDetails: mockOnDetails,
    };

    render(
      <AllReportsList
        data={mockReports}
        actions={partialActions as ListActions<ReportsModel>}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByTestId('data-list')).toBeInTheDocument();
    expect(screen.getAllByTestId('details-button')).toHaveLength(2);
  });
});

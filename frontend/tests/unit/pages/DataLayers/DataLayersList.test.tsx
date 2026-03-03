// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Luis Aviles
 *   Pablo Bruixola
 */
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { fireEvent, render, screen } from '@testing-library/react';
import { PVActionsMenuItem } from '../../../../src/components/PVDataGrid/PVActionsMenu';
import { DataLayerModel } from '../../../../src/models/dataLayers.model';
import DataLayersList from '../../../../src/pages/DataLayers/DataLayersList';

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
    ),
  ),
  createDefaultPVActions: jest.fn((t, onEdit, onRemove) => {
    const actions: PVActionsMenuItem<DataLayerModel>[] = [];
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

describe('DataLayersList', () => {
  const mockDataLayers: DataLayerModel[] = [
    {
      id: '1',
      name: 'DataLayer A',
      owner: 'owner-id-1',
      dataSource: { id: 'datasource-id-1', name: 'Datasource A' },
      type: 'BASE',
      configuration: {},
    },
    {
      id: '2',
      name: 'DataLayer B',
      owner: 'owner-id-2',
      dataSource: { id: 'datasource-id-2', name: 'Datasource B' },
      type: 'STATIC',
      configuration: {},
    },
  ];

  const mockOnEdit = jest.fn();
  const mockOnRemove = jest.fn();
  const mockOnPlots = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders with no data', () => {
    render(
      <DataLayersList
        data={[]}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );
    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
    expect(screen.getByText('common.noRows')).toBeInTheDocument();
    expect(screen.queryByText('DataLayer A')).not.toBeInTheDocument();
  });

  it('renders with provided data and translated headers', () => {
    render(
      <DataLayersList
        data={mockDataLayers}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
    expect(screen.getByText('domains.dataLayers.fields.name')).toBeInTheDocument();
    expect(screen.getByText('domains.dataLayers.fields.type')).toBeInTheDocument();
    expect(screen.getByText('domains.dataLayers.fields.dataSource')).toBeInTheDocument();

    expect(screen.getByText('DataLayer A')).toBeInTheDocument();
    expect(screen.getByText('domains.dataLayers.dataLayerTypes.BASE')).toBeInTheDocument();
    expect(screen.getByText('DataLayer B')).toBeInTheDocument();
    expect(screen.getByText('domains.dataLayers.dataLayerTypes.STATIC')).toBeInTheDocument();

    const pvActionsMenus = screen.getAllByTestId('pv-actions-menu');
    expect(pvActionsMenus).toHaveLength(mockDataLayers.length);
  });

  it('does not render checkboxes when checkboxSelection is false', () => {
    render(
      <DataLayersList
        data={mockDataLayers}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    expect(screen.queryByLabelText('Select all rows')).not.toBeInTheDocument();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('calls onEdit when edit button is clicked', () => {
    render(
      <DataLayersList
        data={mockDataLayers}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    const editButtons = screen.getAllByTestId('edit-button');
    fireEvent.click(editButtons[0]);

    expect(mockOnEdit).toHaveBeenCalledTimes(1);
    expect(mockOnEdit).toHaveBeenCalledWith(mockDataLayers[0]);
  });

  it('calls onRemove when remove button is clicked', () => {
    render(
      <DataLayersList
        data={mockDataLayers}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    const removeButtons = screen.getAllByTestId('remove-button');
    fireEvent.click(removeButtons[1]);

    expect(mockOnRemove).toHaveBeenCalledTimes(1);
    expect(mockOnRemove).toHaveBeenCalledWith(mockDataLayers[1]);
  });

  it('calls onPlots when plots button is clicked', () => {
    render(
      <DataLayersList
        data={mockDataLayers}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onPlots: mockOnPlots }}
        checkboxSelection={false}
      />,
    );

    const plotsButtons = screen.getAllByTestId('maps.plots-button');
    fireEvent.click(plotsButtons[0]);

    expect(mockOnPlots).toHaveBeenCalledTimes(1);
    expect(mockOnPlots).toHaveBeenCalledWith(mockDataLayers[0]);
  });

  it('renders with server-side pagination and calls onPageChange when page changes', () => {
    const mockOnPageChange = jest.fn();
    const mockOnPageSizeChange = jest.fn();

    const paginationProps = {
      total: 100,
      page: 2,
      pageSize: 10,
      totalPages: 10,
    };

    render(
      <DataLayersList
        data={mockDataLayers}
        actions={{ onEdit: mockOnEdit }}
        checkboxSelection={false}
        pagination={paginationProps}
        currentPageSize={10}
        onPageChange={mockOnPageChange}
        onPageSizeChange={mockOnPageSizeChange}
      />,
    );

    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
    expect(screen.getByText('DataLayer A')).toBeInTheDocument();
    expect(screen.getByText('DataLayer B')).toBeInTheDocument();

    const nextPageButton = screen.getByLabelText('Go to next page');
    fireEvent.click(nextPageButton);

    expect(mockOnPageChange).toHaveBeenCalledTimes(1);
    expect(mockOnPageChange).toHaveBeenCalledWith(3);
  });
});

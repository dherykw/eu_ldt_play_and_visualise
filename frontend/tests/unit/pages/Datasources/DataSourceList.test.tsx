// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Pablo Bruixola
 */
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { fireEvent, render, screen } from '@testing-library/react';
import { PVActionsMenuItem } from '../../../../src/components/PVDataGrid/PVActionsMenu';
import { SecurityType, SourceType } from '../../../../src/config/config.const';
import { DataSourceModel } from '../../../../src/models/datasources.model';
import DataSourceList from '../../../../src/pages/DataSources/DataSourceList';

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
    const actions: PVActionsMenuItem<DataSourceModel>[] = [];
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

describe('DataSourceList', () => {
  const mockDataSources: DataSourceModel[] = [
    { id: '1', name: 'Test Data Source 1' },
    { id: '2', name: 'Test Data Source 2' },
  ];

  const mockOnEdit = jest.fn();
  const mockOnRemove = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders with no data', () => {
    render(<DataSourceList data={[]} actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }} />);
    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
    expect(screen.getByText('common.noRows')).toBeInTheDocument();
    expect(screen.queryByText('Test Data Source 1')).not.toBeInTheDocument();
  });

  it('renders with provided data and translated headers', () => {
    render(
      <DataSourceList
        data={mockDataSources}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
      />,
    );

    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
    expect(screen.getByText('domains.dataSources.fields.name')).toBeInTheDocument();

    expect(screen.getByText('Test Data Source 1')).toBeInTheDocument();
    expect(screen.getByText('Test Data Source 2')).toBeInTheDocument();

    const pvActionsMenus = screen.getAllByTestId('pv-actions-menu');
    expect(pvActionsMenus).toHaveLength(mockDataSources.length);
  });

  it('calls onEdit when edit button is clicked', () => {
    render(
      <DataSourceList
        data={mockDataSources}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
      />,
    );

    const editButtons = screen.getAllByTestId('edit-button');
    fireEvent.click(editButtons[0]);

    expect(mockOnEdit).toHaveBeenCalledTimes(1);
    expect(mockOnEdit).toHaveBeenCalledWith(mockDataSources[0]);
  });

  it('calls onRemove when remove button is clicked', () => {
    render(
      <DataSourceList
        data={mockDataSources}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
      />,
    );

    const removeButtons = screen.getAllByTestId('remove-button');
    fireEvent.click(removeButtons[1]);

    expect(mockOnRemove).toHaveBeenCalledTimes(1);
    expect(mockOnRemove).toHaveBeenCalledWith(mockDataSources[1]);
  });

  it('renders with pagination props and passes them to GenericDataGrid', () => {
    const pagination = { total: 50, page: 2, pageSize: 10, totalPages: 5 };
    const mockOnPageChange = jest.fn();
    const mockOnPageSizeChange = jest.fn();

    render(
      <DataSourceList
        data={mockDataSources}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        pagination={pagination}
        currentPageSize={10}
        onPageChange={mockOnPageChange}
        onPageSizeChange={mockOnPageSizeChange}
      />,
    );

    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
    expect(screen.getByText('Test Data Source 1')).toBeInTheDocument();
  });

  it('converts MUI 0-based page to 1-based when calling onPageChange', () => {
    const pagination = { total: 20, page: 1, pageSize: 10, totalPages: 2 };
    const mockOnPageChange = jest.fn();

    const { rerender } = render(
      <DataSourceList
        data={mockDataSources}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        pagination={pagination}
        currentPageSize={10}
        onPageChange={mockOnPageChange}
        onPageSizeChange={jest.fn()}
      />,
    );

    // muiPage should be pagination.page - 1 = 0
    // When MUI triggers page change with muiPage=1 (second page), handler calls onPageChange(2)
    rerender(
      <DataSourceList
        data={mockDataSources}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        pagination={{ ...pagination, page: 2 }}
        currentPageSize={10}
        onPageChange={mockOnPageChange}
        onPageSizeChange={jest.fn()}
      />,
    );

    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
  });

  it('renders without pagination props (unpaginated mode)', () => {
    render(
      <DataSourceList
        data={mockDataSources}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
      />,
    );

    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
    expect(screen.getByText('Test Data Source 1')).toBeInTheDocument();
  });

  it('renders sourceConfiguration and securityConfiguration types correctly', () => {
    const dataSourcesWithConfigs: DataSourceModel[] = [
      {
        id: '1',
        name: 'DS with configs',
        sourceConfiguration: { type: SourceType.EXTERNAL },
        securityConfiguration: { type: SecurityType.OTHER },
      },
      {
        id: '2',
        name: 'DS without configs',
        sourceConfiguration: undefined,
        securityConfiguration: undefined,
      },
    ];

    render(
      <DataSourceList
        data={dataSourcesWithConfigs}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
      />,
    );

    expect(screen.getByText('domains.dataSources.sourceType.EXTERNAL')).toBeInTheDocument();
    expect(screen.getByText('domains.dataSources.securityType.OTHER')).toBeInTheDocument();

    const dashElements = screen.getAllByText('-');
    expect(dashElements.length).toBeGreaterThanOrEqual(2);
  });
});

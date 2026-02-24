// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 *   Pablo Bruixola
 */
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { fireEvent, render, screen } from '@testing-library/react';
import { PVActionsMenuItem } from '../../../../src/components/PVDataGrid/PVActionsMenu';
import { MunicipalitiesModel } from '../../../../src/models/municipalities.model';
import MunicipalitiesList from '../../../../src/pages/Municipalities/MunicipalitiesList';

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
    const actions: PVActionsMenuItem<MunicipalitiesModel>[] = [];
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

describe('MunicipalitiesList', () => {
  const mockMunicipalities: MunicipalitiesModel[] = [
    {
      id: '1',
      name: 'Municipality A',
      region: 'Region 1',
      geographicalBoundary: { minLatitude: 0, minLongitude: 0, maxLatitude: 0, maxLongitude: 0 },
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '2',
      name: 'Municipality B',
      region: 'Region 2',
      geographicalBoundary: { minLatitude: 0, minLongitude: 0, maxLatitude: 0, maxLongitude: 0 },
      createdAt: '',
      updatedAt: '',
    },
  ];

  const mockOnEdit = jest.fn();
  const mockOnRemove = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders with no data', () => {
    render(
      <MunicipalitiesList data={[]} actions={{ onEdit: mockOnEdit }} checkboxSelection={false} />,
    );
    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
    expect(screen.getByText('common.noRows')).toBeInTheDocument();
    expect(screen.queryByText('Municipality A')).not.toBeInTheDocument();
  });

  it('renders with provided data and translated headers', () => {
    render(
      <MunicipalitiesList
        data={mockMunicipalities}
        actions={{ onEdit: mockOnEdit }}
        checkboxSelection={false}
      />,
    );

    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();

    expect(screen.getByText('domains.municipalities.fields.name')).toBeInTheDocument();
    expect(screen.getByText('domains.municipalities.fields.region')).toBeInTheDocument();

    expect(screen.getByText('Municipality A')).toBeInTheDocument();
    expect(screen.getByText('Region 1')).toBeInTheDocument();
    expect(screen.getByText('Municipality B')).toBeInTheDocument();
    expect(screen.getByText('Region 2')).toBeInTheDocument();

    const pvActionsMenus = screen.getAllByTestId('pv-actions-menu');
    expect(pvActionsMenus).toHaveLength(mockMunicipalities.length);
  });

  it('does not render checkboxes when checkboxSelection is false', () => {
    render(
      <MunicipalitiesList
        data={mockMunicipalities}
        actions={{ onEdit: mockOnEdit }}
        checkboxSelection={false}
      />,
    );

    expect(screen.queryByLabelText('Select all rows')).not.toBeInTheDocument();

    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('calls onEdit when edit button is clicked', () => {
    render(
      <MunicipalitiesList
        data={mockMunicipalities}
        actions={{ onEdit: mockOnEdit }}
        checkboxSelection={false}
      />,
    );

    const editButtons = screen.getAllByTestId('edit-button');
    fireEvent.click(editButtons[0]);

    expect(mockOnEdit).toHaveBeenCalledTimes(1);
    expect(mockOnEdit).toHaveBeenCalledWith(mockMunicipalities[0]);
  });

  it('calls onRemove when remove button is clicked', () => {
    render(
      <MunicipalitiesList
        data={mockMunicipalities}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    const removeButtons = screen.getAllByTestId('remove-button');
    fireEvent.click(removeButtons[1]);

    expect(mockOnRemove).toHaveBeenCalledTimes(1);
    expect(mockOnRemove).toHaveBeenCalledWith(mockMunicipalities[1]);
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
      <MunicipalitiesList
        data={mockMunicipalities}
        actions={{ onEdit: mockOnEdit }}
        checkboxSelection={false}
        pagination={paginationProps}
        currentPageSize={10}
        onPageChange={mockOnPageChange}
        onPageSizeChange={mockOnPageSizeChange}
      />,
    );

    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
    expect(screen.getByText('Municipality A')).toBeInTheDocument();
    expect(screen.getByText('Municipality B')).toBeInTheDocument();

    const nextPageButton = screen.getByLabelText('Go to next page');
    fireEvent.click(nextPageButton);

    expect(mockOnPageChange).toHaveBeenCalledTimes(1);
    expect(mockOnPageChange).toHaveBeenCalledWith(3);
  });
});

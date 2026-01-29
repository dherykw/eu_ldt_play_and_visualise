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
import { fireEvent, render, screen, waitFor, act } from '@testing-library/react';
import { PVActionsMenuItem } from '../../../../src/components/PVDataGrid/PVActionsMenu';
import { MapsModel } from '../../../../src/models/maps.model';
import MapsList from '../../../../src/pages/Maps/MapsList';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import { IApiService } from '../../../../src/services/api/IApiService';

interface MockBaseModel {
  id: string | number;
}

const mockApiService: IApiService = {
  getAll: jest.fn().mockImplementation((resource: string) => {
    if (resource === 'dataLayers') {
      return Promise.resolve([]);
    }
    return Promise.resolve([]);
  }),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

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
    const actions: PVActionsMenuItem<MapsModel>[] = [];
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
  PVActionsMenuItem: jest.fn(),
}));

const mockMaps: MapsModel[] = [
  {
    id: '1',
    name: 'Map 1',
    scope: 'PUBLIC',
    style_url: 'positron',
    description: 'Description 1',
    map_image: 'b64image',
    layers: [],
    plots: [],
    municipalities: [],
  },
  {
    id: '2',
    name: 'Map 2',
    scope: 'PRIVATE',
    style_url: 'bright',
    description: 'Description 2',
    map_image: 'b64image',
    layers: [],
    plots: [],
    municipalities: [],
  },
];

const mockOnEdit = jest.fn();
const mockOnRemove = jest.fn();
const mockOnReports = jest.fn();

const renderWithProvider = async (ui: React.ReactElement) => {
  let result;
  await act(async () => {
    result = render(
      <ApiServiceContext.Provider value={mockApiService}>{ui}</ApiServiceContext.Provider>,
    );
  });
  await waitFor(() => {
    expect(mockApiService.getAll).toHaveBeenCalled();
  });
  return result!;
};

describe('MapsList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly with provided data', async () => {
    await renderWithProvider(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByText('Map 1')).toBeInTheDocument();
    expect(screen.getByText('Map 2')).toBeInTheDocument();
    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
  });

  it('displays the correct map name in the "name" column', async () => {
    await renderWithProvider(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByText('domains.maps.fields.name')).toBeInTheDocument();
    expect(screen.getByText('Map 1')).toBeInTheDocument();
    expect(screen.getByText('Map 2')).toBeInTheDocument();
  });

  it('renders the PVActionsMenu for each row', async () => {
    await renderWithProvider(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
        checkboxSelection={false}
      />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    expect(actionMenus).toHaveLength(mockMaps.length);
    actionMenus.forEach((menu) => {
      expect(menu).toBeInTheDocument();
    });
  });

  it('calls onEdit when "Edit" action is clicked', async () => {
    await renderWithProvider(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
        checkboxSelection={false}
      />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    const editButtons = await screen.findAllByTestId('edit-button');
    fireEvent.click(editButtons[0]);

    expect(mockOnEdit).toHaveBeenCalledTimes(1);
    expect(mockOnEdit).toHaveBeenCalledWith(mockMaps[0]);
  });

  it('calls onReports when "Reports" action is clicked', async () => {
    await renderWithProvider(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
        checkboxSelection={false}
      />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    const reportsButtons = await screen.findAllByTestId('reports-button');
    fireEvent.click(reportsButtons[0]);

    expect(mockOnReports).toHaveBeenCalledTimes(1);
    expect(mockOnReports).toHaveBeenCalledWith(mockMaps[0]);
  });

  it('calls onRemove when "Remove" action is clicked', async () => {
    await renderWithProvider(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
        checkboxSelection={false}
      />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    const removeButtons = await screen.findAllByTestId('remove-button');
    fireEvent.click(removeButtons[0]);

    expect(mockOnRemove).toHaveBeenCalledTimes(1);
    expect(mockOnRemove).toHaveBeenCalledWith(mockMaps[0]);
  });

  it('checkboxSelection prop correctly enables/disables row selection checkboxes', async () => {
    let result;
    await act(async () => {
      result = render(
        <ApiServiceContext.Provider value={mockApiService}>
          <MapsList
            data={mockMaps}
            actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
            checkboxSelection
          />
        </ApiServiceContext.Provider>,
      );
    });
    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalled();
    });

    expect(screen.getAllByRole('checkbox')).toHaveLength(mockMaps.length + 1);

    await act(async () => {
      result!.rerender(
        <ApiServiceContext.Provider value={mockApiService}>
          <MapsList
            data={mockMaps}
            actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
            checkboxSelection={false}
          />
        </ApiServiceContext.Provider>,
      );
    });

    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('handles empty data array gracefully', async () => {
    await renderWithProvider(
      <MapsList
        data={[]}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByText('common.noRows')).toBeInTheDocument();
    expect(screen.queryByText('Map 1')).not.toBeInTheDocument();
  });

  it('checks accessibility attributes for interactive elements', async () => {
    await renderWithProvider(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    actionMenus.forEach((menu) => {
      expect(menu).toHaveAttribute('aria-label', 'More actions');
    });
  });

  it('renders without any actions when actions object is empty', async () => {
    await renderWithProvider(<MapsList data={mockMaps} actions={{}} checkboxSelection={false} />);

    expect(screen.getByText('Map 1')).toBeInTheDocument();
    expect(screen.getByText('Map 2')).toBeInTheDocument();
  });

  it('renders with only onEdit action when other actions are not provided', async () => {
    await renderWithProvider(
      <MapsList data={mockMaps} actions={{ onEdit: mockOnEdit }} checkboxSelection={false} />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    const editButtons = await screen.findAllByTestId('edit-button');
    expect(editButtons).toHaveLength(mockMaps.length);

    const reportsButtons = screen.queryAllByTestId('reports-button');
    expect(reportsButtons).toHaveLength(0);

    const removeButtons = screen.queryAllByTestId('remove-button');
    expect(removeButtons).toHaveLength(0);
  });

  it('renders with only onReports action when other actions are not provided', async () => {
    await renderWithProvider(
      <MapsList data={mockMaps} actions={{ onReports: mockOnReports }} checkboxSelection={false} />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    const reportsButtons = await screen.findAllByTestId('reports-button');
    expect(reportsButtons).toHaveLength(mockMaps.length);

    const editButtons = screen.queryAllByTestId('edit-button');
    expect(editButtons).toHaveLength(0);

    const removeButtons = screen.queryAllByTestId('remove-button');
    expect(removeButtons).toHaveLength(0);
  });

  it('renders with only onRemove action when other actions are not provided', async () => {
    await renderWithProvider(
      <MapsList data={mockMaps} actions={{ onRemove: mockOnRemove }} checkboxSelection={false} />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    const removeButtons = await screen.findAllByTestId('remove-button');
    expect(removeButtons).toHaveLength(mockMaps.length);

    const editButtons = screen.queryAllByTestId('edit-button');
    expect(editButtons).toHaveLength(0);

    const reportsButtons = screen.queryAllByTestId('reports-button');
    expect(reportsButtons).toHaveLength(0);
  });

  it('handles when dataLayers API returns null', async () => {
    const mockApiServiceWithNull: IApiService = {
      ...mockApiService,
      getAll: jest.fn().mockImplementation((resource: string) => {
        if (resource === 'dataLayers') {
          return Promise.resolve(null);
        }
        return Promise.resolve([]);
      }),
    };

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiServiceWithNull}>
          <MapsList
            data={mockMaps}
            actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
            checkboxSelection={false}
          />
        </ApiServiceContext.Provider>,
      );
    });

    await waitFor(() => {
      expect(mockApiServiceWithNull.getAll).toHaveBeenCalled();
    });

    expect(screen.getByText('Map 1')).toBeInTheDocument();
    expect(screen.getByText('Map 2')).toBeInTheDocument();
  });

  it('handles when dataLayers API returns undefined', async () => {
    const mockApiServiceWithUndefined: IApiService = {
      ...mockApiService,
      getAll: jest.fn().mockImplementation((resource: string) => {
        if (resource === 'dataLayers') {
          return Promise.resolve(undefined);
        }
        return Promise.resolve([]);
      }),
    };

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiServiceWithUndefined}>
          <MapsList
            data={mockMaps}
            actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
            checkboxSelection={false}
          />
        </ApiServiceContext.Provider>,
      );
    });

    await waitFor(() => {
      expect(mockApiServiceWithUndefined.getAll).toHaveBeenCalled();
    });

    expect(screen.getByText('Map 1')).toBeInTheDocument();
    expect(screen.getByText('Map 2')).toBeInTheDocument();
  });
});

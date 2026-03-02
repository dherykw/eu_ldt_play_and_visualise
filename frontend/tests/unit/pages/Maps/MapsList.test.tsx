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
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PVActionsMenuItem } from '../../../../src/components/PVDataGrid/PVActionsMenu';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import { MapScope, MapsModel } from '../../../../src/models/maps.model';
import MapsList from '../../../../src/pages/Maps/MapsList';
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

  it('should populate dataLayers map when API returns data', async () => {
    const mockApiServiceWithData: IApiService = {
      ...mockApiService,
      getAll: jest.fn().mockImplementation((resource: string) => {
        if (resource === 'dataLayers') {
          return Promise.resolve([
            { id: 'layer-1', name: 'Layer 1' },
            { id: 'layer-2', name: 'Layer 2' },
          ]);
        }
        return Promise.resolve([]);
      }),
    };

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiServiceWithData}>
          <MapsList
            data={mockMaps}
            actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
            checkboxSelection={false}
          />
        </ApiServiceContext.Provider>,
      );
    });

    await waitFor(() => {
      expect(mockApiServiceWithData.getAll).toHaveBeenCalledWith('dataLayers');
    });

    expect(screen.getByText('Map 1')).toBeInTheDocument();
    expect(screen.getByText('Map 2')).toBeInTheDocument();
  });

  it('should handle different style_url scenarios in renderCell', async () => {
    const mapsWithDifferentStyles: MapsModel[] = [
      {
        id: '1',
        name: 'Map with matched layer',
        scope: 'PUBLIC',
        style_url: 'layer-1',
        description: 'Has matching dataLayer',
        map_image: 'b64image',
        layers: [],
        plots: [],
        municipalities: [],
      },
      {
        id: '2',
        name: 'Map with unmatched style',
        scope: '' as unknown as MapScope,
        style_url: 'unknown-style',
        description: 'No matching dataLayer',
        map_image: 'b64image',
        layers: [],
        plots: [],
        municipalities: [],
      },
      {
        id: '3',
        name: 'Map without style',
        scope: 'PUBLIC',
        style_url: undefined,
        description: 'No style_url',
        map_image: 'b64image',
        layers: [],
        plots: [],
        municipalities: [],
      },
    ];

    const mockApiServiceWithData: IApiService = {
      ...mockApiService,
      getAll: jest.fn().mockImplementation((resource: string) => {
        if (resource === 'dataLayers') {
          return Promise.resolve([
            { id: 'layer-1', name: 'Resolved Layer Name' },
            { id: 'layer-2', name: 'Layer 2' },
          ]);
        }
        return Promise.resolve([]);
      }),
    };

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiServiceWithData}>
          <MapsList
            data={mapsWithDifferentStyles}
            actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
            checkboxSelection={false}
          />
        </ApiServiceContext.Provider>,
      );
    });

    await waitFor(() => {
      expect(mockApiServiceWithData.getAll).toHaveBeenCalledWith('dataLayers');
    });

    expect(screen.getByText('Resolved Layer Name')).toBeInTheDocument();

    expect(screen.getByText('unknown-style')).toBeInTheDocument();

    const dashElements = screen.getAllByText('-');
    expect(dashElements.length).toBeGreaterThan(0);
  });

  it('handles paginated response when fetching data layers', async () => {
    const mockPaginatedResponse = {
      data: [
        { id: 'layer-1', name: 'Layer 1' },
        { id: 'layer-2', name: 'Layer 2' },
      ],
      pagination: {
        total: 2,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      },
    };

    const mockApiServiceWithPagination: IApiService = {
      ...mockApiService,
      getAll: jest.fn().mockResolvedValue(mockPaginatedResponse),
    };

    const mapsWithLayers: MapsModel[] = [
      {
        id: '1',
        name: 'Test Map',
        scope: 'PUBLIC',
        style_url: 'layer-1',
        description: 'Test',
        map_image: 'b64image',
        layers: [],
        plots: [],
        municipalities: [],
      },
    ];

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiServiceWithPagination}>
          <MapsList
            data={mapsWithLayers}
            actions={{ onEdit: mockOnEdit }}
            checkboxSelection={false}
          />
        </ApiServiceContext.Provider>,
      );
    });

    await waitFor(() => {
      expect(mockApiServiceWithPagination.getAll).toHaveBeenCalledWith('dataLayers');
    });

    expect(screen.getByText('Layer 1')).toBeInTheDocument();
  });

  it('renders with server-side pagination and calls onPageChange when page changes', async () => {
    const mockOnPageChange = jest.fn();
    const mockOnPageSizeChange = jest.fn();

    const paginationProps = {
      total: 100,
      page: 2,
      pageSize: 10,
      totalPages: 10,
    };

    await renderWithProvider(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
        checkboxSelection={false}
        pagination={paginationProps}
        currentPageSize={10}
        onPageChange={mockOnPageChange}
        onPageSizeChange={mockOnPageSizeChange}
      />,
    );

    expect(screen.getByText('Map 1')).toBeInTheDocument();
    expect(screen.getByText('Map 2')).toBeInTheDocument();

    const nextPageButton = screen.getByLabelText('Go to next page');
    fireEvent.click(nextPageButton);

    expect(mockOnPageChange).toHaveBeenCalledTimes(1);
    expect(mockOnPageChange).toHaveBeenCalledWith(3);
  });
});

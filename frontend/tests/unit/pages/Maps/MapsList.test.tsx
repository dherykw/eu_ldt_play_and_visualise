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
import { useActiveSession } from '../../../../src/context/ActiveSessionContext';
import { MapScope, MapsModel } from '../../../../src/models/maps.model';
import MapsList from '../../../../src/pages/Maps/MapsList';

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

jest.mock('../../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: jest.fn(),
}));

const mockMaps = [
  {
    id: '1',
    name: 'Map 1',
    scope: 'PUBLIC',
    style_url: 'positron',
    style_url_name: 'positron',
    description: 'Description 1',
    map_image: 'b64image',
    layers: [],
    plots: [],
    municipalities: [],
    actions: { readOnly: false, reports: true },
  },
  {
    id: '2',
    name: 'Map 2',
    scope: 'PRIVATE',
    style_url: 'bright',
    style_url_name: 'bright',
    description: 'Description 2',
    map_image: 'b64image',
    layers: [],
    plots: [],
    municipalities: [],
    actions: { readOnly: false, reports: true },
  },
] as unknown as MapsModel[];

const mockOnEdit = jest.fn();
const mockOnRemove = jest.fn();
const mockOnReports = jest.fn();

const renderComponent = (ui: React.ReactElement) => {
  return render(ui);
};

describe('MapsList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useActiveSession as jest.Mock).mockReturnValue({
      user: { id: 'user-1', name: 'Test User' },
    });
  });

  it('renders correctly with provided data', () => {
    renderComponent(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
      />,
    );

    expect(screen.getByText('Map 1')).toBeInTheDocument();
    expect(screen.getByText('Map 2')).toBeInTheDocument();
    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
  });

  it('displays the correct map name in the "name" column', () => {
    renderComponent(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
      />,
    );

    expect(screen.getByText('domains.maps.fields.name')).toBeInTheDocument();
    expect(screen.getByText('Map 1')).toBeInTheDocument();
    expect(screen.getByText('Map 2')).toBeInTheDocument();
  });

  it('renders the PVActionsMenu for each row', () => {
    renderComponent(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
      />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    expect(actionMenus).toHaveLength(mockMaps.length);
    actionMenus.forEach((menu) => {
      expect(menu).toBeInTheDocument();
    });
  });

  it('calls onEdit when "Edit" action is clicked', () => {
    renderComponent(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
      />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    const editButtons = screen.getAllByTestId('edit-button');
    fireEvent.click(editButtons[0]);

    expect(mockOnEdit).toHaveBeenCalledTimes(1);
    expect(mockOnEdit).toHaveBeenCalledWith(mockMaps[0]);
  });

  it('calls onReports when "Reports" action is clicked', () => {
    renderComponent(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
      />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    const reportsButtons = screen.getAllByTestId('reports-button');
    fireEvent.click(reportsButtons[0]);

    expect(mockOnReports).toHaveBeenCalledTimes(1);
    expect(mockOnReports).toHaveBeenCalledWith(mockMaps[0]);
  });

  it('calls onRemove when "Remove" action is clicked', () => {
    renderComponent(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
      />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    const removeButtons = screen.getAllByTestId('remove-button');
    fireEvent.click(removeButtons[0]);

    expect(mockOnRemove).toHaveBeenCalledTimes(1);
    expect(mockOnRemove).toHaveBeenCalledWith(mockMaps[0]);
  });

  it('handles empty data array gracefully', () => {
    renderComponent(
      <MapsList data={[]} actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }} />,
    );

    expect(screen.getByText('common.noRows')).toBeInTheDocument();
    expect(screen.queryByText('Map 1')).not.toBeInTheDocument();
  });

  it('checks accessibility attributes for interactive elements', () => {
    renderComponent(
      <MapsList data={mockMaps} actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }} />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    actionMenus.forEach((menu) => {
      expect(menu).toHaveAttribute('aria-label', 'More actions');
    });
  });

  it('renders without any actions when actions object is empty', () => {
    renderComponent(<MapsList data={mockMaps} actions={{}} />);

    expect(screen.getByText('Map 1')).toBeInTheDocument();
    expect(screen.getByText('Map 2')).toBeInTheDocument();
  });

  it('renders with only onEdit action when other actions are not provided', () => {
    renderComponent(<MapsList data={mockMaps} actions={{ onEdit: mockOnEdit }} />);

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    const editButtons = screen.getAllByTestId('edit-button');
    expect(editButtons).toHaveLength(mockMaps.length);

    const reportsButtons = screen.queryAllByTestId('reports-button');
    expect(reportsButtons).toHaveLength(0);

    const removeButtons = screen.queryAllByTestId('remove-button');
    expect(removeButtons).toHaveLength(0);
  });

  it('renders with only onReports action when other actions are not provided', () => {
    renderComponent(<MapsList data={mockMaps} actions={{ onReports: mockOnReports }} />);

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    const reportsButtons = screen.getAllByTestId('reports-button');
    expect(reportsButtons).toHaveLength(mockMaps.length);

    const editButtons = screen.queryAllByTestId('edit-button');
    expect(editButtons).toHaveLength(0);

    const removeButtons = screen.queryAllByTestId('remove-button');
    expect(removeButtons).toHaveLength(0);
  });

  it('renders with only onRemove action when other actions are not provided', () => {
    renderComponent(<MapsList data={mockMaps} actions={{ onRemove: mockOnRemove }} />);

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    const removeButtons = screen.getAllByTestId('remove-button');
    expect(removeButtons).toHaveLength(mockMaps.length);

    const editButtons = screen.queryAllByTestId('edit-button');
    expect(editButtons).toHaveLength(0);

    const reportsButtons = screen.queryAllByTestId('reports-button');
    expect(reportsButtons).toHaveLength(0);
  });

  it('renders style_url_name values directly without resolving', () => {
    renderComponent(
      <MapsList data={mockMaps} actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }} />,
    );

    expect(screen.getByText('Map 1')).toBeInTheDocument();
    expect(screen.getByText('Map 2')).toBeInTheDocument();
    expect(screen.getByText('positron')).toBeInTheDocument();
    expect(screen.getByText('bright')).toBeInTheDocument();
  });

  it('should handle different style_url_name scenarios in renderCell', () => {
    const mapsWithDifferentStyles = [
      {
        id: '1',
        name: 'Map with style',
        scope: 'PUBLIC',
        style_url: 'layer-1',
        style_url_name: 'layer-1',
        description: 'Has style_url',
        map_image: 'b64image',
        layers: [],
        plots: [],
        municipalities: [],
      },
      {
        id: '2',
        name: 'Map with another style',
        scope: '' as unknown as MapScope,
        style_url: 'unknown-style',
        style_url_name: 'unknown-style',
        description: 'Another style',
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
        style_url_name: undefined,
        description: 'No style_url',
        map_image: 'b64image',
        layers: [],
        plots: [],
        municipalities: [],
      },
    ];

    renderComponent(
      <MapsList
        data={mapsWithDifferentStyles as unknown as MapsModel[]}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
      />,
    );

    expect(screen.getByText('layer-1')).toBeInTheDocument();
    expect(screen.getByText('unknown-style')).toBeInTheDocument();

    const dashElements = screen.getAllByText('-');
    expect(dashElements.length).toBeGreaterThan(0);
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

    renderComponent(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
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

  it('does not render edit and remove buttons for read-only maps', () => {
    const readOnlyMaps = mockMaps.map((map) => ({
      ...map,
      actions: { readOnly: true, reports: true },
    }));

    renderComponent(
      <MapsList
        data={readOnlyMaps as unknown as MapsModel[]}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
      />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    expect(screen.queryAllByTestId('edit-button')).toHaveLength(0);
    expect(screen.queryAllByTestId('remove-button')).toHaveLength(0);
    expect(screen.getAllByTestId('reports-button')).toHaveLength(mockMaps.length);
  });

  it('renders edit and remove buttons when user is logged in', () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: { id: 'user-1', name: 'Test User' },
    });

    renderComponent(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
      />,
    );

    const actionMenus = screen.getAllByLabelText('More actions');
    fireEvent.click(actionMenus[0]);

    expect(screen.getAllByTestId('edit-button')).toHaveLength(mockMaps.length);
    expect(screen.getAllByTestId('remove-button')).toHaveLength(mockMaps.length);
    expect(screen.getAllByTestId('reports-button')).toHaveLength(mockMaps.length);
  });
});

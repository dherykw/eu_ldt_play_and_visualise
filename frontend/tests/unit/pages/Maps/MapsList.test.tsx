// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Luis Aviles
 *   Pablo Bruixola
 */
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { fireEvent, render, screen } from '@testing-library/react';
import { PVActionsMenuItem } from '../../../../src/components/PVDataGrid/PVActionsMenu';
import { MapsModel } from '../../../../src/models/maps.model';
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
  createDefaultPVActions: jest.fn((t, onEdit, onRemove, onReports) => {
    const actions: PVActionsMenuItem<MapsModel>[] = [];
    if (onEdit) {
      actions.push({
        label: t('common.edit'),
        icon: EditOutlinedIcon,
        onClick: onEdit,
      });
    }
    if (onReports) {
      actions.push({
        label: t('common.reports'),
        icon: AssignmentOutlinedIcon,
        onClick: onReports,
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

describe('MapsList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly with provided data', () => {
    render(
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

  it('displays the correct map name in the "name" column', () => {
    render(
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

  it('renders the PVActionsMenu for each row', () => {
    render(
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
    render(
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
    render(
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
    render(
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

  it('checkboxSelection prop correctly enables/disables row selection checkboxes', () => {
    const { rerender } = render(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection
      />,
    );

    expect(screen.getAllByRole('checkbox')).toHaveLength(mockMaps.length + 1);

    rerender(
      <MapsList
        data={mockMaps}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('handles empty data array gracefully', () => {
    render(
      <MapsList
        data={[]}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByText('common.noRows')).toBeInTheDocument();
    expect(screen.queryByText('Map 1')).not.toBeInTheDocument();
  });

  it('checks accessibility attributes for interactive elements', () => {
    render(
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
});

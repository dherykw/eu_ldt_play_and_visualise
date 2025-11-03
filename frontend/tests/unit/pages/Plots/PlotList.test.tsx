// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { fireEvent, render, screen } from '@testing-library/react';
import { PVActionsMenuItem } from '../../../../src/components/PVDataGrid/PVActionsMenu';
import { PlotsModel } from '../../../../src/models/plots.model';
import PlotsList from '../../../../src/pages/Plots/PlotsList';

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
    const actions: PVActionsMenuItem<PlotsModel>[] = [];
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

describe('PlotsList', () => {
  const mockPlots: PlotsModel[] = [
    {
      id: '1',
      name: 'Plot A',
      plotType: 'BAR_DIAGRAM',
      associationType: 'ELEMENT',
      configuration: {},
    },
    {
      id: '2',
      name: 'Plot B',
      plotType: 'PIE_CHART',
      associationType: 'LAYER',
      configuration: {},
    },
  ];

  const mockOnEdit = jest.fn();
  const mockOnRemove = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders with no data', () => {
    render(
      <PlotsList
        data={[]}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );
    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
    expect(screen.getByText('common.noRows')).toBeInTheDocument();
    expect(screen.queryByText('Plot A')).not.toBeInTheDocument();
  });

  it('renders with provided data and translated headers', () => {
    render(
      <PlotsList
        data={mockPlots}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    expect(document.querySelector('.data-grid-table')).toBeInTheDocument();
    expect(screen.getByText('domains.plots.fields.name')).toBeInTheDocument();
    expect(screen.getByText('domains.plots.fields.plotType')).toBeInTheDocument();

    expect(screen.getByText('Plot A')).toBeInTheDocument();
    expect(screen.getByText('Plot B')).toBeInTheDocument();

    const pvActionsMenus = screen.getAllByTestId('pv-actions-menu');
    expect(pvActionsMenus).toHaveLength(mockPlots.length);
  });

  it('does not render checkboxes when checkboxSelection is false', () => {
    render(
      <PlotsList
        data={mockPlots}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    expect(screen.queryByLabelText('Select all rows')).not.toBeInTheDocument();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('calls onEdit when edit button is clicked', () => {
    render(
      <PlotsList
        data={mockPlots}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    const editButtons = screen.getAllByTestId('edit-button');
    fireEvent.click(editButtons[0]);

    expect(mockOnEdit).toHaveBeenCalledTimes(1);
    expect(mockOnEdit).toHaveBeenCalledWith(mockPlots[0]);
  });

  it('calls onRemove when remove button is clicked', () => {
    render(
      <PlotsList
        data={mockPlots}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    const removeButtons = screen.getAllByTestId('remove-button');
    fireEvent.click(removeButtons[1]);

    expect(mockOnRemove).toHaveBeenCalledTimes(1);
    expect(mockOnRemove).toHaveBeenCalledWith(mockPlots[1]);
  });

  it('renders correct number of action menus for each row', () => {
    render(
      <PlotsList
        data={mockPlots}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    const editButtons = screen.getAllByTestId('edit-button');
    const removeButtons = screen.getAllByTestId('remove-button');

    expect(editButtons).toHaveLength(mockPlots.length);
    expect(removeButtons).toHaveLength(mockPlots.length);
  });

  it('renders with multiple plots', () => {
    const largeMockPlots: PlotsModel[] = [
      {
        id: '1',
        name: 'Plot 1',
        plotType: 'BAR_DIAGRAM',
        associationType: 'ELEMENT',
        configuration: {},
      },
      {
        id: '2',
        name: 'Plot 2',
        plotType: 'HISTOGRAM',
        associationType: 'LAYER',
        configuration: {},
      },
      {
        id: '3',
        name: 'Plot 3',
        plotType: 'PIE_CHART',
        associationType: 'SCENARIO',
        configuration: {},
      },
    ];

    render(
      <PlotsList
        data={largeMockPlots}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByText('Plot 1')).toBeInTheDocument();
    expect(screen.getByText('Plot 2')).toBeInTheDocument();
    expect(screen.getByText('Plot 3')).toBeInTheDocument();

    const pvActionsMenus = screen.getAllByTestId('pv-actions-menu');
    expect(pvActionsMenus).toHaveLength(largeMockPlots.length);
  });
});

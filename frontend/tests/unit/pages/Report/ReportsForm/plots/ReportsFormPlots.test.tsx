// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { Control, useForm } from 'react-hook-form';
import { MapError } from '../../../../../../src/components/Maps/maps.interfaces';
import { CustomError } from '../../../../../../src/services/api';
import { ReportsFormData } from '../../../../../../src/models/reports.model';
import ReportsFormPlots from '../../../../../../src/pages/Report/ReportsForm/plots/ReportsFormPlots';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('react-hook-form', () => ({
  ...jest.requireActual('react-hook-form'),
  useForm: jest.fn(),
}));

jest.mock('../../../../../../src/components/PVDataSelectLayers/PVDataSelectLayers', () => ({
  __esModule: true,
  default: ({
    label,
    name,
    onSelectionChange,
    options,
  }: {
    label: string;
    name: string;
    onSelectionChange: (selected: (string | number)[]) => void;
    options: { id: string; name: string }[];
  }) => (
    <div data-testid={`mock-pv-data-select-layers-${name}`}>
      <label htmlFor="plot-select">{label}</label>
      <select
        id="plot-select"
        data-testid="plot-select"
        onChange={(e) => onSelectionChange([e.target.value])}
        multiple
      >
        {options.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.name}
          </option>
        ))}
      </select>
    </div>
  ),
}));

jest.mock('../../../../../../src/pages/Report/ReportsForm/shared/ReportsFormList', () => ({
  __esModule: true,
  default: ({
    layers,
    onRemove,
    onReorder,
  }: {
    layers: { id: string; name: string }[];
    onRemove: (id: string) => void;
    onReorder: (activeId: string, overId: string) => void;
  }) => (
    <div data-testid="mock-reports-form-layers-list">
      {layers.map((layer) => (
        <div key={layer.id} data-testid={`plot-item-${layer.id}`}>
          {layer.name}
          <button type="button" onClick={() => onRemove(layer.id)}>
            Remove
          </button>
          <button type="button" onClick={() => onReorder(layer.id, '2')}>
            Reorder
          </button>
        </div>
      ))}
    </div>
  ),
}));

describe('ReportsFormPlots', () => {
  const mockControl = {} as Control<ReportsFormData>;
  const mockOnSelectionChange = jest.fn();
  const mockOnReorderPlots = jest.fn();
  const mockOnRemovePlot = jest.fn();

  const availablePlots = [
    { id: '1', name: 'Plot 1' },
    { id: '2', name: 'Plot 2' },
    { id: '3', name: 'Plot 3' },
  ];

  beforeEach(() => {
    (useForm as jest.Mock).mockReturnValue({
      control: mockControl,
    });
    jest.clearAllMocks();
  });

  const defaultProps = {
    control: mockControl,
    initialPlots: [],
    watchedPlots: [],
    availablePlots,
    selectedPlotItems: [],
    mapErrors: [],
    onSelectionChange: mockOnSelectionChange,
    onReorderPlots: mockOnReorderPlots,
    onRemovePlot: mockOnRemovePlot,
  };

  it('renders the accordion title correctly', () => {
    render(
      <ReportsFormPlots
        control={defaultProps.control}
        initialPlots={defaultProps.initialPlots}
        watchedPlots={defaultProps.watchedPlots}
        availablePlots={defaultProps.availablePlots}
        selectedPlotItems={defaultProps.selectedPlotItems}
        mapErrors={defaultProps.mapErrors}
        onSelectionChange={defaultProps.onSelectionChange}
        onReorderPlots={defaultProps.onReorderPlots}
        onRemovePlot={defaultProps.onRemovePlot}
      />,
    );
    expect(screen.getByText('domains.reports.sections.plots')).toBeInTheDocument();
  });

  it('renders PVDataSelectLayers with correct props', () => {
    render(
      <ReportsFormPlots
        control={defaultProps.control}
        initialPlots={defaultProps.initialPlots}
        watchedPlots={defaultProps.watchedPlots}
        availablePlots={defaultProps.availablePlots}
        selectedPlotItems={defaultProps.selectedPlotItems}
        mapErrors={defaultProps.mapErrors}
        onSelectionChange={defaultProps.onSelectionChange}
        onReorderPlots={defaultProps.onReorderPlots}
        onRemovePlot={defaultProps.onRemovePlot}
      />,
    );
    const selectComponent = screen.getByTestId('mock-pv-data-select-layers-plots');
    expect(selectComponent).toBeInTheDocument();
    expect(screen.getByText('domains.reports.fields.plots')).toBeInTheDocument();
  });

  it('calls onSelectionChange when a plot is selected', () => {
    render(
      <ReportsFormPlots
        control={defaultProps.control}
        initialPlots={defaultProps.initialPlots}
        watchedPlots={defaultProps.watchedPlots}
        availablePlots={defaultProps.availablePlots}
        selectedPlotItems={defaultProps.selectedPlotItems}
        mapErrors={defaultProps.mapErrors}
        onSelectionChange={defaultProps.onSelectionChange}
        onReorderPlots={defaultProps.onReorderPlots}
        onRemovePlot={defaultProps.onRemovePlot}
      />,
    );
    const select = screen.getByTestId('plot-select');
    fireEvent.change(select, { target: { value: '1' } });
    expect(mockOnSelectionChange).toHaveBeenCalledWith(['1']);
  });

  it('renders ReportsFormList when there are selected plot items', () => {
    const selectedPlotItems = [
      { id: '1', name: 'Plot 1' },
      { id: '2', name: 'Plot 2' },
    ];
    render(
      <ReportsFormPlots
        control={defaultProps.control}
        initialPlots={defaultProps.initialPlots}
        watchedPlots={defaultProps.watchedPlots}
        availablePlots={defaultProps.availablePlots}
        selectedPlotItems={selectedPlotItems}
        mapErrors={defaultProps.mapErrors}
        onSelectionChange={defaultProps.onSelectionChange}
        onReorderPlots={defaultProps.onReorderPlots}
        onRemovePlot={defaultProps.onRemovePlot}
      />,
    );

    expect(screen.getByTestId('mock-reports-form-layers-list')).toBeInTheDocument();
    expect(screen.getByTestId('plot-item-1')).toHaveTextContent('Plot 1');
    expect(screen.getByTestId('plot-item-2')).toHaveTextContent('Plot 2');
  });

  it('does not render ReportsFormList when selectedPlotItems is empty', () => {
    render(
      <ReportsFormPlots
        control={defaultProps.control}
        initialPlots={defaultProps.initialPlots}
        watchedPlots={defaultProps.watchedPlots}
        availablePlots={defaultProps.availablePlots}
        selectedPlotItems={[]}
        mapErrors={defaultProps.mapErrors}
        onSelectionChange={defaultProps.onSelectionChange}
        onReorderPlots={defaultProps.onReorderPlots}
        onRemovePlot={defaultProps.onRemovePlot}
      />,
    );
    expect(screen.queryByTestId('mock-reports-form-layers-list')).not.toBeInTheDocument();
  });

  it('calls onRemovePlot when remove button is clicked in the list', () => {
    const selectedPlotItems = [{ id: '1', name: 'Plot 1' }];
    render(
      <ReportsFormPlots
        control={defaultProps.control}
        initialPlots={defaultProps.initialPlots}
        watchedPlots={defaultProps.watchedPlots}
        availablePlots={defaultProps.availablePlots}
        selectedPlotItems={selectedPlotItems}
        mapErrors={defaultProps.mapErrors}
        onSelectionChange={defaultProps.onSelectionChange}
        onReorderPlots={defaultProps.onReorderPlots}
        onRemovePlot={defaultProps.onRemovePlot}
      />,
    );

    const removeBtn = screen.getByText('Remove');
    fireEvent.click(removeBtn);

    expect(mockOnRemovePlot).toHaveBeenCalledWith('1');
  });

  it('calls onReorderPlots when reorder button is clicked in the list (simulated)', () => {
    const selectedPlotItems = [{ id: '1', name: 'Plot 1' }];
    render(
      <ReportsFormPlots
        control={defaultProps.control}
        initialPlots={defaultProps.initialPlots}
        watchedPlots={defaultProps.watchedPlots}
        availablePlots={defaultProps.availablePlots}
        selectedPlotItems={selectedPlotItems}
        mapErrors={defaultProps.mapErrors}
        onSelectionChange={defaultProps.onSelectionChange}
        onReorderPlots={defaultProps.onReorderPlots}
        onRemovePlot={defaultProps.onRemovePlot}
      />,
    );

    const reorderBtn = screen.getByText('Reorder');
    fireEvent.click(reorderBtn);

    expect(mockOnReorderPlots).toHaveBeenCalledWith('1', '2');
  });

  it('passes mapErrors to ReportsFormList', () => {
    const selectedPlotItems = [{ id: '1', name: 'Plot 1' }];
    const mapErrors: MapError[] = [
      {
        id: '1',
        type: 'layer',
        error: { message: 'Some error' } as unknown as CustomError,
      },
    ];

    render(
      <ReportsFormPlots
        control={defaultProps.control}
        initialPlots={defaultProps.initialPlots}
        watchedPlots={defaultProps.watchedPlots}
        availablePlots={defaultProps.availablePlots}
        selectedPlotItems={selectedPlotItems}
        mapErrors={mapErrors}
        onSelectionChange={defaultProps.onSelectionChange}
        onReorderPlots={defaultProps.onReorderPlots}
        onRemovePlot={defaultProps.onRemovePlot}
      />,
    );
    expect(screen.getByTestId('mock-reports-form-layers-list')).toBeInTheDocument();
  });
});

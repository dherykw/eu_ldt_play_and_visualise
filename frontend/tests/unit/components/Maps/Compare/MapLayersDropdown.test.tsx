// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { fireEvent, render, screen } from '@testing-library/react';
import MapLayersDropdown from '../../../../../src/components/Maps/Compare/MapLayersDropdown';
import type { LayerConfig } from '../../../../../src/components/Maps/maps.interfaces';

jest.mock('../../../../../src/components/PVBatchGeneral/BatchExecutionsContext', () => ({
  useBatchExecutions: () => ({
    selectedExecution: null,
    setSelectedExecution: jest.fn(),
    isBatchLoading: false,
    setIsBatchLoading: jest.fn(),
  }),
}));

jest.mock('../../../../../src/components/PVBatchGeneral/PVBatchGeneral', () => ({
  __esModule: true,
  default: () => <div data-testid="pv-batch-general-mock" />,
}));

const mockSetLayers = jest.fn();

const defaultLayers: LayerConfig[] = [
  {
    id: 'layer1-id',
    rhfId: 'layer1-rhfId',
    configuration: {
      key: 'layer1',
      name: 'Layer One',
      color: '#FF0000',
      visibility: 'true',
      type: 'fill',
    },
  },
  {
    id: 'layer2-id',
    rhfId: 'layer2-rhfId',
    configuration: {
      key: 'layer2',
      name: 'Layer Two',
      color: '#00FF00',
      visibility: 'false',
      type: 'line',
    },
  },
];

describe('MapLayersDropdown', () => {
  beforeEach(() => {
    mockSetLayers.mockClear();
  });

  it('renders the layers button and does not show the popover initially', () => {
    render(<MapLayersDropdown layers={defaultLayers} setLayers={mockSetLayers} />);
    expect(screen.getByRole('button', { name: 'domains.maps.fields.layers' })).toBeInTheDocument();
    expect(screen.queryByTestId('map-layers-popover')).not.toBeInTheDocument();
  });

  it('opens the popover when the layers button is clicked', () => {
    render(<MapLayersDropdown layers={defaultLayers} setLayers={mockSetLayers} />);
    fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));
    expect(screen.getByTestId('map-layers-popover')).toBeInTheDocument();
    expect(screen.getByText('Layer One')).toBeInTheDocument();
    expect(screen.getByText('[domains.maps.layers.types.fill]')).toBeInTheDocument();
    expect(screen.getByText('Layer Two')).toBeInTheDocument();
    expect(screen.getByText('[domains.maps.layers.types.line]')).toBeInTheDocument();
  });

  it('toggles layer visibility when the visibility icon is clicked', () => {
    render(<MapLayersDropdown layers={defaultLayers} setLayers={mockSetLayers} />);
    fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));

    const hideLayer1Button = screen.getByRole('button', { name: 'Hide layer' });
    fireEvent.click(hideLayer1Button);

    expect(mockSetLayers).toHaveBeenCalledTimes(1);
    expect(mockSetLayers).toHaveBeenCalledWith(expect.any(Function));
  });

  it('displays the correct visibility icon based on layer visibility', () => {
    render(<MapLayersDropdown layers={defaultLayers} setLayers={mockSetLayers} />);
    fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));

    const layerOneToggleButton = screen.getByRole('button', { name: 'Hide layer' });
    expect(layerOneToggleButton).toBeInTheDocument();
    expect(
      layerOneToggleButton.querySelector('[data-testid="VisibilityOutlinedIcon"]'),
    ).toBeInTheDocument();

    const layerTwoToggleButton = screen.getByRole('button', { name: 'Show layer' });
    expect(layerTwoToggleButton).toBeInTheDocument();
    expect(
      layerTwoToggleButton.querySelector('[data-testid="VisibilityOffOutlinedIcon"]'),
    ).toBeInTheDocument();
  });

  it('correctly calculates the new state when the updater function is called', () => {
    render(<MapLayersDropdown layers={defaultLayers} setLayers={mockSetLayers} />);
    fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));

    // --- 1. Test toggling the first layer from 'true' to 'false' ---
    const hideLayer1Button = screen.getByRole('button', { name: 'Hide layer' });
    fireEvent.click(hideLayer1Button);

    // mockSetLayers has been called, so we can inspect the call
    expect(mockSetLayers).toHaveBeenCalledTimes(1);

    // Get the updater function that was passed to setLayers
    const updaterFunction = mockSetLayers.mock.calls[0][0];

    // Manually call the updater with the original state to get the new state
    const newState = updaterFunction(defaultLayers);

    // The first layer's visibility should now be 'false'
    expect(newState[0].configuration.visibility).toBe('false');
    // The second layer's visibility should remain unchanged
    expect(newState[1].configuration.visibility).toBe('false');

    // --- 2. Test toggling the second layer from 'false' to 'true' ---
    const showLayer2Button = screen.getByRole('button', { name: 'Show layer' });
    fireEvent.click(showLayer2Button);

    // mockSetLayers has now been called a second time
    expect(mockSetLayers).toHaveBeenCalledTimes(2);
    const secondUpdaterFunction = mockSetLayers.mock.calls[1][0];
    const secondNewState = secondUpdaterFunction(defaultLayers);

    // The first layer's visibility should be unchanged from the original state
    expect(secondNewState[0].configuration.visibility).toBe('true');
    // The second layer's visibility should now be 'true'
    expect(secondNewState[1].configuration.visibility).toBe('true');
  });

  it('does not show batch toggle icon when batchData is undefined', () => {
    render(<MapLayersDropdown layers={defaultLayers} setLayers={mockSetLayers} />);
    fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));
    expect(screen.queryByTestId('batch-toggle-icon')).not.toBeInTheDocument();
  });

  it('does not show batch toggle icon when batchData is empty', () => {
    render(<MapLayersDropdown layers={defaultLayers} setLayers={mockSetLayers} batchData={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));
    expect(screen.queryByTestId('batch-toggle-icon')).not.toBeInTheDocument();
  });

  it('shows batch toggle icon when batchData contains matching layer data', () => {
    const batchData = [
      {
        id: 'layer1-id',
        batch: {
          parameters: [{ id: 'p1', name: 'param1', type: 'number', unit: 'm', values: ['1'] }],
          executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
        },
      },
    ];
    render(
      <MapLayersDropdown layers={defaultLayers} setLayers={mockSetLayers} batchData={batchData} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));
    expect(screen.getByTestId('batch-toggle-icon')).toBeInTheDocument();
  });

  it('shows PVBatchGeneral when batch toggle icon is clicked', () => {
    const batchData = [
      {
        id: 'layer1-id',
        batch: {
          parameters: [{ id: 'p1', name: 'param1', type: 'number', unit: 'm', values: ['1'] }],
          executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
        },
      },
    ];
    render(
      <MapLayersDropdown layers={defaultLayers} setLayers={mockSetLayers} batchData={batchData} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));
    const batchToggle = screen.getByAltText('sliders').closest('button')!;
    fireEvent.click(batchToggle);
    expect(screen.getByTestId('pv-batch-general-mock')).toBeInTheDocument();
  });

  it('hides PVBatchGeneral when batch toggle icon is clicked twice', () => {
    const batchData = [
      {
        id: 'layer1-id',
        batch: {
          parameters: [{ id: 'p1', name: 'param1', type: 'number', unit: 'm', values: ['1'] }],
          executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
        },
      },
    ];
    render(
      <MapLayersDropdown layers={defaultLayers} setLayers={mockSetLayers} batchData={batchData} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));
    const batchToggle = screen.getByAltText('sliders').closest('button')!;
    fireEvent.click(batchToggle);
    expect(screen.getByTestId('pv-batch-general-mock')).toBeInTheDocument();
    fireEvent.click(batchToggle);
    expect(screen.queryByTestId('pv-batch-general-mock')).not.toBeInTheDocument();
  });
});

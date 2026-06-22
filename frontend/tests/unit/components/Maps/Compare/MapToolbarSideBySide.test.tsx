// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import MapLayersDropdown from '../../../../../src/components/Maps/Compare/MapLayersDropdown';
import MapToolbarSideBySide from '../../../../../src/components/Maps/Compare/MapToolbarSideBySide';
import { LayerConfig } from '../../../../../src/components/Maps/maps.interfaces';
import { MAP_MODES } from '../../../../../src/config/config.const';

jest.mock('../../../../../src/components/Maps/Compare/MapLayersDropdown');

const MockedMapLayersDropdown = MapLayersDropdown as jest.Mock;

const defaultLayers: LayerConfig[] = [
  { id: 'layer1', configuration: { type: 'raster' }, rhfId: 'rhfId1' },
  { id: 'layer2', configuration: { type: 'raster' }, rhfId: 'rhfId2' },
];

const defaultProps = {
  layers: defaultLayers,
  setLayers: jest.fn(),
  currentMode: MAP_MODES.TWO_D_VIEW,
  onSetMode: jest.fn(),
  is3DEnabled: true,
};

describe('MapToolbarSideBySide', () => {
  beforeEach(() => {
    MockedMapLayersDropdown.mockClear();
  });

  it('should render the main container and all child components', () => {
    render(
      <MapToolbarSideBySide
        layers={defaultProps.layers}
        setLayers={defaultProps.setLayers}
        currentMode={defaultProps.currentMode}
        onSetMode={defaultProps.onSetMode}
        is3DEnabled={defaultProps.is3DEnabled}
      />,
    );

    expect(screen.getByTestId('map-toolbar-side-by-side')).toBeInTheDocument();
    expect(MockedMapLayersDropdown).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'domains.maps.buttons.2Dview' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'domains.maps.buttons.3Dview' })).toBeInTheDocument();
  });

  it('should pass the correct props to the MapLayersDropdown component', () => {
    render(
      <MapToolbarSideBySide
        layers={defaultProps.layers}
        setLayers={defaultProps.setLayers}
        currentMode={defaultProps.currentMode}
        onSetMode={defaultProps.onSetMode}
        is3DEnabled={defaultProps.is3DEnabled}
      />,
    );

    // Assert that the mock was called
    expect(MockedMapLayersDropdown).toHaveBeenCalledTimes(1);

    // Directly access the props from the mock's call arguments
    // This is more robust than toHaveBeenCalledWith when dealing with refs
    const actualProps = MockedMapLayersDropdown.mock.calls[0][0];

    // Assert that the props are what we expect
    expect(actualProps.layers).toEqual(defaultProps.layers);
    expect(actualProps.setLayers).toBe(defaultProps.setLayers);
  });

  it('should render the 2D view button as disabled', () => {
    render(
      <MapToolbarSideBySide
        layers={defaultProps.layers}
        setLayers={defaultProps.setLayers}
        currentMode={defaultProps.currentMode}
        onSetMode={defaultProps.onSetMode}
        is3DEnabled={defaultProps.is3DEnabled}
      />,
    );

    const button2D = screen.getByRole('button', { name: 'domains.maps.buttons.2Dview' });
    expect(button2D).toBeDisabled();
  });

  it('should render the 3D view button as disabled', () => {
    render(
      <MapToolbarSideBySide
        layers={defaultProps.layers}
        setLayers={defaultProps.setLayers}
        currentMode={MAP_MODES.THREE_D_VIEW}
        onSetMode={defaultProps.onSetMode}
        is3DEnabled={defaultProps.is3DEnabled}
      />,
    );

    const button3D = screen.getByRole('button', { name: 'domains.maps.buttons.3Dview' });
    expect(button3D).toBeDisabled();
  });

  it('should pass batchData and savedBatchExecutionIds to MapLayersDropdown', () => {
    const batchData = [
      {
        id: 'layer1',
        batch: {
          parameters: [{ id: 'p1', name: 'param', type: 'number', unit: 'm', values: ['1'] }],
          executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
        },
      },
    ];

    render(
      <MapToolbarSideBySide
        layers={defaultProps.layers}
        setLayers={defaultProps.setLayers}
        currentMode={defaultProps.currentMode}
        onSetMode={defaultProps.onSetMode}
        is3DEnabled={defaultProps.is3DEnabled}
        batchData={batchData}
        savedBatchExecutionIds={{ layer1: 'exec-123' }}
      />,
    );

    const actualProps = MockedMapLayersDropdown.mock.calls[0][0];
    expect(actualProps.batchData).toEqual(batchData);
    expect(actualProps.savedBatchExecutionIds).toEqual({ layer1: 'exec-123' });
  });

  it('should pass undefined batchData and savedBatchExecutionIds when not provided', () => {
    render(
      <MapToolbarSideBySide
        layers={defaultProps.layers}
        setLayers={defaultProps.setLayers}
        currentMode={defaultProps.currentMode}
        onSetMode={defaultProps.onSetMode}
        is3DEnabled={defaultProps.is3DEnabled}
      />,
    );

    const actualProps = MockedMapLayersDropdown.mock.calls[0][0];
    expect(actualProps.batchData).toBeUndefined();
    expect(actualProps.savedBatchExecutionIds).toBeUndefined();
  });
});

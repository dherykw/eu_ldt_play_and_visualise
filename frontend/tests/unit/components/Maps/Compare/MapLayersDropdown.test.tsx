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

const mockUseBatchExecutions = jest.fn();

jest.mock('../../../../../src/components/PVBatchGeneral/BatchExecutionsContext', () => ({
  useBatchExecutions: () => mockUseBatchExecutions(),
}));

jest.mock('../../../../../src/components/PVBatchGeneral/PVBatchGeneral', () => ({
  __esModule: true,
  default: (props: { savedBatchExecutionId?: string }) => (
    <div data-testid="pv-batch-general-mock" data-saved-id={props.savedBatchExecutionId} />
  ),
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

const batchDataForLayer1 = [
  {
    id: 'layer1-id',
    batch: {
      parameters: [{ id: 'p1', name: 'param1', type: 'number', unit: 'm', values: ['1', '2'] }],
      executions: [
        { id: 'e1', parameters: [{ id: 'p1', value: '1' }] },
        { id: 'e2', parameters: [{ id: 'p1', value: '2' }] },
      ],
    },
  },
];

describe('MapLayersDropdown', () => {
  beforeEach(() => {
    mockSetLayers.mockClear();
    mockUseBatchExecutions.mockReturnValue({
      selectedExecution: null,
      selectedExecutions: {},
      setSelectedExecution: jest.fn(),
      isBatchLoading: false,
      setIsBatchLoading: jest.fn(),
    });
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
    render(
      <MapLayersDropdown
        layers={defaultLayers}
        setLayers={mockSetLayers}
        batchData={batchDataForLayer1}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));
    expect(screen.getByTestId('batch-toggle-icon')).toBeInTheDocument();
  });

  it('shows PVBatchGeneral when batch toggle icon is clicked', () => {
    render(
      <MapLayersDropdown
        layers={defaultLayers}
        setLayers={mockSetLayers}
        batchData={batchDataForLayer1}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));
    const batchToggle = screen.getByAltText('sliders').closest('button')!;
    fireEvent.click(batchToggle);
    expect(screen.getByTestId('pv-batch-general-mock')).toBeInTheDocument();
  });

  it('hides PVBatchGeneral when batch toggle icon is clicked twice', () => {
    render(
      <MapLayersDropdown
        layers={defaultLayers}
        setLayers={mockSetLayers}
        batchData={batchDataForLayer1}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));
    const batchToggle = screen.getByAltText('sliders').closest('button')!;
    fireEvent.click(batchToggle);
    expect(screen.getByTestId('pv-batch-general-mock')).toBeInTheDocument();
    fireEvent.click(batchToggle);
    expect(screen.queryByTestId('pv-batch-general-mock')).not.toBeInTheDocument();
  });

  describe('batch auto-restore behavior', () => {
    it('should not auto-open batch panel even when selectedExecution matches a layer', () => {
      mockUseBatchExecutions.mockReturnValue({
        selectedExecution: { layerId: 'layer1-id', executionId: 'exec-1' },
        selectedExecutions: { 'layer1-id': 'exec-1' },
        setSelectedExecution: jest.fn(),
        isBatchLoading: false,
        setIsBatchLoading: jest.fn(),
      });

      render(
        <MapLayersDropdown
          layers={defaultLayers}
          setLayers={mockSetLayers}
          batchData={batchDataForLayer1}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));
      expect(screen.queryByTestId('pv-batch-general-mock')).not.toBeInTheDocument();
    });

    it('should not auto-open batch panel when selectedExecution does not match any layer', () => {
      mockUseBatchExecutions.mockReturnValue({
        selectedExecution: { layerId: 'non-existent-layer', executionId: 'exec-1' },
        selectedExecutions: { 'non-existent-layer': 'exec-1' },
        setSelectedExecution: jest.fn(),
        isBatchLoading: false,
        setIsBatchLoading: jest.fn(),
      });

      render(
        <MapLayersDropdown
          layers={defaultLayers}
          setLayers={mockSetLayers}
          batchData={batchDataForLayer1}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));
      expect(screen.queryByTestId('pv-batch-general-mock')).not.toBeInTheDocument();
    });

    it('should not auto-open batch panel when no batchData is provided', () => {
      mockUseBatchExecutions.mockReturnValue({
        selectedExecution: { layerId: 'layer1-id', executionId: 'exec-1' },
        selectedExecutions: { 'layer1-id': 'exec-1' },
        setSelectedExecution: jest.fn(),
        isBatchLoading: false,
        setIsBatchLoading: jest.fn(),
      });

      render(<MapLayersDropdown layers={defaultLayers} setLayers={mockSetLayers} />);
      fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));
      expect(screen.queryByTestId('pv-batch-general-mock')).not.toBeInTheDocument();
    });

    it('should not auto-open batch panel when batchData is empty', () => {
      mockUseBatchExecutions.mockReturnValue({
        selectedExecution: { layerId: 'layer1-id', executionId: 'exec-1' },
        selectedExecutions: { 'layer1-id': 'exec-1' },
        setSelectedExecution: jest.fn(),
        isBatchLoading: false,
        setIsBatchLoading: jest.fn(),
      });

      render(<MapLayersDropdown layers={defaultLayers} setLayers={mockSetLayers} batchData={[]} />);
      fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));
      expect(screen.queryByTestId('pv-batch-general-mock')).not.toBeInTheDocument();
    });
  });

  describe('PVBatchGeneral props', () => {
    it('should pass selectedExecutions executionId as savedBatchExecutionId when layer matches', () => {
      mockUseBatchExecutions.mockReturnValue({
        selectedExecution: { layerId: 'layer1-id', executionId: 'exec-from-context' },
        selectedExecutions: { 'layer1-id': 'exec-from-context' },
        setSelectedExecution: jest.fn(),
        isBatchLoading: false,
        setIsBatchLoading: jest.fn(),
      });

      render(
        <MapLayersDropdown
          layers={defaultLayers}
          setLayers={mockSetLayers}
          batchData={batchDataForLayer1}
          savedBatchExecutionIds={{ 'layer1-id': 'exec-from-prop' }}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));

      const batchToggle = screen.getByAltText('sliders').closest('button')!;
      fireEvent.click(batchToggle);

      const batchGeneral = screen.getByTestId('pv-batch-general-mock');
      expect(batchGeneral.getAttribute('data-saved-id')).toBe('exec-from-context');
    });

    it('should pass savedBatchExecutionId prop when selectedExecution layer does not match', () => {
      mockUseBatchExecutions.mockReturnValue({
        selectedExecution: { layerId: 'other-layer', executionId: 'exec-from-context' },
        selectedExecutions: { 'other-layer': 'exec-from-context' },
        setSelectedExecution: jest.fn(),
        isBatchLoading: false,
        setIsBatchLoading: jest.fn(),
      });

      render(
        <MapLayersDropdown
          layers={defaultLayers}
          setLayers={mockSetLayers}
          batchData={batchDataForLayer1}
          savedBatchExecutionIds={{ 'layer1-id': 'exec-from-prop' }}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));

      // Need to open the batch panel manually since auto-restore won't trigger for non-matching layer
      const batchToggle = screen.getByAltText('sliders').closest('button')!;
      fireEvent.click(batchToggle);

      const batchGeneral = screen.getByTestId('pv-batch-general-mock');
      expect(batchGeneral.getAttribute('data-saved-id')).toBe('exec-from-prop');
    });

    it('should pass savedBatchExecutionId prop when selectedExecution is null', () => {
      render(
        <MapLayersDropdown
          layers={defaultLayers}
          setLayers={mockSetLayers}
          batchData={batchDataForLayer1}
          savedBatchExecutionIds={{ 'layer1-id': 'exec-saved' }}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));

      const batchToggle = screen.getByAltText('sliders').closest('button')!;
      fireEvent.click(batchToggle);

      const batchGeneral = screen.getByTestId('pv-batch-general-mock');
      expect(batchGeneral.getAttribute('data-saved-id')).toBe('exec-saved');
    });

    it('should use per-layer savedBatchExecutionIds for different layers', () => {
      const multiLayerBatchData = [
        ...batchDataForLayer1,
        {
          id: 'layer2-id',
          batch: {
            parameters: [{ id: 'p2', name: 'param2', type: 'string', unit: 'km', values: ['a'] }],
            executions: [{ id: 'e3', parameters: [{ id: 'p2', value: 'a' }] }],
          },
        },
      ];

      render(
        <MapLayersDropdown
          layers={defaultLayers}
          setLayers={mockSetLayers}
          batchData={multiLayerBatchData}
          savedBatchExecutionIds={{ 'layer1-id': 'exec-layer1', 'layer2-id': 'exec-layer2' }}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));

      const sliderButtons = screen.getAllByAltText('sliders').map((img) => img.closest('button')!);

      fireEvent.click(sliderButtons[0]);
      expect(screen.getAllByTestId('pv-batch-general-mock')[0].getAttribute('data-saved-id')).toBe(
        'exec-layer1',
      );

      fireEvent.click(sliderButtons[1]);
      const batchPanels = screen.getAllByTestId('pv-batch-general-mock');
      expect(batchPanels[1].getAttribute('data-saved-id')).toBe('exec-layer2');
    });
  });

  describe('multiple layers with batch data', () => {
    it('should show batch icon only for layers that have matching batch data', () => {
      const multiLayerBatchData = [
        {
          id: 'layer2-id',
          batch: {
            parameters: [{ id: 'p2', name: 'param2', type: 'string', unit: 'km', values: ['a'] }],
            executions: [{ id: 'e3', parameters: [{ id: 'p2', value: 'a' }] }],
          },
        },
      ];

      render(
        <MapLayersDropdown
          layers={defaultLayers}
          setLayers={mockSetLayers}
          batchData={multiLayerBatchData}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));

      // Only one batch toggle icon should be rendered (for layer2)
      const sliderIcons = screen.getAllByAltText('sliders');
      expect(sliderIcons).toHaveLength(1);
    });

    it('should independently toggle batch panels for multiple layers', () => {
      const multiLayerBatchData = [
        ...batchDataForLayer1,
        {
          id: 'layer2-id',
          batch: {
            parameters: [{ id: 'p2', name: 'param2', type: 'string', unit: 'km', values: ['a'] }],
            executions: [{ id: 'e3', parameters: [{ id: 'p2', value: 'a' }] }],
          },
        },
      ];

      render(
        <MapLayersDropdown
          layers={defaultLayers}
          setLayers={mockSetLayers}
          batchData={multiLayerBatchData}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));

      const sliderButtons = screen.getAllByAltText('sliders').map((img) => img.closest('button')!);
      expect(sliderButtons).toHaveLength(2);

      // Open first layer batch
      fireEvent.click(sliderButtons[0]);
      expect(screen.getAllByTestId('pv-batch-general-mock')).toHaveLength(1);

      // Open second layer batch
      fireEvent.click(sliderButtons[1]);
      expect(screen.getAllByTestId('pv-batch-general-mock')).toHaveLength(2);

      // Close first layer batch
      fireEvent.click(sliderButtons[0]);
      expect(screen.getAllByTestId('pv-batch-general-mock')).toHaveLength(1);
    });
  });

  describe('layer color bar', () => {
    it('should render color bars for all layers', () => {
      render(<MapLayersDropdown layers={defaultLayers} setLayers={mockSetLayers} />);
      fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));

      const colorBars = screen.getAllByTestId('color-bar');
      expect(colorBars).toHaveLength(2);
    });
  });

  describe('layer without type', () => {
    it('should not render type label when layer has no type', () => {
      const layersWithoutType = [
        {
          id: 'layer-no-type',
          rhfId: 'layer-no-type-rhf',
          configuration: {
            key: 'no-type',
            name: 'No Type Layer',
            color: '#0000FF',
            visibility: 'true',
            type: '',
          },
        },
      ] as unknown as LayerConfig[];

      render(<MapLayersDropdown layers={layersWithoutType} setLayers={mockSetLayers} />);
      fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));

      expect(screen.getByText('No Type Layer')).toBeInTheDocument();
      expect(screen.queryByText(/domains\.maps\.layers\.types/)).not.toBeInTheDocument();
    });
  });

  describe('popover close', () => {
    it('should show button as selected when popover is open', () => {
      render(<MapLayersDropdown layers={defaultLayers} setLayers={mockSetLayers} />);
      const layersButton = screen.getByRole('button', { name: 'domains.maps.fields.layers' });
      fireEvent.click(layersButton);
      expect(screen.getByTestId('map-layers-popover')).toBeInTheDocument();
    });
  });

  describe('toggle does not affect non-matching layers', () => {
    it('should not modify layers that do not match the toggled key', () => {
      render(<MapLayersDropdown layers={defaultLayers} setLayers={mockSetLayers} />);
      fireEvent.click(screen.getByRole('button', { name: 'domains.maps.fields.layers' }));

      const hideLayer1Button = screen.getByRole('button', { name: 'Hide layer' });
      fireEvent.click(hideLayer1Button);

      const updater = mockSetLayers.mock.calls[0][0];
      const result = updater(defaultLayers);

      // layer2 should remain unchanged (same object reference for configuration values)
      expect(result[1]).toEqual(defaultLayers[1]);
    });
  });
});

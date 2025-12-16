// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { Control, FieldArrayWithId, useForm } from 'react-hook-form';
import { MapsFormData } from '../../../../../src/models/maps.model';
import MapsFormGeneral, {
  MapsFormGeneralAdapter,
  MapsFormGeneralProps,
} from '../../../../../src/pages/Maps/MapsForms/MapsFormGeneral';

jest.mock('../../../../../src/pages/Maps/MapsForms/MapsFormMap', () => ({
  __esModule: true,
  default: function MockMapsFormMap({ isReadOnly }: { isReadOnly: boolean }) {
    return <div data-testid="mock-maps-form-map" data-is-read-only={isReadOnly} />;
  },
}));

// Mock useWatch from react-hook-form
jest.mock('react-hook-form', () => ({
  ...jest.requireActual('react-hook-form'),
  useForm: jest.fn(),
  useWatch: jest.fn(),
}));

describe('MapsFormGeneral', () => {
  const mockControl = {
    register: jest.fn(),
    unregister: jest.fn(),
    watch: jest.fn(),
    setError: jest.fn(),
    clearErrors: jest.fn(),
    setValue: jest.fn(),
    getValues: jest.fn(() => ({ name: 'Test Map' })),
    trigger: jest.fn(),
    _getWatch: jest.fn(() => 'Test Map'),
    formState: {
      isDirty: false,
      isValidating: false,
      dirtyFields: {},
      isSubmitted: false,
      errors: {},
      isValid: false,
      touchedFields: {},
      submitCount: 0,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();

    const { useWatch } = jest.requireMock('react-hook-form');
    useWatch.mockReturnValue('Test Map');

    (useForm as jest.Mock).mockReturnValue({
      control: mockControl,
      formState: mockControl.formState,
    });
  });

  const defaultProps: MapsFormGeneralProps = {
    control: mockControl as unknown as Control<MapsFormData>,
    validateName: jest.fn(() => Promise.resolve(true)),
    expandedSections: { layers: false, plots: false },
    onToggleSection: jest.fn(),
    onAddLayer: jest.fn(),
    onAddPlot: jest.fn(),
    layerForm: null,
    plotForm: null,
    layers: [],
    plots: [],
    mapErrors: [],
    onEditLayer: jest.fn(),
    onDeleteLayer: jest.fn(),
    onToggleLayerVisibility: jest.fn(),
    showLayerForm: false,
    showPlotForm: false,
    isReadOnly: false,
    activeSection: 'map',
    isEditContext: false,
  };

  it('should render without crashing and display the map form container', () => {
    render(
      <MapsFormGeneral
        activeSection="map"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={defaultProps.expandedSections}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plotForm={defaultProps.plotForm}
        layers={defaultProps.layers}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={defaultProps.isReadOnly}
        isEditContext={false}
      />,
    );
    expect(screen.getByTestId('map-form')).toBeInTheDocument();
  });

  it('should render MapsFormMap component', () => {
    render(
      <MapsFormGeneral
        activeSection="map"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={defaultProps.expandedSections}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plotForm={defaultProps.plotForm}
        layers={defaultProps.layers}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={defaultProps.isReadOnly}
        isEditContext={false}
      />,
    );
    expect(screen.getByTestId('mock-maps-form-map')).toBeInTheDocument();
  });

  it('should render MapsFormListItem for layers with correct props', () => {
    render(
      <MapsFormGeneral
        activeSection="layersPlots"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={defaultProps.expandedSections}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plotForm={defaultProps.plotForm}
        layers={defaultProps.layers}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={defaultProps.isReadOnly}
        isEditContext={false}
      />,
    );
    expect(screen.getByText('domains.maps.sections.layersInformation')).toBeInTheDocument();
  });

  it('should display the MapsFormMap component with isReadOnly prop correctly passed', () => {
    const { rerender } = render(
      <MapsFormGeneral
        activeSection="map"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={defaultProps.expandedSections}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plotForm={defaultProps.plotForm}
        layers={defaultProps.layers}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={false}
        isEditContext={false}
      />,
    );
    expect(screen.getByTestId('mock-maps-form-map')).toHaveAttribute('data-is-read-only', 'false');

    rerender(
      <MapsFormGeneral
        activeSection="map"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={defaultProps.expandedSections}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plotForm={defaultProps.plotForm}
        layers={defaultProps.layers}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly
        isEditContext={false}
      />,
    );
    expect(screen.getByTestId('mock-maps-form-map')).toHaveAttribute('data-is-read-only', 'true');
  });

  it('should display the "Layers Information" section title', () => {
    render(
      <MapsFormGeneral
        activeSection="layersPlots"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={defaultProps.expandedSections}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plots={defaultProps.plots}
        layers={defaultProps.layers}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={defaultProps.isReadOnly}
        isEditContext={false}
      />,
    );
    expect(screen.getByText('domains.maps.sections.layersInformation')).toBeInTheDocument();
  });

  it('should render MapsFormListItem for plots with correct props', () => {
    render(
      <MapsFormGeneral
        activeSection="layersPlots"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={defaultProps.expandedSections}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plotForm={defaultProps.plotForm}
        layers={defaultProps.layers}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={defaultProps.isReadOnly}
        isEditContext
      />,
    );
    expect(screen.getByText('domains.maps.sections.plotsInformation')).toBeInTheDocument();
  });

  it('should call onToggleSection with "layers" when layers section toggle button is clicked', () => {
    render(
      <MapsFormGeneral
        activeSection="layersPlots"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={defaultProps.expandedSections}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plotForm={defaultProps.plotForm}
        layers={defaultProps.layers}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={defaultProps.isReadOnly}
        isEditContext={false}
      />,
    );
    const layersToggle = screen.getByRole('button', {
      name: 'domains.maps.sections.layersInformation',
    });
    fireEvent.click(layersToggle);
    expect(defaultProps.onToggleSection).toHaveBeenCalledWith('layers');
  });

  it('should call onEditLayer with the correct MapLayer object when onEditItem is triggered by the Layers MapsFormListItem', async () => {
    const mockLayer = {
      id: '1',
      rhfId: '1',
      configuration: {
        key: '1-circle',
        name: 'Layer 1',
        color: '#FFF',
        visibility: true,
        type: 'circle',
        opacity: 1,
      },
    } as FieldArrayWithId<MapsFormData, 'layers', 'rhfId'>;
    const onEditLayer = jest.fn();
    render(
      <MapsFormGeneral
        activeSection="layersPlots"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={{ layers: true, plots: false }}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plotForm={defaultProps.plotForm}
        layers={[mockLayer]}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={defaultProps.isReadOnly}
        isEditContext={false}
      />,
    );

    fireEvent.click(screen.getByLabelText('more'));

    const menu = await screen.findByRole('menu');

    fireEvent.click(await within(menu).findByRole('menuitem', { name: 'common.edit' }));
    expect(onEditLayer).toHaveBeenCalledWith(mockLayer);
  });

  it('should call onDeleteLayer with the correct MapLayer object when onDeleteItem is triggered by the Layers MapsFormListItem', async () => {
    const mockLayer = {
      id: '1',
      rhfId: '1',
      configuration: {
        key: '1-circle',
        name: 'Layer 1',
        color: '#FFF',
        visibility: true,
        type: 'circle',
        opacity: 1,
      },
    } as FieldArrayWithId<MapsFormData, 'layers', 'rhfId'>;
    const onDeleteLayer = jest.fn();
    render(
      <MapsFormGeneral
        activeSection="layersPlots"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={{ layers: true, plots: false }}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plotForm={defaultProps.plotForm}
        layers={[mockLayer]}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={defaultProps.isReadOnly}
        isEditContext={false}
      />,
    );

    fireEvent.click(screen.getByLabelText('more'));

    const menu = await screen.findByRole('menu');

    fireEvent.click(await within(menu).findByRole('menuitem', { name: 'common.remove' }));
    expect(onDeleteLayer).toHaveBeenCalledWith(mockLayer);
  });

  it('should call onToggleLayerVisibility with the correct MapLayer object when onToggleVisibility is triggered by the Layers MapsFormListItem', () => {
    const mockLayer = {
      id: '1',
      rhfId: '1',
      configuration: {
        key: '1-circle',
        name: 'Layer 1',
        color: '#FFF',
        visibility: true,
        type: 'circle',
        opacity: 1,
      },
    } as FieldArrayWithId<MapsFormData, 'layers', 'rhfId'>;
    const onToggleLayerVisibility = jest.fn();
    render(
      <MapsFormGeneral
        activeSection="layersPlots"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={{ layers: true, plots: false }}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plotForm={defaultProps.plotForm}
        layers={[mockLayer]}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={defaultProps.isReadOnly}
        isEditContext={false}
      />,
    );

    fireEvent.click(screen.getByLabelText('domains.maps.layers.visibility'));
    expect(onToggleLayerVisibility).toHaveBeenCalledWith(mockLayer);
  });

  it('should call onToggleSection with "plots" when plots section toggle button is clicked', () => {
    render(
      <MapsFormGeneral
        activeSection="layersPlots"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={defaultProps.expandedSections}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plotForm={defaultProps.plotForm}
        layers={defaultProps.layers}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={defaultProps.isReadOnly}
        isEditContext
      />,
    );
    const plotsToggle = screen.getByRole('button', {
      name: 'domains.maps.sections.plotsInformation',
    });
    fireEvent.click(plotsToggle);
    expect(defaultProps.onToggleSection).toHaveBeenCalledWith('plots');
  });

  it('should not show the "Add Layer" button when showLayerForm is true', () => {
    render(
      <MapsFormGeneral
        activeSection="layersPlots"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={defaultProps.expandedSections}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plots={defaultProps.plots}
        layers={defaultProps.layers}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={defaultProps.isReadOnly}
        isEditContext={false}
      />,
    );
    const addLayerButton = screen.queryByText('domains.maps.buttons.layer');
    expect(addLayerButton).not.toBeInTheDocument();
  });

  it('should render layerForm content when layerForm prop is provided and showLayerForm is true', () => {
    const mockLayerForm = <div data-testid="mock-layer-form-content">Layer Form Content</div>;
    render(
      <MapsFormGeneral
        activeSection="layersPlots"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={defaultProps.expandedSections}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={mockLayerForm}
        plotForm={defaultProps.plotForm}
        layers={defaultProps.layers}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={defaultProps.isReadOnly}
        isEditContext={false}
      />,
    );
    expect(screen.getByTestId('mock-layer-form-content')).toBeInTheDocument();
  });

  it('should render layerForm when provided', () => {
    const mockLayerForm = <div data-testid="mock-layer-form">Layer Form Content</div>;
    render(
      <MapsFormGeneral
        activeSection="layersPlots"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={defaultProps.expandedSections}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={mockLayerForm}
        plotForm={defaultProps.plotForm}
        layers={defaultProps.layers}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={defaultProps.isReadOnly}
        isEditContext={false}
      />,
    );
    expect(screen.getByTestId('mock-layer-form')).toBeInTheDocument();
  });

  it('should pass layers array to the Layers MapsFormListItem', () => {
    const mockLayers = [
      {
        id: '1',
        rhfId: '1',
        configuration: {
          key: '1-circle',
          name: 'Layer 1',
          color: '#FFF',
          visibility: true,
          type: 'circle',
          opacity: 1,
        },
      },
      {
        id: '2',
        rhfId: '2',
        configuration: {
          key: '2-line',
          name: 'Layer 2',
          color: '#000',
          visibility: false,
          type: 'line',
          opacity: 0.5,
        },
      },
    ] as FieldArrayWithId<MapsFormData, 'layers', 'rhfId'>[];
    render(
      <MapsFormGeneral
        activeSection="layersPlots"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={{ layers: true, plots: false }}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plotForm={defaultProps.plotForm}
        layers={mockLayers}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={defaultProps.isReadOnly}
        isEditContext={false}
      />,
    );
    expect(screen.getByText('Layer 1')).toBeInTheDocument();
    expect(screen.getByText('Layer 2')).toBeInTheDocument();
  });

  it('should render correctly when layers array is empty', () => {
    render(
      <MapsFormGeneral
        activeSection="layersPlots"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={{ layers: true, plots: false }}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plotForm={defaultProps.plotForm}
        layers={[]}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={defaultProps.isReadOnly}
        isEditContext={false}
      />,
    );
    expect(screen.queryByTestId(/list-item-/)).not.toBeInTheDocument();
  });

  it('should render correctly when isReadOnly is true, ensuring all interactive elements are disabled or hidden', () => {
    render(
      <MapsFormGeneral
        activeSection="map"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={defaultProps.expandedSections}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plotForm={defaultProps.plotForm}
        layers={defaultProps.layers}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly
        isEditContext={false}
      />,
    );
    expect(screen.getByTestId('mock-maps-form-map')).toHaveAttribute('data-is-read-only', 'true');

    expect(screen.queryByText('domains.maps.buttons.layer')).not.toBeInTheDocument();

    expect(screen.queryByLabelText('Options')).not.toBeInTheDocument();
  });

  it('should render plotForm when provided', () => {
    const mockPlotForm = <div data-testid="mock-plot-form">Plot Form Content</div>;
    render(
      <MapsFormGeneral
        activeSection="layersPlots"
        control={defaultProps.control}
        validateName={defaultProps.validateName}
        expandedSections={defaultProps.expandedSections}
        onToggleSection={defaultProps.onToggleSection}
        onAddLayer={defaultProps.onAddLayer}
        onAddPlot={defaultProps.onAddPlot}
        layerForm={defaultProps.layerForm}
        plotForm={mockPlotForm}
        layers={defaultProps.layers}
        plots={defaultProps.plots}
        mapErrors={defaultProps.mapErrors}
        onEditLayer={defaultProps.onEditLayer}
        onDeleteLayer={defaultProps.onDeleteLayer}
        onToggleLayerVisibility={defaultProps.onToggleLayerVisibility}
        showLayerForm={defaultProps.showLayerForm}
        showPlotForm={defaultProps.showPlotForm}
        isReadOnly={defaultProps.isReadOnly}
        isEditContext
      />,
    );
    expect(screen.getByTestId('mock-plot-form')).toBeInTheDocument();
  });

  it('MapsFormGeneralAdapter should render MapsFormGeneral and pass the isReadOnly prop', () => {
    const adapterProps = {
      control: mockControl as unknown as Control<MapsFormData>,
      validateName: jest.fn(() => Promise.resolve(true)),
      expandedSections: { layers: true, plots: true },
      onToggleSection: jest.fn(),
      onAddLayer: jest.fn(),
      onAddPlot: jest.fn(),
      layerForm: <div data-testid="adapter-layer-form" />,
      plotForm: <div data-testid="adapter-plot-form" />,
      layers: [],
      plots: [],
      mapErrors: [],
      onEditLayer: jest.fn(),
      onDeleteLayer: jest.fn(),
      onToggleLayerVisibility: jest.fn(),
      showLayerForm: false,
      showPlotForm: false,
      isReadOnly: true,
      onErrors: jest.fn(),
    };

    render(
      <MapsFormGeneralAdapter
        control={adapterProps.control}
        validateName={adapterProps.validateName}
        expandedSections={adapterProps.expandedSections}
        onToggleSection={adapterProps.onToggleSection}
        onAddLayer={adapterProps.onAddLayer}
        onAddPlot={adapterProps.onAddPlot}
        layerForm={adapterProps.layerForm}
        plotForm={adapterProps.plotForm}
        layers={adapterProps.layers}
        plots={adapterProps.plots}
        mapErrors={adapterProps.mapErrors}
        onEditLayer={adapterProps.onEditLayer}
        onDeleteLayer={adapterProps.onDeleteLayer}
        onToggleLayerVisibility={adapterProps.onToggleLayerVisibility}
        showLayerForm={adapterProps.showLayerForm}
        showPlotForm={adapterProps.showPlotForm}
        isReadOnly={adapterProps.isReadOnly}
        onErrors={adapterProps.onErrors}
        isEditContext={false}
      />,
    );

    expect(screen.getByTestId('mock-maps-form-map')).toHaveAttribute('data-is-read-only', 'true');

    expect(screen.queryByText('domains.maps.buttons.layer')).not.toBeInTheDocument();

    expect(screen.queryByLabelText('Options')).not.toBeInTheDocument();
  });
});

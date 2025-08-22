import { fireEvent, render, screen } from '@testing-library/react';
import { Control, useForm } from 'react-hook-form';
import { MapsFormData } from '../../../../../src/models/maps.model';
import MapsFormGeneral, {
  MapsFormGeneralAdapter,
} from '../../../../../src/pages/Maps/MapsForms/MapsFormGeneral';

// Mock child components
jest.mock('../../../../../src/pages/Maps/MapsForms/MapsFormMap', () => ({
  __esModule: true,
  default: function MockMapsFormMap() {
    return <div data-testid="mock-maps-form-map" />;
  },
}));

interface MockMapsFormListItemProps {
  title: string;
  titleButton: string;
  onToggle: () => void;
  onAdd: () => void;
  form?: React.ReactNode;
}

jest.mock('../../../../../src/pages/Maps/MapsForms/MapsFormListItem', () => ({
  __esModule: true,
  default: function MockMapsFormListItem({
    title,
    titleButton,
    onToggle,
    onAdd,
    form,
  }: MockMapsFormListItemProps) {
    return (
      <div data-testid={`mock-maps-form-list-item-${title}`}>
        <span>{title}</span>
        <button type="button" onClick={onToggle}>
          {titleButton}
        </button>
        <button type="button" onClick={onAdd}>
          Add
        </button>
        {form}
      </div>
    );
  },
}));

jest.mock('react-hook-form', () => ({
  ...jest.requireActual('react-hook-form'),
  useForm: jest.fn(),
}));

describe('MapsFormGeneral', () => {
  const mockControl = {
    _defaultValues: {},
    _formValues: {},
    _get: jest.fn(),
    _names: {
      array: new Set(),
      mount: new Set(),
      unMount: new Set(),
      watch: new Set(),
      focus: new Set(),
      pristine: new Set(),
    },
    _subjects: {
      watch: {
        next: jest.fn(),
        subscribe: jest.fn(),
      },
      array: {
        next: jest.fn(),
        subscribe: jest.fn(),
      },
      state: {
        next: jest.fn(),
        subscribe: jest.fn(),
      },
    },
    _proxyFormState: {
      isDirty: false,
      isValidating: false,
      dirtyFields: false,
      isSubmitted: false,
      errors: false,
      isValid: false,
      touchedFields: false,
      submitCount: false,
    },
    _updateFormState: jest.fn(),
    _updateFieldArray: jest.fn(),
    _getFieldArray: jest.fn(),
    _reset: jest.fn(),
    _formState: {
      isDirty: false,
      isValidating: false,
      dirtyFields: {},
      isSubmitted: false,
      errors: {},
      isValid: false,
      touchedFields: {},
      submitCount: 0,
    },
    register: jest.fn(),
    unregister: jest.fn(),
    watch: jest.fn(),
    setError: jest.fn(),
    clearErrors: jest.fn(),
    setValue: jest.fn(),
    getValues: jest.fn(),
    trigger: jest.fn(),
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
    (useForm as jest.Mock).mockReturnValue({
      control: mockControl,
      formState: mockControl.formState,
    });
  });

  const defaultProps = {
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
  };

  it('should render without crashing and display the map form container', () => {
    render(
      <MapsFormGeneral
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
      />,
    );
    expect(screen.getByTestId('map-form')).toBeInTheDocument();
  });

  it('should render MapsFormMap component', () => {
    render(
      <MapsFormGeneral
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
      />,
    );
    expect(screen.getByTestId('mock-maps-form-map')).toBeInTheDocument();
  });

  it('should render MapsFormListItem for layers with correct props', () => {
    render(
      <MapsFormGeneral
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
      />,
    );
    expect(
      screen.getByTestId('mock-maps-form-list-item-domains.maps.sections.layersInformation'),
    ).toBeInTheDocument();
    expect(screen.getByText('domains.maps.sections.layersInformation')).toBeInTheDocument();
    expect(screen.getByText('domains.maps.buttons.layer')).toBeInTheDocument();
  });

  it('should render MapsFormListItem for plots with correct props', () => {
    render(
      <MapsFormGeneral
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
      />,
    );
    expect(
      screen.getByTestId('mock-maps-form-list-item-domains.maps.sections.plotsInformation'),
    ).toBeInTheDocument();
    expect(screen.getByText('domains.maps.sections.plotsInformation')).toBeInTheDocument();
    expect(screen.getByText('domains.maps.buttons.plot')).toBeInTheDocument();
  });

  it('should call onToggleSection with "layers" when layers section toggle button is clicked', () => {
    render(
      <MapsFormGeneral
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
      />,
    );
    const layersToggle = screen
      .getByTestId('mock-maps-form-list-item-domains.maps.sections.layersInformation')
      .querySelector('button');
    fireEvent.click(layersToggle!);
    expect(defaultProps.onToggleSection).toHaveBeenCalledWith('layers');
  });

  it('should call onToggleSection with "plots" when plots section toggle button is clicked', () => {
    render(
      <MapsFormGeneral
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
      />,
    );
    const plotsToggle = screen
      .getByTestId('mock-maps-form-list-item-domains.maps.sections.plotsInformation')
      .querySelector('button');
    fireEvent.click(plotsToggle!);
    expect(defaultProps.onToggleSection).toHaveBeenCalledWith('plots');
  });

  it('should call onAddLayer when "Add Layer" button is clicked', () => {
    render(
      <MapsFormGeneral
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
      />,
    );
    const addLayerButton = screen
      .getByTestId('mock-maps-form-list-item-domains.maps.sections.layersInformation')
      .querySelectorAll('button')[1];
    fireEvent.click(addLayerButton);
    expect(defaultProps.onAddLayer).toHaveBeenCalledTimes(1);
  });

  it('should call onAddPlot when "Add Plot" button is clicked', () => {
    render(
      <MapsFormGeneral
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
      />,
    );
    const addPlotButton = screen
      .getByTestId('mock-maps-form-list-item-domains.maps.sections.plotsInformation')
      .querySelectorAll('button')[1];
    fireEvent.click(addPlotButton);
    expect(defaultProps.onAddPlot).toHaveBeenCalledTimes(1);
  });

  it('should render layerForm when provided', () => {
    const mockLayerForm = <div data-testid="mock-layer-form">Layer Form Content</div>;
    render(
      <MapsFormGeneral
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
      />,
    );
    expect(screen.getByTestId('mock-layer-form')).toBeInTheDocument();
  });

  it('should render plotForm when provided', () => {
    const mockPlotForm = <div data-testid="mock-plot-form">Plot Form Content</div>;
    render(
      <MapsFormGeneral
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
      />,
    );
    expect(screen.getByTestId('mock-plot-form')).toBeInTheDocument();
  });

  it('MapsFormGeneralAdapter should render MapsFormGeneral and pass all props', () => {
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
        isReadOnly={false}
      />,
    );

    expect(screen.getByTestId('map-form')).toBeInTheDocument();
    expect(screen.getByTestId('mock-maps-form-map')).toBeInTheDocument();
    expect(
      screen.getByTestId('mock-maps-form-list-item-domains.maps.sections.layersInformation'),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('mock-maps-form-list-item-domains.maps.sections.plotsInformation'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('adapter-layer-form')).toBeInTheDocument();
    expect(screen.getByTestId('adapter-plot-form')).toBeInTheDocument();

    const layersToggle = screen
      .getByTestId('mock-maps-form-list-item-domains.maps.sections.layersInformation')
      .querySelector('button');
    fireEvent.click(layersToggle!);
    expect(adapterProps.onToggleSection).toHaveBeenCalledWith('layers');

    const plotsToggle = screen
      .getByTestId('mock-maps-form-list-item-domains.maps.sections.plotsInformation')
      .querySelector('button');
    fireEvent.click(plotsToggle!);
    expect(adapterProps.onToggleSection).toHaveBeenCalledWith('plots');

    const addLayerButton = screen
      .getByTestId('mock-maps-form-list-item-domains.maps.sections.layersInformation')
      .querySelectorAll('button')[1];
    fireEvent.click(addLayerButton);
    expect(adapterProps.onAddLayer).toHaveBeenCalledTimes(1);

    const addPlotButton = screen
      .getByTestId('mock-maps-form-list-item-domains.maps.sections.plotsInformation')
      .querySelectorAll('button')[1];
    fireEvent.click(addPlotButton);
    expect(adapterProps.onAddPlot).toHaveBeenCalledTimes(1);
  });
});

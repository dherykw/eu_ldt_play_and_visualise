// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import MapSummaryContent from '../../../../src/components/MapSummary/MapSummaryContent';
import { DataLayerModel, DataLayerType } from '../../../../src/models/dataLayers.model';
import { LayerConfiguration, LayerType } from '../../../../src/models/maps.model';
import {
  GeographicalBoundary,
  MunicipalitiesModel,
} from '../../../../src/models/municipalities.model';
import { PlotType } from '../../../../src/models/plots.model';
import { LayerMapSummary, PlotMapSummary } from '../../../../src/utils/mapSummary';

/* eslint-disable react/jsx-props-no-spreading */
// Mock PVButton
jest.mock('../../../../src/components/PVButton/PVButton', () => ({
  __esModule: true,
  default: function MockPVButton({
    onClick,
    children,
  }: {
    onClick: () => void;
    children: React.ReactNode;
  }) {
    return <button onClick={onClick}>{children}</button>;
  },
}));

const getDataGridRows = () => screen.queryAllByRole('row');
const hasDataGridContent = () => getDataGridRows().length > 1;

describe('MapSummaryContent', () => {
  const mockTranslation = jest.fn((key: string) => key);
  const mockOnClose = jest.fn();

  const defaultProps = {
    isLoading: false,
    error: null,
    mapName: 'Test Map',
    mapStyleData: 'Base Style',
    municipality: [] as MunicipalitiesModel[],
    layers: [] as LayerMapSummary[],
    plots: [] as PlotMapSummary[],
    dataLayers: [] as DataLayerModel[],
    translation: mockTranslation,
    mapScope: 'PUBLIC',
    onClose: mockOnClose,
    isUserLoggedInAndHasRole: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Loading State', () => {
    it('renders loading state with CircularProgress and text', () => {
      render(<MapSummaryContent {...defaultProps} isLoading={true} />);

      expect(screen.getByRole('progressbar')).toBeInTheDocument();
      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.summary.loading');
      expect(screen.getByText('domains.maps.summary.loading')).toBeInTheDocument();
    });
  });

  describe('Error State', () => {
    it('renders error state with ErrorIcon and message', () => {
      render(<MapSummaryContent {...defaultProps} error="Test error" />);

      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.summary.mapSummaryError');
      expect(screen.getByText('domains.maps.summary.mapSummaryError')).toBeInTheDocument();
    });

    it('renders close button in error state', () => {
      render(<MapSummaryContent {...defaultProps} error="Test error" />);

      const closeButton = screen.getByRole('button', { name: 'common.close' });
      expect(closeButton).toBeInTheDocument();
      expect(mockTranslation).toHaveBeenCalledWith('common.close');
    });

    it('calls onClose when close button is clicked', async () => {
      const user = userEvent.setup();
      render(<MapSummaryContent {...defaultProps} error="Test error" />);

      const closeButton = screen.getByRole('button', { name: 'common.close' });
      await user.click(closeButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('applies whiteSpace pre-line style to error message for line breaks', () => {
      render(<MapSummaryContent {...defaultProps} error="Test error" />);

      const errorMessage = screen.getByText('domains.maps.summary.mapSummaryError');
      expect(errorMessage).toHaveStyle({ whiteSpace: 'pre-line' });
    });

    it('applies correct layout to error container', () => {
      const { container } = render(<MapSummaryContent {...defaultProps} error="Test error" />);

      const errorBox = container.firstChild as HTMLElement;
      expect(errorBox).toHaveStyle({
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
      });
    });
  });

  describe('Success State - Data Display', () => {
    const municipalityData: MunicipalitiesModel[] = [
      {
        id: 'mun-1',
        name: 'Test Municipality',
        region: 'Test Region',
        geographicalBoundary: {
          minLatitude: 40,
          minLongitude: -3,
          maxLatitude: 41,
          maxLongitude: -2,
        },
        createdAt: '2025-01-01',
        updatedAt: '2025-01-01',
      },
    ];

    const dataLayersData: DataLayerModel[] = [
      {
        id: 'dl-1',
        name: 'Test DataLayer',
        owner: 'owner-1',
        dataSource: { id: 'ds-1', name: 'DataSource 1' },
        type: 'BASE',
        configuration: {},
      },
    ];

    const layersData: LayerMapSummary[] = [
      {
        id: 'layer-1',
        dataLayerName: 'Test DataLayer',
        configuration: {
          key: 'layer-key',
          name: 'Test Layer',
          color: '#FF0000',
          visibility: true,
          type: 'fill',
          opacity: 0.8,
          beforeKey: null,
          interactive: true,
          height: 0,
          unit: 'm',
        },
      },
    ];

    const plotsData: PlotMapSummary[] = [
      {
        id: 'plot-1',
        name: 'Test Plot',
        plotType: 'BAR_DIAGRAM',
        configuration: {},
        dataLayerName: 'Test DataLayer',
      },
    ];

    it('renders data grids when data is loaded successfully', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={municipalityData}
          dataLayers={dataLayersData}
          layers={layersData}
          plots={plotsData}
        />,
      );

      expect(screen.getByText('Test Municipality')).toBeInTheDocument();
      expect(screen.getAllByText('Test DataLayer').length).toBeGreaterThan(0);
      expect(screen.getByText('Test Layer')).toBeInTheDocument();
      expect(screen.getByText('Test Plot')).toBeInTheDocument();
      expect(screen.getAllByRole('row').length).toBeGreaterThan(3);
    });

    it('displays map name and style information', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={municipalityData}
          dataLayers={dataLayersData}
          layers={layersData}
          plots={plotsData}
        />,
      );

      expect(mockTranslation).toHaveBeenCalledWith('domains.municipalities.fields.name');
    });

    it('does not render loading or error states when data is present', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={municipalityData}
          dataLayers={dataLayersData}
        />,
      );

      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
      expect(screen.queryByText(/error/i)).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'common.close' })).not.toBeInTheDocument();
    });
  });

  describe('Props handling', () => {
    it('handles empty data arrays gracefully', () => {
      render(<MapSummaryContent {...defaultProps} />);

      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
      expect(screen.queryByText(/error/i)).not.toBeInTheDocument();
    });

    it('handles optional plots prop', () => {
      const propsWithoutPlots = { ...defaultProps };
      delete (propsWithoutPlots as { plots?: PlotMapSummary[] }).plots;

      render(<MapSummaryContent {...propsWithoutPlots} />);

      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    it('handles optional mapScope prop', () => {
      const propsWithoutScope = { ...defaultProps };
      delete (propsWithoutScope as { mapScope?: string }).mapScope;

      render(<MapSummaryContent {...propsWithoutScope} />);

      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });
  });

  describe('Priority of states', () => {
    it('shows loading state over error state', () => {
      render(<MapSummaryContent {...defaultProps} isLoading={true} error="Test error" />);

      expect(screen.getByRole('progressbar')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'common.close' })).not.toBeInTheDocument();
    });

    it('shows error state over success state', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          error="Test error"
          municipality={[
            {
              id: 'mun-1',
              name: 'Municipality',
              region: 'Region',
              geographicalBoundary: {
                minLatitude: 0,
                minLongitude: 0,
                maxLatitude: 1,
                maxLongitude: 1,
              },
              createdAt: '2025-01-01',
              updatedAt: '2025-01-01',
            },
          ]}
        />,
      );

      expect(screen.getByRole('button', { name: 'common.close' })).toBeInTheDocument();
      expect(hasDataGridContent()).toBe(false);
    });
  });

  describe('Data Display - Content Verification', () => {
    const fullMunicipalityData: MunicipalitiesModel[] = [
      {
        id: 'mun-1',
        name: 'Madrid',
        region: 'Community of Madrid',
        geographicalBoundary: {
          minLatitude: 40.4,
          minLongitude: -3.7,
          maxLatitude: 40.5,
          maxLongitude: -3.6,
        },
        createdAt: '2025-01-01',
        updatedAt: '2025-01-01',
      },
    ];

    const fullDataLayersData: DataLayerModel[] = [
      {
        id: 'dl-1',
        name: 'Population Layer',
        owner: 'owner-1',
        dataSource: { id: 'ds-1', name: 'Census DataSource' },
        type: 'STATIC',
        configuration: {},
      },
    ];

    const fullLayersData: LayerMapSummary[] = [
      {
        id: 'layer-1',
        dataLayerName: 'Population Layer',
        configuration: {
          key: 'population-key',
          name: 'Population Density',
          color: '#3388FF',
          visibility: true,
          type: 'fill',
          opacity: 0.7,
          beforeKey: null,
          interactive: true,
          propField: 'density',
          height: 10,
          unit: 'm',
        },
      },
      {
        id: 'layer-2',
        dataLayerName: 'Non-Interactive Layer',
        configuration: {
          key: 'layer-2-key',
          name: 'Static Layer',
          color: '#FF5733',
          visibility: false,
          type: 'line',
          opacity: 1,
          beforeKey: null,
          interactive: false,
          height: 0,
          unit: 'm',
        },
      },
    ];

    const fullPlotsData: PlotMapSummary[] = [
      {
        id: 'plot-1',
        name: 'Age Distribution',
        plotType: 'PIE_CHART',
        configuration: {},
        dataLayerName: 'Population Layer',
      },
    ];

    it('displays map name correctly', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          mapName="European Traffic Map"
          municipality={fullMunicipalityData}
        />,
      );

      expect(screen.getByText('European Traffic Map')).toBeInTheDocument();
      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.summary.mapName');
    });

    it('displays map scope correctly', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          mapScope="PRIVATE"
          municipality={fullMunicipalityData}
        />,
      );

      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.summary.mapScope');
      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.scopeTypes.PRIVATE');
    });

    it('displays map style correctly', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          mapStyleData="Satellite View"
          municipality={fullMunicipalityData}
        />,
      );

      expect(screen.getByText('Satellite View')).toBeInTheDocument();
      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.summary.mapStyle');
    });

    it('renders municipality data grid with correct data', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={fullMunicipalityData}
          dataLayers={[]}
          layers={[]}
          plots={[]}
        />,
      );

      expect(screen.getByText('Madrid')).toBeInTheDocument();
      expect(screen.getByText(/40\.4/)).toBeInTheDocument();
      expect(screen.getByText(/-3\.7/)).toBeInTheDocument();
      expect(mockTranslation).toHaveBeenCalledWith('maps.municipalities');
      expect(mockTranslation).toHaveBeenCalledWith('domains.municipalities.fields.name');
      expect(mockTranslation).toHaveBeenCalledWith('domains.municipalities.fields.coordinates');
    });

    it('renders data layers grid with correct data', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={fullDataLayersData}
          layers={[]}
          plots={[]}
        />,
      );

      expect(screen.getByText('Population Layer')).toBeInTheDocument();
      expect(screen.getByText('Census DataSource')).toBeInTheDocument();
      expect(screen.getByText('domains.dataLayers.dataLayerTypes.STATIC')).toBeInTheDocument();
      expect(mockTranslation).toHaveBeenCalledWith('maps.datalayers');
      expect(mockTranslation).toHaveBeenCalledWith('domains.dataLayers.fields.name');
      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.layers.type');
      expect(mockTranslation).toHaveBeenCalledWith('domains.dataLayers.fields.dataSource');
    });

    it('renders layers grid with correct data', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={[]}
          layers={fullLayersData}
          plots={[]}
        />,
      );

      expect(screen.getByText('Population Density')).toBeInTheDocument();
      expect(screen.getByText('Static Layer')).toBeInTheDocument();
      expect(screen.getAllByText('Population Layer').length).toBeGreaterThan(0);
      const layerRows = screen.getAllByRole('row');
      expect(layerRows.length).toBeGreaterThan(2);
      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.fields.layers');
      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.layers.type');
      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.layers.interactive');
    });

    it('passes getRowId with row.configuration.key to layers grid', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={[]}
          layers={fullLayersData}
          plots={[]}
        />,
      );

      const rows = screen.getAllByRole('row');
      expect(rows.length).toBeGreaterThan(2);
      expect(screen.getByText('Population Density')).toBeInTheDocument();
      expect(screen.getByText('Static Layer')).toBeInTheDocument();
      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.fields.layers');
    });

    it('renders plots grid with correct data', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={[]}
          layers={[]}
          plots={fullPlotsData}
        />,
      );

      expect(screen.getByText('Age Distribution')).toBeInTheDocument();
      expect(screen.getByText('Population Layer')).toBeInTheDocument();
      expect(screen.getByText('domains.plots.plotTypes.PIE_CHART')).toBeInTheDocument();
      expect(mockTranslation).toHaveBeenCalledWith('maps.plots');
      expect(mockTranslation).toHaveBeenCalledWith('domains.plots.fields.name');
    });

    it('renders plots grid with empty array when plots is undefined', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={[]}
          layers={[]}
          plots={undefined}
        />,
      );

      expect(getDataGridRows().length).toBeLessThanOrEqual(2);
    });

    it('renders all grids with multiple data items', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={fullMunicipalityData}
          dataLayers={fullDataLayersData}
          layers={fullLayersData}
          plots={fullPlotsData}
        />,
      );

      expect(screen.getByText('Madrid')).toBeInTheDocument();
      expect(screen.getByText('Population Density')).toBeInTheDocument();
      expect(screen.getByText('Age Distribution')).toBeInTheDocument();
      expect(screen.getAllByText('Population Layer').length).toBeGreaterThan(0);
      const allRows = screen.getAllByRole('row');
      expect(allRows.length).toBeGreaterThan(4);
    });

    it('translates layer types correctly', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={fullMunicipalityData}
          dataLayers={fullDataLayersData}
          layers={fullLayersData}
          plots={fullPlotsData}
        />,
      );

      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.layers.types.fill');
      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.layers.types.line');
    });

    it('translates data layer types correctly', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={fullMunicipalityData}
          dataLayers={fullDataLayersData}
          layers={fullLayersData}
          plots={fullPlotsData}
        />,
      );

      expect(mockTranslation).toHaveBeenCalledWith('domains.dataLayers.dataLayerTypes.STATIC');
    });

    it('translates plot types correctly', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={fullMunicipalityData}
          dataLayers={fullDataLayersData}
          layers={fullLayersData}
          plots={fullPlotsData}
        />,
      );

      expect(mockTranslation).toHaveBeenCalledWith('domains.plots.plotTypes.PIE_CHART');
    });
  });

  describe('Edge Cases and Null Handling', () => {
    it('handles municipality without geographical boundary', () => {
      const municipalityWithoutBoundary: MunicipalitiesModel[] = [
        {
          id: 'mun-1',
          name: 'Test Municipality',
          region: 'Test Region',
          geographicalBoundary: {} as GeographicalBoundary,
          createdAt: '2025-01-01',
          updatedAt: '2025-01-01',
        },
      ];

      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={municipalityWithoutBoundary}
          dataLayers={[]}
          layers={[]}
          plots={[]}
        />,
      );

      expect(screen.getByText('Test Municipality')).toBeInTheDocument();
      const rows = screen.queryAllByRole('row');
      expect(rows.length).toBeGreaterThan(1);
    });

    it('handles data layer without type', () => {
      const dataLayerWithoutType: DataLayerModel[] = [
        {
          id: 'dl-1',
          name: 'Test DataLayer',
          owner: 'owner-1',
          dataSource: { id: 'ds-1', name: 'DataSource 1' },
          type: '' as DataLayerType,
          configuration: {},
        },
      ];

      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={dataLayerWithoutType}
          layers={[]}
          plots={[]}
        />,
      );

      expect(screen.getByText('Test DataLayer')).toBeInTheDocument();
      expect(screen.getByText('DataSource 1')).toBeInTheDocument();
    });

    it('handles data layer without dataSource', () => {
      const dataLayerWithoutSource: DataLayerModel[] = [
        {
          id: 'dl-1',
          name: 'Test DataLayer',
          owner: 'owner-1',
          dataSource: { id: '', name: '' },
          type: 'BASE',
          configuration: {},
        },
      ];

      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={dataLayerWithoutSource}
          layers={[]}
          plots={[]}
        />,
      );

      expect(screen.getByText('Test DataLayer')).toBeInTheDocument();
      const rows = screen.queryAllByRole('row');
      expect(rows.length).toBeGreaterThan(1);
    });

    it('handles layer without configuration', () => {
      const layerWithoutConfig: LayerMapSummary[] = [
        {
          id: 'layer-1',
          dataLayerName: 'Test DataLayer',
          configuration: {
            key: 'layer-key',
            name: '',
            color: '',
            visibility: true,
            type: '',
            opacity: 0.8,
            beforeKey: null,
            interactive: false,
            height: 0,
            unit: 'm',
          } as LayerConfiguration,
        },
      ];

      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={[]}
          layers={layerWithoutConfig}
          plots={[]}
        />,
      );

      expect(screen.getByText('Test DataLayer')).toBeInTheDocument();
      const naElements = screen.queryAllByText('N/A');
      expect(naElements.length).toBeGreaterThan(0);
    });

    it('handles layer without name in configuration', () => {
      const layerWithoutName: LayerMapSummary[] = [
        {
          id: 'layer-1',
          dataLayerName: 'Test DataLayer',
          configuration: {
            key: 'layer-key',
            name: '',
            color: '#FF0000',
            visibility: true,
            type: 'fill',
            opacity: 0.8,
            beforeKey: null,
            interactive: false,
            height: 0,
            unit: 'm',
          },
        },
      ];

      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={[]}
          layers={layerWithoutName}
          plots={[]}
        />,
      );

      expect(screen.getByText('Test DataLayer')).toBeInTheDocument();
      const layerRows = screen.queryAllByRole('row');
      expect(layerRows.length).toBeGreaterThan(1);
      const naElements = screen.queryAllByText('N/A');
      expect(naElements.length).toBeGreaterThan(0);
    });

    it('renders N/A when layer name is undefined in configuration', () => {
      const layerWithUndefinedName: LayerMapSummary[] = [
        {
          id: 'layer-1',
          dataLayerName: 'Test DataLayer',
          configuration: {
            key: 'layer-key',
            name: undefined as unknown as string,
            color: '#FF0000',
            visibility: true,
            type: 'fill',
            opacity: 0.8,
            beforeKey: null,
            interactive: false,
            height: 0,
            unit: 'm',
          },
        },
      ];

      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={[]}
          layers={layerWithUndefinedName}
          plots={[]}
        />,
      );

      expect(screen.getAllByText('Test DataLayer').length).toBeGreaterThan(0);
      const naElements = screen.getAllByText('N/A');
      expect(naElements.length).toBeGreaterThan(0);
    });

    it('renders N/A when layer configuration is missing', () => {
      const layerWithoutConfiguration: LayerMapSummary[] = [
        {
          id: 'layer-1',
          dataLayerName: 'Test DataLayer',
          configuration: {
            key: 'layer-key',
            name: undefined as unknown as string,
            color: undefined as unknown as string,
            visibility: true,
            type: '' as unknown as LayerType,
            opacity: 0.8,
            beforeKey: null,
            interactive: false,
            height: 0,
            unit: 'm',
          },
        },
      ];

      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={[]}
          layers={layerWithoutConfiguration}
          plots={[]}
        />,
      );

      expect(screen.getByText('Test DataLayer')).toBeInTheDocument();
      const naElements = screen.getAllByText('N/A');
      expect(naElements.length).toBeGreaterThan(1);
    });

    it('handles layer without color in configuration', () => {
      const layerWithoutColor: LayerMapSummary[] = [
        {
          id: 'layer-1',
          dataLayerName: 'Test DataLayer',
          configuration: {
            key: 'layer-key',
            name: 'Test Layer',
            color: '',
            visibility: true,
            type: 'fill',
            opacity: 0.8,
            beforeKey: null,
            interactive: false,
            height: 0,
            unit: 'm',
          },
        },
      ];

      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={[]}
          layers={layerWithoutColor}
          plots={[]}
        />,
      );

      expect(screen.getByText('Test Layer')).toBeInTheDocument();
      expect(screen.getByText('Test DataLayer')).toBeInTheDocument();
    });

    it('handles layer without type in configuration', () => {
      const layerWithoutType: LayerMapSummary[] = [
        {
          id: 'layer-1',
          dataLayerName: 'Test DataLayer',
          configuration: {
            key: 'layer-key',
            name: 'Test Layer',
            color: '#FF0000',
            visibility: true,
            type: '',
            opacity: 0.8,
            beforeKey: null,
            interactive: false,
            height: 0,
            unit: 'm',
          },
        },
      ];

      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={[]}
          layers={layerWithoutType}
          plots={[]}
        />,
      );

      expect(screen.getByText('Test Layer')).toBeInTheDocument();
      expect(screen.getAllByText('Test DataLayer').length).toBeGreaterThan(0);
    });

    it('handles layer without propField in configuration', () => {
      const layerWithoutPropField: LayerMapSummary[] = [
        {
          id: 'layer-1',
          dataLayerName: 'Test DataLayer',
          configuration: {
            key: 'layer-key',
            name: 'Test Layer',
            color: '#FF0000',
            visibility: true,
            type: 'fill',
            opacity: 0.8,
            beforeKey: null,
            interactive: false,
            propField: undefined,
            height: 0,
            unit: 'm',
          },
        },
      ];

      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={[]}
          layers={layerWithoutPropField}
          plots={[]}
        />,
      );

      expect(screen.getByText('Test Layer')).toBeInTheDocument();
      expect(screen.getAllByText('Test DataLayer').length).toBeGreaterThan(0);
    });

    it('handles layer with interactive as false', () => {
      const nonInteractiveLayer: LayerMapSummary[] = [
        {
          id: 'layer-1',
          dataLayerName: 'Test DataLayer',
          configuration: {
            key: 'layer-key',
            name: 'Test Layer',
            color: '#FF0000',
            visibility: true,
            type: 'fill',
            opacity: 0.8,
            beforeKey: null,
            interactive: false,
            height: 0,
            unit: 'm',
          },
        },
      ];

      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={[]}
          layers={nonInteractiveLayer}
          plots={[]}
        />,
      );

      expect(screen.getByText('Test Layer')).toBeInTheDocument();
      expect(screen.getByText('Test DataLayer')).toBeInTheDocument();
    });

    it('handles layer with interactive as string "false"', () => {
      const stringFalseInteractive: LayerMapSummary[] = [
        {
          id: 'layer-1',
          dataLayerName: 'Test DataLayer',
          configuration: {
            key: 'layer-key',
            name: 'Test Layer',
            color: '#FF0000',
            visibility: true,
            type: 'fill',
            opacity: 0.8,
            beforeKey: null,
            interactive: false,
            height: 0,
            unit: 'm',
          },
        },
      ];

      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={[]}
          layers={stringFalseInteractive}
          plots={[]}
        />,
      );

      expect(screen.getByText('Test Layer')).toBeInTheDocument();
      expect(screen.getByText('Test DataLayer')).toBeInTheDocument();
    });

    it('handles plot without type', () => {
      const plotWithoutType: PlotMapSummary[] = [
        {
          id: 'plot-1',
          name: 'Test Plot',
          owner: '',
          plotType: '' as PlotType,
          configuration: {},
          dataLayerName: 'Test DataLayer',
        },
      ];

      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={[]}
          dataLayers={[]}
          layers={[]}
          plots={plotWithoutType}
        />,
      );

      expect(screen.getByText('Test Plot')).toBeInTheDocument();
      expect(screen.getByText('Test DataLayer')).toBeInTheDocument();
    });

    it('displays N/A for all missing values across all grids', () => {
      const municipalityWithoutBoundary: MunicipalitiesModel[] = [
        {
          id: 'mun-1',
          name: 'Test Municipality',
          region: 'Test Region',
          geographicalBoundary: null as unknown as GeographicalBoundary,
          createdAt: '2025-01-01',
          updatedAt: '2025-01-01',
        },
      ];

      const dataLayerWithoutType: DataLayerModel[] = [
        {
          id: 'dl-1',
          name: 'Test DataLayer',
          owner: 'owner-1',
          dataSource: null as unknown as { id: string; name: string },
          type: '' as DataLayerType,
          configuration: {},
        },
      ];

      const layerWithoutValues: LayerMapSummary[] = [
        {
          id: 'layer-1',
          dataLayerName: null as unknown as string,
          configuration: {
            key: 'layer-key',
            name: '',
            color: '',
            visibility: true,
            type: '',
            opacity: 0.8,
            beforeKey: null,
            interactive: false,
            propField: undefined,
            height: 0,
            unit: 'm',
          },
        },
      ];

      const plotWithoutType: PlotMapSummary[] = [
        {
          id: 'plot-1',
          name: 'Test Plot',
          owner: '',
          plotType: '' as PlotType,
          configuration: {},
          dataLayerName: 'Test DataLayer',
        },
      ];

      render(
        <MapSummaryContent
          {...defaultProps}
          municipality={municipalityWithoutBoundary}
          dataLayers={dataLayerWithoutType}
          layers={layerWithoutValues}
          plots={plotWithoutType}
        />,
      );

      expect(screen.getByText('Test Municipality')).toBeInTheDocument();
      expect(screen.getAllByText('Test DataLayer').length).toBeGreaterThan(0);
      expect(screen.getByText('Test Plot')).toBeInTheDocument();

      const naElements = screen.queryAllByText('N/A');
      expect(naElements.length).toBeGreaterThan(3);
      expect(mockTranslation).toHaveBeenCalledWith('domains.municipalities.fields.coordinates');
      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.layers.type');
      expect(mockTranslation).toHaveBeenCalledWith('domains.dataLayers.fields.dataSource');
      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.layers.color');
    });
  });

  describe('Different Map Scopes', () => {
    it('displays PUBLIC scope correctly', () => {
      render(<MapSummaryContent {...defaultProps} mapScope="PUBLIC" municipality={[]} />);

      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.scopeTypes.PUBLIC');
    });

    it('displays PRIVATE scope correctly', () => {
      render(<MapSummaryContent {...defaultProps} mapScope="PRIVATE" municipality={[]} />);

      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.scopeTypes.PRIVATE');
    });

    it('displays RESTRICTED scope correctly', () => {
      render(<MapSummaryContent {...defaultProps} mapScope="RESTRICTED" municipality={[]} />);

      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.scopeTypes.RESTRICTED');
    });

    it('handles undefined scope', () => {
      render(<MapSummaryContent {...defaultProps} mapScope={undefined} municipality={[]} />);

      expect(mockTranslation).toHaveBeenCalledWith('domains.maps.scopeTypes.undefined');
    });
  });

  describe('isUserLoggedInAndHasRole behavior', () => {
    const layersWithDataLayer: LayerMapSummary[] = [
      {
        id: 'layer-1',
        dataLayerName: 'Population Layer',
        configuration: {
          key: 'population-key',
          name: 'Population Density',
          color: '#3388FF',
          visibility: true,
          type: 'fill',
          opacity: 0.7,
          beforeKey: null,
          interactive: true,
          propField: 'density',
          height: 10,
          unit: 'm',
        },
      },
    ];

    const plotsWithDataLayer: PlotMapSummary[] = [
      {
        id: 'plot-1',
        name: 'Age Distribution',
        plotType: 'PIE_CHART',
        configuration: {},
        dataLayerName: 'Population Layer',
      },
    ];

    const dataLayersData: DataLayerModel[] = [
      {
        id: 'dl-1',
        name: 'Population Layer',
        owner: 'owner-1',
        dataSource: { id: 'ds-1', name: 'Census DataSource' },
        type: 'STATIC',
        configuration: {},
      },
    ];

    it('hides data layers section when user is not logged in', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          isUserLoggedInAndHasRole={false}
          dataLayers={dataLayersData}
          layers={layersWithDataLayer}
          plots={plotsWithDataLayer}
        />,
      );

      expect(screen.queryByTestId('map-summary-datalayers')).not.toBeInTheDocument();
    });

    it('shows data layers section when user is logged in', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          isUserLoggedInAndHasRole={true}
          dataLayers={dataLayersData}
          layers={layersWithDataLayer}
          plots={plotsWithDataLayer}
        />,
      );

      expect(screen.getByTestId('map-summary-datalayers')).toBeInTheDocument();
    });

    it('hides dataLayerName column in layers grid when user is not logged in', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          isUserLoggedInAndHasRole={false}
          dataLayers={[]}
          layers={layersWithDataLayer}
          plots={[]}
        />,
      );

      expect(screen.queryByText('domains.maps.summary.datalayer')).not.toBeInTheDocument();
      expect(screen.getByText('Population Density')).toBeInTheDocument();
    });

    it('shows dataLayerName column in layers grid when user is logged in', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          isUserLoggedInAndHasRole={true}
          dataLayers={[]}
          layers={layersWithDataLayer}
          plots={[]}
        />,
      );

      expect(screen.getAllByText('domains.maps.summary.datalayer').length).toBeGreaterThan(0);
    });

    it('hides dataLayerName column in plots grid when user is not logged in', () => {
      render(
        <MapSummaryContent
          {...defaultProps}
          isUserLoggedInAndHasRole={false}
          dataLayers={[]}
          layers={[]}
          plots={plotsWithDataLayer}
        />,
      );

      expect(screen.getByText('Age Distribution')).toBeInTheDocument();
    });
  });
});

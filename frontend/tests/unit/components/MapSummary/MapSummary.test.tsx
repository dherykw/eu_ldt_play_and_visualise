// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import React from 'react';
import MapSummary from '../../../../src/components/MapSummary/MapSummary';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import * as useMapSummaryDataModule from '../../../../src/hooks/useMapSummaryData';
import { MapLayer, MapPlot } from '../../../../src/models/maps.model';
import { MunicipalitiesModel } from '../../../../src/models/municipalities.model';
import { IApiService } from '../../../../src/services/api/IApiService';

// Mock custom hook
jest.mock('../../../../src/hooks/useMapSummaryData');

// Mock child components
jest.mock('../../../../src/components/MapSummary/MapSummaryDialog', () => ({
  __esModule: true,
  default: function MockMapSummaryDialog({
    open,
    onClose,
    content,
    translation,
  }: {
    open: boolean;
    onClose: () => void;
    content: React.ReactElement;
    translation: (key: string) => string;
  }) {
    return open ? (
      <dialog open aria-label={translation('maps.summary')}>
        <h1>{translation('maps.summary')}</h1>
        <button onClick={onClose} aria-label="close">
          Close
        </button>
        {content}
      </dialog>
    ) : null;
  },
}));

jest.mock('../../../../src/components/MapSummary/MapSummaryContent', () => ({
  __esModule: true,
  default: function MockMapSummaryContent({
    isLoading,
    error,
    mapName,
    onClose,
  }: {
    isLoading: boolean;
    error: string | null;
    mapName: string;
    onClose: () => void;
  }) {
    if (isLoading) return <output aria-live="polite">Loading...</output>;
    if (error)
      return (
        <div role="alert">
          <p>Error: {error}</p>
          <button onClick={onClose}>Close</button>
        </div>
      );
    return (
      <div>
        <h2>Map: {mapName}</h2>
      </div>
    );
  },
}));

describe('MapSummary', () => {
  const mockApiService: IApiService = {
    getAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    request: jest.fn(),
    subscribeToSse: jest.fn(),
  };

  const defaultProps = {
    open: true,
    onClose: jest.fn(),
    mapName: 'Test Map',
    mapStyleName: 'style-1',
    mapScope: 'EU',
    layers: [] as MapLayer[],
    plots: [] as MapPlot[],
    municipalities: [
      {
        id: 'mun-1',
        name: 'Municipality 1',
        region: 'Region 1',
        geographicalBoundary: { minLatitude: 0, minLongitude: 0, maxLatitude: 1, maxLongitude: 1 },
        createdAt: '2025-01-01',
        updatedAt: '2025-01-01',
      },
      {
        id: 'mun-2',
        name: 'Municipality 2',
        region: 'Region 2',
        geographicalBoundary: { minLatitude: 0, minLongitude: 0, maxLatitude: 1, maxLongitude: 1 },
        createdAt: '2025-01-01',
        updatedAt: '2025-01-01',
      },
    ] as MunicipalitiesModel[],
    isUserLoggedInAndHasRole: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders nothing when dialog is closed', () => {
    jest.spyOn(useMapSummaryDataModule, 'useMapSummaryData').mockReturnValue({
      isLoading: false,
      error: null,
      dataLayersData: [],
      layersData: [],
      plotsData: [],
    });

    const { container } = render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapSummary
          open={false}
          onClose={defaultProps.onClose}
          mapName={defaultProps.mapName}
          mapStyleName={defaultProps.mapStyleName}
          mapScope={defaultProps.mapScope}
          layers={defaultProps.layers}
          plots={defaultProps.plots}
          municipalities={defaultProps.municipalities}
          isUserLoggedInAndHasRole={defaultProps.isUserLoggedInAndHasRole}
        />
      </ApiServiceContext.Provider>,
    );

    expect(container.firstChild).toBeNull();
  });

  it('renders dialog when open is true', () => {
    jest.spyOn(useMapSummaryDataModule, 'useMapSummaryData').mockReturnValue({
      isLoading: false,
      error: null,
      dataLayersData: [],
      layersData: [],
      plotsData: [],
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapSummary
          open={defaultProps.open}
          onClose={defaultProps.onClose}
          mapName={defaultProps.mapName}
          mapStyleName={defaultProps.mapStyleName}
          mapScope={defaultProps.mapScope}
          layers={defaultProps.layers}
          plots={defaultProps.plots}
          municipalities={defaultProps.municipalities}
          isUserLoggedInAndHasRole={defaultProps.isUserLoggedInAndHasRole}
        />
      </ApiServiceContext.Provider>,
    );

    expect(screen.getByRole('dialog', { name: 'maps.summary' })).toBeInTheDocument();
    expect(screen.getByText('maps.summary')).toBeInTheDocument();
  });

  it('displays loading state when data is being fetched', () => {
    jest.spyOn(useMapSummaryDataModule, 'useMapSummaryData').mockReturnValue({
      isLoading: true,
      error: null,
      dataLayersData: [],
      layersData: [],
      plotsData: [],
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapSummary
          open={defaultProps.open}
          onClose={defaultProps.onClose}
          mapName={defaultProps.mapName}
          mapStyleName={defaultProps.mapStyleName}
          mapScope={defaultProps.mapScope}
          layers={defaultProps.layers}
          plots={defaultProps.plots}
          municipalities={defaultProps.municipalities}
          isUserLoggedInAndHasRole={defaultProps.isUserLoggedInAndHasRole}
        />
      </ApiServiceContext.Provider>,
    );

    expect(screen.getByText('Loading...').tagName).toBe('OUTPUT');
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('displays error state when data fetching fails', () => {
    const errorMessage = 'Failed to fetch data';
    jest.spyOn(useMapSummaryDataModule, 'useMapSummaryData').mockReturnValue({
      isLoading: false,
      error: new Error(errorMessage),
      dataLayersData: [],
      layersData: [],
      plotsData: [],
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapSummary
          open={defaultProps.open}
          onClose={defaultProps.onClose}
          mapName={defaultProps.mapName}
          mapStyleName={defaultProps.mapStyleName}
          mapScope={defaultProps.mapScope}
          layers={defaultProps.layers}
          plots={defaultProps.plots}
          municipalities={defaultProps.municipalities}
          isUserLoggedInAndHasRole={defaultProps.isUserLoggedInAndHasRole}
        />
      </ApiServiceContext.Provider>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(`Error: ${errorMessage}`)).toBeInTheDocument();
  });

  it('displays content when data is loaded successfully', () => {
    jest.spyOn(useMapSummaryDataModule, 'useMapSummaryData').mockReturnValue({
      isLoading: false,
      error: null,
      dataLayersData: [
        {
          id: 'layer-1',
          name: 'Layer 1',
          owner: 'owner-1',
          dataSource: { id: 'ds-1', name: 'DataSource 1' },
          type: 'BASE' as const,
          configuration: {},
        },
      ],
      layersData: [],
      plotsData: [],
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapSummary
          open={defaultProps.open}
          onClose={defaultProps.onClose}
          mapName={defaultProps.mapName}
          mapStyleName={defaultProps.mapStyleName}
          mapScope={defaultProps.mapScope}
          layers={defaultProps.layers}
          plots={defaultProps.plots}
          municipalities={defaultProps.municipalities}
          isUserLoggedInAndHasRole={defaultProps.isUserLoggedInAndHasRole}
        />
      </ApiServiceContext.Provider>,
    );

    expect(screen.getByRole('heading', { name: 'Map: Test Map' })).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', () => {
    jest.spyOn(useMapSummaryDataModule, 'useMapSummaryData').mockReturnValue({
      isLoading: false,
      error: null,
      dataLayersData: [],
      layersData: [],
      plotsData: [],
    });

    const onCloseMock = jest.fn();

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapSummary
          open={defaultProps.open}
          onClose={onCloseMock}
          mapName={defaultProps.mapName}
          mapStyleName={defaultProps.mapStyleName}
          mapScope={defaultProps.mapScope}
          layers={defaultProps.layers}
          plots={defaultProps.plots}
          municipalities={defaultProps.municipalities}
          isUserLoggedInAndHasRole={defaultProps.isUserLoggedInAndHasRole}
        />
      </ApiServiceContext.Provider>,
    );

    const closeButton = screen.getByLabelText('close');
    closeButton.click();

    expect(onCloseMock).toHaveBeenCalledTimes(1);
  });

  it('passes correct props to useMapSummaryData hook', () => {
    const mockUseMapSummaryData = jest
      .spyOn(useMapSummaryDataModule, 'useMapSummaryData')
      .mockReturnValue({
        isLoading: false,
        error: null,
        dataLayersData: [],
        layersData: [],
        plotsData: [],
      });

    const layers: MapLayer[] = [
      {
        id: 'layer-1',
        configuration: {
          key: 'layer-key',
          name: 'Layer Name',
          color: '#000000',
          visibility: true,
          type: 'raster',
          opacity: 1,
          beforeKey: null,
          interactive: false,
          height: 0,
          unit: 'm',
        },
      },
    ];
    const plots: MapPlot[] = [
      {
        id: 'plot-1',
        configuration: { name: 'Plot', key: 'plot-key', visibility: true, dataLayerId: 'dl-1' },
      },
    ];

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapSummary
          open={defaultProps.open}
          onClose={defaultProps.onClose}
          mapName={defaultProps.mapName}
          mapStyleName="base-style-1"
          mapScope={defaultProps.mapScope}
          layers={layers}
          plots={plots}
          municipalities={defaultProps.municipalities}
          isUserLoggedInAndHasRole={defaultProps.isUserLoggedInAndHasRole}
        />
      </ApiServiceContext.Provider>,
    );

    expect(mockUseMapSummaryData).toHaveBeenCalledWith(
      true,
      mockApiService,
      defaultProps.municipalities,
      layers,
      plots,
      true,
      undefined,
    );
  });

  it('handles optional props correctly', () => {
    const mockUseMapSummaryData = jest
      .spyOn(useMapSummaryDataModule, 'useMapSummaryData')
      .mockReturnValue({
        isLoading: false,
        error: null,
        dataLayersData: [],
        layersData: [],
        plotsData: [],
      });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapSummary
          open={defaultProps.open}
          onClose={defaultProps.onClose}
          mapName={defaultProps.mapName}
          layers={defaultProps.layers}
          plots={defaultProps.plots}
          municipalities={defaultProps.municipalities}
          isUserLoggedInAndHasRole={defaultProps.isUserLoggedInAndHasRole}
        />
      </ApiServiceContext.Provider>,
    );

    expect(mockUseMapSummaryData).toHaveBeenCalledWith(
      true,
      mockApiService,
      defaultProps.municipalities,
      [],
      [],
      true,
      undefined,
    );
  });

  it('passes translation function to dialog', () => {
    jest.spyOn(useMapSummaryDataModule, 'useMapSummaryData').mockReturnValue({
      isLoading: false,
      error: null,
      dataLayersData: [],
      layersData: [],
      plotsData: [],
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapSummary
          open={defaultProps.open}
          onClose={defaultProps.onClose}
          mapName={defaultProps.mapName}
          mapStyleName={defaultProps.mapStyleName}
          mapScope={defaultProps.mapScope}
          layers={defaultProps.layers}
          plots={defaultProps.plots}
          municipalities={defaultProps.municipalities}
          isUserLoggedInAndHasRole={defaultProps.isUserLoggedInAndHasRole}
        />
      </ApiServiceContext.Provider>,
    );

    expect(screen.getByText('maps.summary')).toBeInTheDocument();
  });

  it('passes all data to MapSummaryContent component', () => {
    const mockData = {
      isLoading: false,
      error: null,
      dataLayersData: [
        {
          id: 'dl-1',
          name: 'DataLayer 1',
          owner: 'owner-1',
          dataSource: { id: 'ds-1', name: 'DataSource 1' },
          type: 'BASE' as const,
          configuration: {},
        },
      ],
      layersData: [
        {
          id: 'layer-1',
          dataLayerName: 'Layer Name',
          configuration: {
            key: 'layer-key',
            name: 'Layer Name',
            color: '#000000',
            visibility: true,
            type: 'raster' as const,
            opacity: 1,
            beforeKey: null,
            interactive: false,
            height: 0,
            unit: 'm',
          },
        },
      ],
      plotsData: [
        {
          id: 'plot-1',
          name: 'Plot 1',
          associationType: 'ELEMENT' as const,
          plotType: 'BAR_DIAGRAM' as const,
          configuration: {},
          dataLayerName: 'DataLayer 1',
        },
      ],
    };

    jest.spyOn(useMapSummaryDataModule, 'useMapSummaryData').mockReturnValue(mockData);

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapSummary
          open={defaultProps.open}
          onClose={defaultProps.onClose}
          mapName={defaultProps.mapName}
          mapStyleName={defaultProps.mapStyleName}
          mapScope={defaultProps.mapScope}
          layers={defaultProps.layers}
          plots={defaultProps.plots}
          municipalities={defaultProps.municipalities}
          isUserLoggedInAndHasRole={defaultProps.isUserLoggedInAndHasRole}
        />
      </ApiServiceContext.Provider>,
    );

    expect(screen.getByRole('heading', { name: 'Map: Test Map' })).toBeInTheDocument();
  });
});

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { FirstPersonController } from '../../../../src/components/FirstPersonView/FirstPersonController';
import type { LayerConfig, MapSource } from '../../../../src/components/Maps/maps.interfaces';
import type { GeographicalBoundary } from '../../../../src/models/municipalities.model';

jest.mock('../../../../src/components/FirstPersonView/FirstPersonView', () => ({
  FirstPersonView: jest.fn(() => <div data-testid="first-person-view">FirstPersonView Mock</div>),
}));

jest.mock('../../../../src/components/FirstPersonView/XRButton.tsx', () => ({
  XRButton: jest.fn(({ onClick, sessionMode }) => (
    <button data-testid="xr-button" data-session-mode={sessionMode} onClick={onClick}>
      Enter {sessionMode === 'immersive-ar' ? 'AR' : 'VR'}
    </button>
  )),
}));

describe('FirstPersonController', () => {
  const mockGeographicalBoundary: GeographicalBoundary = {
    minLatitude: 0,
    minLongitude: 0,
    maxLatitude: 10,
    maxLongitude: 10,
  };

  const mockLayers: LayerConfig[] = [
    {
      id: 'test-source',
      rhfId: 'test-layer-rhf',
      configuration: {
        type: 'fill-extrusion',
        height: 'height',
        color: '#ff0000',
        unit: 'M',
        source: 'test-source',
      },
    },
  ];

  const mockSources: MapSource[] = [
    {
      id: 'test-source',
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [5, 5],
                  [6, 5],
                  [6, 6],
                  [5, 6],
                  [5, 5],
                ],
              ],
            },
            properties: {
              name: 'Building 1',
              height: 10,
            },
          },
        ],
      },
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();

    Object.defineProperty(global.navigator, 'xr', {
      value: {
        isSessionSupported: jest.fn(async (mode: string) => mode === 'immersive-vr'),
      },
      configurable: true,
    });

    Object.defineProperty(window, 'location', {
      value: { search: '' },
      writable: true,
      configurable: true,
    });
    window.localStorage.clear();

    global.fetch = jest.fn(() =>
      Promise.reject(new Error('Fetch not mocked for this test')),
    ) as jest.Mock;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should render FirstPersonView when geo data is available from processed layers', async () => {
    const onError = jest.fn();

    render(
      <FirstPersonController
        layers={mockLayers}
        sources={mockSources}
        onError={onError}
        combineBoundary={mockGeographicalBoundary}
      />,
    );

    await waitFor(
      () => {
        expect(screen.getByTestId('first-person-view')).toBeInTheDocument();
      },
      { timeout: 1000 },
    );

    expect(screen.queryByTestId('first-person-no-data')).not.toBeInTheDocument();
    expect(onError).not.toHaveBeenCalled();
  });

  it('should pass correct props to FirstPersonView when data is loaded', async () => {
    const { FirstPersonView: FirstPersonViewMock } = jest.requireMock(
      '../../../../src/components/FirstPersonView/FirstPersonView',
    );
    const onError = jest.fn();
    const onFeatureClick = jest.fn();

    render(
      <FirstPersonController
        layers={mockLayers}
        sources={mockSources}
        onError={onError}
        onFeatureClick={onFeatureClick}
        combineBoundary={mockGeographicalBoundary}
      />,
    );

    await waitFor(
      () => {
        expect(FirstPersonViewMock).toHaveBeenCalled();
      },
      { timeout: 1000 },
    );

    const lastCall = FirstPersonViewMock.mock.calls[FirstPersonViewMock.mock.calls.length - 1];
    const props = lastCall[0];

    expect(props.width).toBe('100%');
    expect(props.height).toBe('100%');
    expect(props.antialias).toBe(true);
    expect(props.geoData).toBeDefined();
    expect(props.geoData.type).toBe('FeatureCollection');
    expect(props.geoData.features.length).toBeGreaterThan(0);
    expect(props.xrSessionMode).toMatch(/^immersive-(vr|ar)$/);
  });

  it('should render XR button when XR is supported and data is available', async () => {
    const onError = jest.fn();

    render(
      <FirstPersonController
        layers={mockLayers}
        sources={mockSources}
        onError={onError}
        combineBoundary={mockGeographicalBoundary}
      />,
    );

    await waitFor(
      () => {
        expect(screen.getByTestId('xr-button')).toBeInTheDocument();
      },
      { timeout: 1000 },
    );
  });

  it('should not render no-data message when data is available', async () => {
    const onError = jest.fn();

    render(
      <FirstPersonController
        layers={mockLayers}
        sources={mockSources}
        onError={onError}
        combineBoundary={mockGeographicalBoundary}
      />,
    );

    await waitFor(
      () => {
        expect(screen.getByTestId('first-person-view')).toBeInTheDocument();
      },
      { timeout: 1000 },
    );

    expect(screen.queryByTestId('first-person-no-data')).not.toBeInTheDocument();
    expect(screen.queryByText(/No data to render in First Person View/i)).not.toBeInTheDocument();
  });

  it('should handle GeoJSON data with nested data.data structure from fetchLocalGeoData', async () => {
    // Mock fetch to return data with nested data.data structure
    const mockNestedResponse = {
      data: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [5.5, 5.5],
            },
            properties: {
              name: 'Local Point',
              height: 15,
            },
          },
        ],
      },
    };

    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: async () => mockNestedResponse,
      } as Response),
    );

    const onError = jest.fn();

    // Use empty layers/sources to force fetchLocalGeoData to be called
    render(
      <FirstPersonController
        layers={[]}
        sources={[]}
        onError={onError}
        combineBoundary={mockGeographicalBoundary}
      />,
    );

    await waitFor(
      () => {
        expect(global.fetch).toHaveBeenCalledWith('/XR/data/geojson/geoLayer.geojson');
      },
      { timeout: 1000 },
    );

    await waitFor(
      () => {
        expect(screen.getByTestId('first-person-view')).toBeInTheDocument();
      },
      { timeout: 1000 },
    );

    expect(onError).not.toHaveBeenCalled();
  });

  it('should call toggleXRSession when XR button is clicked', async () => {
    const mockToggleXRSession = jest.fn().mockResolvedValue(undefined);
    const mockInitXR = jest.fn().mockResolvedValue(undefined);

    const { FirstPersonView: FirstPersonViewMock } = jest.requireMock(
      '../../../../src/components/FirstPersonView/FirstPersonView',
    );

    FirstPersonViewMock.mockImplementation(({ ref }: { ref: React.Ref<unknown> }) => {
      if (typeof ref === 'object' && ref !== null && 'current' in ref) {
        const refObj = ref as React.MutableRefObject<unknown>;
        refObj.current = {
          toggleXRSession: mockToggleXRSession,
          initXR: mockInitXR,
        };
      }
      return <div data-testid="first-person-view">FirstPersonView Mock</div>;
    });

    const onError = jest.fn();

    render(
      <FirstPersonController
        layers={mockLayers}
        sources={mockSources}
        onError={onError}
        combineBoundary={mockGeographicalBoundary}
      />,
    );

    await waitFor(
      () => {
        expect(screen.getByTestId('xr-button')).toBeInTheDocument();
      },
      { timeout: 1000 },
    );

    const xrButton = screen.getByTestId('xr-button');
    xrButton.click();

    await waitFor(
      () => {
        expect(mockInitXR).toHaveBeenCalled();
        expect(mockToggleXRSession).toHaveBeenCalled();
      },
      { timeout: 1000 },
    );

    expect(onError).not.toHaveBeenCalled();
  });
});

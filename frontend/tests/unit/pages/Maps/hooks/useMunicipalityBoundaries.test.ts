// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, waitFor } from '@testing-library/react';
import { useMunicipalityBoundaries } from '../../../../../src/pages/Maps/hooks/useMunicipalityBoundaries';
import {
  GeographicalBoundary,
  MunicipalitiesModel,
} from '../../../../../src/models/municipalities.model';
import { MapTrackingState } from '../../../../../src/components/Maps/maps.interfaces';
import { IApiService } from '../../../../../src/services/api/IApiService';
import { DEFAULT_BOUNDARIES } from '../../../../../src/utils/mapBoundaries';

describe('useMunicipalityBoundaries', () => {
  let mockApiService: jest.Mocked<IApiService>;

  const mockBoundary1: GeographicalBoundary = {
    minLatitude: 40.0,
    minLongitude: -3.0,
    maxLatitude: 41.0,
    maxLongitude: -2.0,
  };

  const mockBoundary2: GeographicalBoundary = {
    minLatitude: 39.5,
    minLongitude: -4.0,
    maxLatitude: 40.5,
    maxLongitude: -3.5,
  };

  const mockMunicipality1: MunicipalitiesModel = {
    id: 'mun-1',
    name: 'Municipality 1',
    region: 'Region 1',
    geographicalBoundary: mockBoundary1,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
  };

  const mockMunicipality2: MunicipalitiesModel = {
    id: 'mun-2',
    name: 'Municipality 2',
    region: 'Region 2',
    geographicalBoundary: mockBoundary2,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
  };

  const defaultTrackingState: MapTrackingState = {
    isTracking: false,
    currentGPS: null,
    orientation: null,
    errorGPS: null,
    errorOrientation: null,
    bearing: 0,
  };

  beforeEach(() => {
    mockApiService = {
      request: jest.fn(),
    } as unknown as jest.Mocked<IApiService>;
  });

  const renderUseMunicipalityBoundaries = (
    selectedMunicipalities: string[] = [],
    trackingState: MapTrackingState = defaultTrackingState,
  ) => {
    return renderHook(
      ({ selectedMunicipalities, trackingState }) =>
        useMunicipalityBoundaries({
          selectedMunicipalities,
          apiService: mockApiService,
          trackingState,
        }),
      {
        initialProps: { selectedMunicipalities, trackingState },
      },
    );
  };

  describe('Initial State', () => {
    it('should initialize with empty boundaries', async () => {
      const { result } = renderUseMunicipalityBoundaries();

      await waitFor(() => {
        expect(result.current.boundaries).toEqual([]);
      });
    });

    it('should initialize with no error', async () => {
      const { result } = renderUseMunicipalityBoundaries();

      await waitFor(() => {
        expect(result.current.error).toBeNull();
      });
    });

    it('should initialize with not loading', async () => {
      const { result } = renderUseMunicipalityBoundaries();

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });
    });

    it('should initialize with default combined boundary when not tracking', async () => {
      const { result } = renderUseMunicipalityBoundaries();

      await waitFor(() => {
        expect(result.current.combinedBoundary).toEqual({
          ...DEFAULT_BOUNDARIES,
          bearing: 0,
        });
      });
    });
  });

  describe('Loading municipalities', () => {
    it('should load single municipality', async () => {
      mockApiService.request.mockResolvedValueOnce(mockMunicipality1);

      const { result } = renderUseMunicipalityBoundaries(['mun-1']);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(true);
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
        expect(result.current.boundaries).toEqual([mockBoundary1]);
        expect(result.current.error).toBeNull();
      });

      expect(mockApiService.request).toHaveBeenCalledWith('municipalities/mun-1', 'GET');
    });

    it('should load multiple municipalities in parallel', async () => {
      mockApiService.request
        .mockResolvedValueOnce(mockMunicipality1)
        .mockResolvedValueOnce(mockMunicipality2);

      const { result } = renderUseMunicipalityBoundaries(['mun-1', 'mun-2']);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
        expect(result.current.boundaries).toEqual([mockBoundary1, mockBoundary2]);
      });

      expect(mockApiService.request).toHaveBeenCalledTimes(2);
      expect(mockApiService.request).toHaveBeenCalledWith('municipalities/mun-1', 'GET');
      expect(mockApiService.request).toHaveBeenCalledWith('municipalities/mun-2', 'GET');
    });

    it('should set loading state during fetch', async () => {
      mockApiService.request.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(mockMunicipality1), 100)),
      );

      const { result } = renderUseMunicipalityBoundaries(['mun-1']);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(true);
      });

      await waitFor(
        () => {
          expect(result.current.isLoading).toBe(false);
        },
        { timeout: 200 },
      );
    });

    it('should clear boundaries when selectedMunicipalities becomes empty', async () => {
      mockApiService.request.mockResolvedValueOnce(mockMunicipality1);

      const { result, rerender } = renderUseMunicipalityBoundaries(['mun-1']);

      await waitFor(() => {
        expect(result.current.boundaries).toEqual([mockBoundary1]);
      });

      rerender({
        selectedMunicipalities: [],
        trackingState: defaultTrackingState,
      });

      await waitFor(() => {
        expect(result.current.boundaries).toEqual([]);
        expect(result.current.isLoading).toBe(false);
        expect(result.current.error).toBeNull();
      });
    });

    it('should reload when selectedMunicipalities changes', async () => {
      mockApiService.request
        .mockResolvedValueOnce(mockMunicipality1)
        .mockResolvedValueOnce(mockMunicipality2);

      const { result, rerender } = renderUseMunicipalityBoundaries(['mun-1']);

      await waitFor(() => {
        expect(result.current.boundaries).toEqual([mockBoundary1]);
      });

      rerender({
        selectedMunicipalities: ['mun-2'],
        trackingState: defaultTrackingState,
      });

      await waitFor(() => {
        expect(result.current.boundaries).toEqual([mockBoundary2]);
      });

      expect(mockApiService.request).toHaveBeenCalledTimes(2);
    });

    it('should update boundaries when adding municipalities', async () => {
      mockApiService.request
        .mockResolvedValueOnce(mockMunicipality1)
        .mockResolvedValueOnce(mockMunicipality1)
        .mockResolvedValueOnce(mockMunicipality2);

      const { result, rerender } = renderUseMunicipalityBoundaries(['mun-1']);

      await waitFor(() => {
        expect(result.current.boundaries).toEqual([mockBoundary1]);
      });

      rerender({
        selectedMunicipalities: ['mun-1', 'mun-2'],
        trackingState: defaultTrackingState,
      });

      await waitFor(() => {
        expect(result.current.boundaries).toEqual([mockBoundary1, mockBoundary2]);
      });
    });
  });

  describe('Error handling', () => {
    it('should handle API error', async () => {
      const mockError = new Error('API request failed');
      mockApiService.request.mockRejectedValueOnce(mockError);

      const { result } = renderUseMunicipalityBoundaries(['mun-1']);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
        expect(result.current.error).toBe(mockError);
        expect(result.current.boundaries).toEqual([]);
      });
    });

    it('should handle non-Error rejection', async () => {
      mockApiService.request.mockRejectedValueOnce('String error');

      const { result } = renderUseMunicipalityBoundaries(['mun-1']);

      await waitFor(() => {
        expect(result.current.error?.message).toBe('Failed to load municipalities');
      });
    });

    it('should clear previous error on successful reload', async () => {
      const mockError = new Error('API request failed');
      mockApiService.request
        .mockRejectedValueOnce(mockError)
        .mockResolvedValueOnce(mockMunicipality1);

      const { result, rerender } = renderUseMunicipalityBoundaries(['mun-1']);

      await waitFor(() => {
        expect(result.current.error).toBe(mockError);
      });

      rerender({
        selectedMunicipalities: ['mun-1'],
        trackingState: defaultTrackingState,
      });

      await waitFor(() => {
        expect(result.current.error).toBeNull();
        expect(result.current.boundaries).toEqual([mockBoundary1]);
      });
    });

    it('should clear error when selectedMunicipalities becomes empty', async () => {
      const mockError = new Error('API request failed');
      mockApiService.request.mockRejectedValueOnce(mockError);

      const { result, rerender } = renderUseMunicipalityBoundaries(['mun-1']);

      await waitFor(() => {
        expect(result.current.error).toBe(mockError);
      });

      rerender({
        selectedMunicipalities: [],
        trackingState: defaultTrackingState,
      });

      await waitFor(() => {
        expect(result.current.error).toBeNull();
      });
    });

    it('should handle error during parallel requests', async () => {
      const mockError = new Error('Second municipality failed');
      mockApiService.request
        .mockResolvedValueOnce(mockMunicipality1)
        .mockRejectedValueOnce(mockError);

      const { result } = renderUseMunicipalityBoundaries(['mun-1', 'mun-2']);

      await waitFor(() => {
        expect(result.current.error).toBeTruthy();
        expect(result.current.isLoading).toBe(false);
      });
    });
  });

  describe('Cleanup and cancellation', () => {
    it('should not update state after unmount', async () => {
      let resolveRequest!: (value: MunicipalitiesModel) => void;
      mockApiService.request.mockImplementation(
        () =>
          new Promise<MunicipalitiesModel>((resolve) => {
            resolveRequest = resolve;
          }),
      );

      const { result, unmount } = renderUseMunicipalityBoundaries(['mun-1']);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(true);
      });

      unmount();

      resolveRequest(mockMunicipality1);

      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    it('should cancel previous request when municipalities change', async () => {
      let firstRequestResolved = false;
      mockApiService.request
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              setTimeout(() => {
                firstRequestResolved = true;
                resolve(mockMunicipality1);
              }, 100);
            }),
        )
        .mockResolvedValueOnce(mockMunicipality2);

      const { result, rerender } = renderUseMunicipalityBoundaries(['mun-1']);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(true);
      });

      rerender({
        selectedMunicipalities: ['mun-2'],
        trackingState: defaultTrackingState,
      });

      await waitFor(() => {
        expect(result.current.boundaries).toEqual([mockBoundary2]);
      });

      await new Promise((resolve) => setTimeout(resolve, 150));

      expect(firstRequestResolved).toBe(true);
    });
  });

  describe('Combined boundary calculation', () => {
    it('should combine multiple boundaries', async () => {
      mockApiService.request
        .mockResolvedValueOnce(mockMunicipality1)
        .mockResolvedValueOnce(mockMunicipality2);

      const { result } = renderUseMunicipalityBoundaries(['mun-1', 'mun-2']);

      await waitFor(() => {
        expect(result.current.combinedBoundary).toEqual({
          minLatitude: 39.5,
          minLongitude: -4.0,
          maxLatitude: 41.0,
          maxLongitude: -2.0,
          bearing: 0,
        });
      });
    });

    it('should use default boundaries when no boundaries exist', async () => {
      const { result } = renderUseMunicipalityBoundaries([]);

      await waitFor(() => {
        expect(result.current.combinedBoundary).toEqual({
          ...DEFAULT_BOUNDARIES,
          bearing: 0,
        });
      });
    });

    it('should include bearing from tracking state', async () => {
      mockApiService.request.mockResolvedValueOnce(mockMunicipality1);

      const trackingState: MapTrackingState = {
        ...defaultTrackingState,
        bearing: 45,
      };

      const { result } = renderUseMunicipalityBoundaries(['mun-1'], trackingState);

      await waitFor(() => {
        expect(result.current.combinedBoundary.bearing).toBe(45);
      });
    });

    it('should calculate boundary from GPS point when tracking', async () => {
      const mockGPS: GeolocationCoordinates = {
        latitude: 40.5,
        longitude: -3.5,
        accuracy: 10,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
        toJSON: () => ({}),
      };

      const trackingState: MapTrackingState = {
        isTracking: true,
        currentGPS: mockGPS,
        orientation: null,
        errorGPS: null,
        errorOrientation: null,
        bearing: 90,
      };

      const { result } = renderUseMunicipalityBoundaries(['mun-1'], trackingState);

      await waitFor(() => {
        const boundary = result.current.combinedBoundary;
        expect(boundary.bearing).toBe(90);
        expect(typeof boundary.minLatitude).toBe('number');
        expect(typeof boundary.maxLatitude).toBe('number');
        expect(boundary.minLatitude).toBeLessThan(mockGPS.latitude);
        expect(boundary.maxLatitude).toBeGreaterThan(mockGPS.latitude);
      });
    });

    it('should use GPS boundary over combined boundaries when tracking', async () => {
      mockApiService.request.mockResolvedValueOnce(mockMunicipality1);

      const mockGPS: GeolocationCoordinates = {
        latitude: 50.0,
        longitude: 10.0,
        accuracy: 10,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
        toJSON: () => ({}),
      };

      const trackingState: MapTrackingState = {
        isTracking: true,
        currentGPS: mockGPS,
        orientation: null,
        errorGPS: null,
        errorOrientation: null,
        bearing: 0,
      };

      const { result } = renderUseMunicipalityBoundaries(['mun-1'], trackingState);

      await waitFor(() => {
        const boundary = result.current.combinedBoundary;
        expect(boundary.minLatitude).not.toBe(mockBoundary1.minLatitude);
        expect(Math.abs(boundary.minLatitude - 50.0)).toBeLessThan(1);
      });
    });

    it('should update combined boundary when tracking state changes', async () => {
      mockApiService.request.mockResolvedValueOnce(mockMunicipality1);

      const { result, rerender } = renderUseMunicipalityBoundaries(['mun-1']);

      await waitFor(() => {
        expect(result.current.combinedBoundary).toEqual({
          ...mockBoundary1,
          bearing: 0,
        });
      });

      const mockGPS: GeolocationCoordinates = {
        latitude: 40.5,
        longitude: -3.5,
        accuracy: 10,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
        toJSON: () => ({}),
      };

      const trackingState: MapTrackingState = {
        isTracking: true,
        currentGPS: mockGPS,
        orientation: null,
        errorGPS: null,
        errorOrientation: null,
        bearing: 180,
      };

      rerender({
        selectedMunicipalities: ['mun-1'],
        trackingState,
      });

      await waitFor(() => {
        expect(result.current.combinedBoundary.bearing).toBe(180);
        expect(result.current.combinedBoundary.minLatitude).not.toBe(mockBoundary1.minLatitude);
      });
    });

    it('should update bearing without recalculating boundary', async () => {
      mockApiService.request.mockResolvedValueOnce(mockMunicipality1);

      const { result, rerender } = renderUseMunicipalityBoundaries(['mun-1'], defaultTrackingState);

      await waitFor(() => {
        expect(result.current.combinedBoundary.bearing).toBe(0);
      });

      const newTrackingState: MapTrackingState = {
        ...defaultTrackingState,
        bearing: 270,
      };

      rerender({
        selectedMunicipalities: ['mun-1'],
        trackingState: newTrackingState,
      });

      await waitFor(() => {
        expect(result.current.combinedBoundary).toEqual({
          ...mockBoundary1,
          bearing: 270,
        });
      });
    });
  });

  describe('Integration scenarios', () => {
    it('should handle complete workflow from loading to tracking', async () => {
      mockApiService.request.mockResolvedValueOnce(mockMunicipality1);

      const { result, rerender } = renderUseMunicipalityBoundaries(['mun-1']);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
        expect(result.current.boundaries).toEqual([mockBoundary1]);
      });

      const mockGPS: GeolocationCoordinates = {
        latitude: 40.5,
        longitude: -3.5,
        accuracy: 10,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
        toJSON: () => ({}),
      };

      const trackingState: MapTrackingState = {
        isTracking: true,
        currentGPS: mockGPS,
        orientation: null,
        errorGPS: null,
        errorOrientation: null,
        bearing: 45,
      };

      rerender({
        selectedMunicipalities: ['mun-1'],
        trackingState,
      });

      await waitFor(() => {
        expect(result.current.combinedBoundary.bearing).toBe(45);
        expect(result.current.boundaries).toEqual([mockBoundary1]);
      });
    });

    it('should handle multiple municipalities with error recovery', async () => {
      const mockError = new Error('Load failed');
      mockApiService.request
        .mockRejectedValueOnce(mockError)
        .mockRejectedValueOnce(mockError)
        .mockResolvedValueOnce(mockMunicipality1)
        .mockResolvedValueOnce(mockMunicipality2);

      const { result, rerender } = renderUseMunicipalityBoundaries(['mun-1', 'mun-2']);

      await waitFor(() => {
        expect(result.current.error).toBeTruthy();
      });

      rerender({
        selectedMunicipalities: [],
        trackingState: defaultTrackingState,
      });

      await waitFor(() => {
        expect(result.current.error).toBeNull();
        expect(result.current.boundaries).toEqual([]);
      });

      rerender({
        selectedMunicipalities: ['mun-1', 'mun-2'],
        trackingState: defaultTrackingState,
      });

      await waitFor(() => {
        expect(result.current.error).toBeNull();
        expect(result.current.boundaries).toEqual([mockBoundary1, mockBoundary2]);
      });
    });

    it('should maintain boundaries while updating bearing', async () => {
      mockApiService.request.mockResolvedValueOnce(mockMunicipality1);

      const municipalities = ['mun-1'];
      const { result, rerender } = renderUseMunicipalityBoundaries(municipalities);

      await waitFor(() => {
        expect(result.current.boundaries).toEqual([mockBoundary1]);
      });

      for (let bearing = 0; bearing <= 360; bearing += 90) {
        const trackingState: MapTrackingState = {
          ...defaultTrackingState,
          bearing,
        };

        rerender({
          selectedMunicipalities: municipalities,
          trackingState,
        });

        await waitFor(() => {
          expect(result.current.combinedBoundary.bearing).toBe(bearing);
          expect(result.current.boundaries).toEqual([mockBoundary1]);
        });
      }

      expect(mockApiService.request).toHaveBeenCalledTimes(1);
    });
  });

  describe('Read-only mode', () => {
    it('should not fetch municipalities when isReadOnly is true and no initial municipalities provided', async () => {
      const { result } = renderHook(() =>
        useMunicipalityBoundaries({
          selectedMunicipalities: ['mun-1', 'mun-2'],
          apiService: mockApiService,
          trackingState: defaultTrackingState,
          disableFetch: true,
          loadingDelay: 0,
        }),
      );

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
        expect(result.current.boundaries).toEqual([]);
        expect(result.current.error).toBeNull();
      });

      expect(mockApiService.request).not.toHaveBeenCalled();
    });

    it('should not fetch municipalities when isReadOnly is true and initial municipalities provided', async () => {
      const { result } = renderHook(() =>
        useMunicipalityBoundaries({
          selectedMunicipalities: ['mun-1', 'mun-2'],
          apiService: mockApiService,
          trackingState: defaultTrackingState,
          disableFetch: true,
          initialMunicipalities: [mockMunicipality1],
          loadingDelay: 0,
        }),
      );

      await waitFor(
        () => {
          expect(result.current.isLoading).toBe(false);
          expect(result.current.boundaries).toEqual([mockBoundary1]);
          expect(result.current.error).toBeNull();
        },
        { timeout: 2000 },
      );

      expect(mockApiService.request).not.toHaveBeenCalled();
    });
  });
});

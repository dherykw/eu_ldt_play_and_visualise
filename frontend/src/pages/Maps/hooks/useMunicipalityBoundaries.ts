// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { useState, useEffect, useMemo } from 'react';
import { GeographicalBoundary, MunicipalitiesModel } from '../../../models/municipalities.model';
import { MapTrackingState } from '../../../components/Maps/maps.interfaces';
import { IApiService } from '../../../services/api/IApiService';
import { calculateBoundaryFromPoint, combineBoundaries } from '../../../utils/mapBoundaries';

interface UseMunicipalityBoundariesParams {
  selectedMunicipalities: string[];
  apiService: IApiService;
  trackingState: MapTrackingState;
  disableFetch?: boolean;
  initialMunicipalities?: MunicipalitiesModel[];
  loadingDelay?: number;
}

interface UseMunicipalityBoundariesReturn {
  boundaries: GeographicalBoundary[];
  combinedBoundary: GeographicalBoundary & { bearing: number };
  isLoading: boolean;
  error: Error | null;
}

export function useMunicipalityBoundaries({
  selectedMunicipalities,
  apiService,
  trackingState,
  disableFetch = false,
  initialMunicipalities,
  loadingDelay = 1000,
}: UseMunicipalityBoundariesParams): UseMunicipalityBoundariesReturn {
  const [boundaries, setBoundaries] = useState<GeographicalBoundary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const initialBoundaries = useMemo(
    () => initialMunicipalities?.map((m) => m.geographicalBoundary) ?? [],
    [initialMunicipalities],
  );

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (selectedMunicipalities.length === 0) {
        setBoundaries([]);
        setIsLoading(false);
        setError(null);
        return;
      }

      if (disableFetch) {
        if (initialBoundaries.length > 0) {
          setIsLoading(true);
          await new Promise((resolve) => setTimeout(resolve, loadingDelay));

          if (!cancelled) {
            setBoundaries(initialBoundaries);
            setIsLoading(false);
          }
        } else {
          setIsLoading(false);
        }
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const items = await Promise.all(
          selectedMunicipalities.map((id) =>
            apiService.request<MunicipalitiesModel>(`municipalities/${id}`, 'GET'),
          ),
        );

        const geoms = items.map((m) => m.geographicalBoundary);

        if (!cancelled) {
          setBoundaries(geoms);
          setIsLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error('Failed to load municipalities'));
          setIsLoading(false);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [selectedMunicipalities, apiService, disableFetch, initialBoundaries]);

  const combinedBoundary = useMemo(() => {
    const baseBoundary =
      trackingState.isTracking && trackingState.currentGPS
        ? calculateBoundaryFromPoint(trackingState.currentGPS, 0.25)
        : combineBoundaries(boundaries ?? []);

    return {
      ...baseBoundary,
      bearing: trackingState.bearing,
    };
  }, [trackingState, boundaries]);

  return {
    boundaries,
    combinedBoundary,
    isLoading,
    error,
  };
}

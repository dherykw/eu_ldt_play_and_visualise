// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 */
export interface MunicipalityResponse {
  id: string;
  name: string;
  region: string;
  geographicalBoundary: {
    minLatitude: number;
    minLongitude: number;
    maxLatitude: number;
    maxLongitude: number;
  };
}

export interface MunicipalityTechnicianResponse {
  id: string;
  name: string;
  geographicalBoundary: {
    minLatitude: number;
    minLongitude: number;
    maxLatitude: number;
    maxLongitude: number;
  };
}

export function toMunicipalityResponse(
  municipality: any
): MunicipalityResponse {
  return {
    id: municipality.dataValues.id,
    name: municipality.dataValues.name,
    region: municipality.dataValues.region,
    geographicalBoundary: {
      minLatitude: municipality.dataValues.minLatitude,
      minLongitude: municipality.dataValues.minLongitude,
      maxLatitude: municipality.dataValues.maxLatitude,
      maxLongitude: municipality.dataValues.maxLongitude,
    },
  };
}

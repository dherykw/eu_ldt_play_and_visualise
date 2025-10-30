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
  dataSources: any;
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
  const dataSources = municipality.dataValues.DataSources ?? [];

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
    dataSources: dataSources.map((ds: any) => {
      if (typeof ds === 'string') {
        return { id: ds };
      }
      if (ds.dataValues) {
        return { id: ds.dataValues.id, name: ds.dataValues.name };
      }
      return { id: ds.id, name: ds.name };
    }),
  };
}

export function toMunicipalityTechnicianResponse(
  municipality: any
): MunicipalityTechnicianResponse {
  return {
    id: municipality.dataValues.id,
    name: municipality.dataValues.name,
    geographicalBoundary: {
      minLatitude: municipality.dataValues.minLatitude,
      minLongitude: municipality.dataValues.minLongitude,
      maxLatitude: municipality.dataValues.maxLatitude,
      maxLongitude: municipality.dataValues.maxLongitude,
    },
  };
}

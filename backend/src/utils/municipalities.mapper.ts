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
    dataSources: municipality.dataValues.DataSources.map((ds: any) => ({
      id: ds.dataValues.id,
      name: ds.dataValues.name,
    })),
  };
}

export function toMunicipalityTechnicianResponse(
  municipality: any
): MunicipalityTechnicianResponse {
  return {
    id: municipality.dataValues.id,
    name: municipality.dataValues.name,
  };
}

export interface GeographicalBoundary {
  minLatitude: number;
  minLongitude: number;
  maxLatitude: number;
  maxLongitude: number;
}

export interface MunicipalitiesModel {
  id: string;
  name: string;
  region: string;
  geographicalBoundary: GeographicalBoundary;
  dataSources: { id: string; name: string }[]; // For display
  createdAt: string;
  updatedAt: string;
}

export interface MunicipalitiesForm {
  name: string;
  region: string;
  geographicalBoundary: GeographicalBoundary;
  dataSources: string[]; // For submission (array of UUIDs)
}

export interface MunicipalitiesFilters {
  name?: string;
}

export interface GeographicalBoundary {
  minLatitude: number;
  minLongitude: number;
  maxLatitude: number;
  maxLongitude: number;
}

export interface PlotsModel {
  id: string;
  name: string;
  region: string;
  geographicalBoundary: GeographicalBoundary;
  dataSources: { id: string; name: string }[]; // For display
  createdAt: string;
  updatedAt: string;
}

export interface PlotsForm {
  name: string;
  region: string;
  geographicalBoundary: GeographicalBoundary;
  dataSources: string[]; // For submission (array of UUIDs)
}

export interface PlotsFilters {
  name?: string;
}

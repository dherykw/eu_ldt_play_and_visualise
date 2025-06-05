import { RouteGenericInterface } from 'fastify';

export interface MunicipalityBody {
  name: string;
  region: string;
  geographicalBoundary: {
    minLatitude: number;
    minLongitude: number;
    maxLatitude: number;
    maxLongitude: number;
  };
  dataSources?: string[];
}

export interface MunicipalityParams {
  id: string;
}

export interface MunicipalityRoute extends RouteGenericInterface {
  Body: MunicipalityBody;
  Params: MunicipalityParams;
}

import { insertMunicipalityBBDD } from '@services/municipality.service';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';

export interface MunicipalityBody {
  name: string;
  region: string;
  minLatitude: number;
  minLongitude: number;
  maxLatitude: number;
  maxLongitude: number;
  dataSources?: string[];
}

export const insertMunicipality = async (
  request: FastifyRequest<{ Body: MunicipalityBody }>,
  reply: FastifyReply
): Promise<void> => {
  try {
    const {
      name,
      region,
      minLatitude,
      minLongitude,
      maxLatitude,
      maxLongitude,
      dataSources = [],
    } = request.body;

    if (
      !name ||
      !region ||
      !minLatitude ||
      !minLongitude ||
      !maxLatitude ||
      !maxLongitude ||
      !dataSources
    ) {
      return reply
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Mandatory information is missing' });
    }

    const municipalityData: MunicipalityBody = {
      name,
      region,
      minLatitude,
      minLongitude,
      maxLatitude,
      maxLongitude,
      dataSources,
    };

    const municipality = await insertMunicipalityBBDD(municipalityData);

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_CREATED).send({
      success: true,
      data: municipality,
    });
  } catch (error) {
    console.error('Error creating municipality:', error);
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error creating municipality',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

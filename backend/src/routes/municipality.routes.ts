import { insertMunicipality } from '@controllers/municipality.controller';
import { MunicipalitySchema } from '@schemas/municipality/municipality.schema';
import { FastifyInstance } from 'fastify';

export async function municipalitiesRoutes(server: FastifyInstance) {
  server.post(
    '/municipalities',
    { schema: MunicipalitySchema },
    insertMunicipality
  );
}

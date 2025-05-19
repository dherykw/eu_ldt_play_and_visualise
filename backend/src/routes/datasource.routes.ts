import { createDataSource, updateDataSource, listDataSources, getDataSourceById } from '../controllers/datasource.controller';
import { FastifyInstance } from 'fastify';
import { DataSourceSchema } from '@schemas/auth/datasource.schema';

export async function datasourceRoutes(server: FastifyInstance) {
    // Route to list all datasources with optional filtering
    server.get('/datasources', {
      schema: {
        querystring: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            municipalityId: { type: 'string' }
          }
        }
      }
    }, listDataSources);

    // Route to get a datasource by ID
    server.get('/datasources/:id', {
      schema: {
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string' }
          }
        }
      }
    }, getDataSourceById);

    // Route to create a new datasource
    server.post('/datasources', {
      schema: DataSourceSchema
    }, createDataSource);

    // Route to update an existing datasource
    server.put('/datasources/:id', {
      schema: {
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string' }
          }
        }
      }
    }, updateDataSource);
}
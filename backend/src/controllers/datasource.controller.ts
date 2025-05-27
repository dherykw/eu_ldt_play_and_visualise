import { FastifyReply, FastifyRequest } from 'fastify';
import { Op } from 'sequelize';
import { DataSource } from '../models/dataSource.model';
import { Municipality } from '../models/municipality.model';
import { DataLayer } from '../models/dataLayer.model';
import {
  SourceType,
  SecurityType,
  SourceConfiguration,
  SecurityConfiguration,
} from '../types/dataSource.types';
import { SourceConfiguration as SourceConfigModel } from '../models/sourceConfiguration.model';
import { SecurityConfiguration as SecurityConfigModel } from '../models/securityConfiguration.model';
// import { SecurityConfiguration } from '@models/securityConfiguration';

// Interfaces for request and response types
interface DataSourceBody {
  name: string;
  sourceConfiguration: SourceConfiguration;
  securityConfiguration: SecurityConfiguration;
  municipalities?: string[];
  dataLayers?: string[];
}

interface DataSourceParams {
  dataSourceId: string;
}

interface DataSourceResponse {
  id: string;
  name: string;
  sourceConfiguration?: SourceConfiguration;
  securityConfiguration?: SecurityConfiguration;
  municipalities?: Municipality[];
  dataLayers?: DataLayer[];
}

// Create a new data source
export const createDataSource = async (
  req: FastifyRequest<{ Body: DataSourceBody }>,
  res: FastifyReply
): Promise<void> => {
  const t = await DataSource.sequelize?.transaction();

  try {
    const {
      name,
      sourceConfiguration,
      securityConfiguration,
      municipalities = [],
      dataLayers = [],
    } = req.body;

    // Validar que el tipo de fuente sea válido
    if (
      !Object.values(SourceType).includes(
        sourceConfiguration.type as SourceType
      )
    ) {
      return res.status(400).send({ error: 'Invalid source type' });
    }

    // Validar que el tipo de seguridad sea válido
    if (
      !Object.values(SecurityType).includes(
        securityConfiguration.type as SecurityType
      )
    ) {
      return res.status(400).send({ error: 'Invalid security type' });
    }

    // Crear el DataSource dentro de la transacción
    const dataSource = await DataSource.create(
      {
        name,
      },
      { transaction: t }
    );

    if (!dataSource || !dataSource.dataValues.id) {
      throw new Error('Failed to create data source');
    }

    // Crear la configuración de origen
    const sourceConfig = await SourceConfigModel.create(
      {
        datasource_id: dataSource.dataValues.id,
        source_type_id: sourceConfiguration.type,
        url: sourceConfiguration.url,
      },
      { transaction: t }
    );

    // Crear la configuración de seguridad
    const securityConfig = await SecurityConfigModel.create(
      {
        datasource_id: dataSource.dataValues.id,
        security_type_id: securityConfiguration.type,
        client_id: securityConfiguration.clientId,
        client_secret: securityConfiguration.clientSecret,
        auth_server: securityConfiguration.authServer,
      },
      { transaction: t }
    );

    // Handle municipalities and dataLayers if provided
    if (municipalities.length > 0) {
      const municipalityIds: string[] = municipalities.map((id) => id.trim());
      const municipalityInstances = await Municipality.findAll({
        where: {
          id: {
            [Op.in]: municipalityIds,
          },
        },
      });
      await dataSource.setMunicipalities(municipalityInstances);
    }

    if (dataLayers.length > 0) {
      const dataLayerIds: string[] = dataLayers.map((id) => id.trim());
      const dataLayerInstances = await DataLayer.findAll({
        where: {
          id: {
            [Op.in]: dataLayerIds,
          },
        },
      });
      await dataSource.setDataLayers(dataLayerInstances);
    }

    // Return the created data source
    const response: DataSourceResponse = {
      id: dataSource.dataValues.id,
      name: dataSource.dataValues.name,
      sourceConfiguration: {
        type: sourceConfig.source_type_id as SourceType,
        url: sourceConfiguration.url,
      },
      securityConfiguration: {
        type: securityConfig.security_type_id as SecurityType,
        authServer: securityConfig.auth_server,
        clientId: securityConfig.client_id,
        clientSecret: securityConfig.client_secret,
      },
    };

    await t!.commit();
    return res.status(201).send(response);
  } catch (error) {
    await t!.rollback();
    return res.status(500).send({
      error: 'Error creating data source',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

// List all data sources
export const listDataSources = async (
  req: FastifyRequest,
  res: FastifyReply
): Promise<void> => {
  try {
    const dataSources = await DataSource.findAll({
      include: [
        {
          model: Municipality,
          as: 'Municipalities',
          through: { attributes: [] },
        },
        { model: DataLayer, as: 'DataLayers' },
      ],
    });

    const responses: DataSourceResponse[] = await Promise.all(
      dataSources.map(async (ds) => {
        const { id } = ds.dataValues;
        const sourceConfig = await SourceConfigModel.findOne({
          where: { datasource_id: id },
        });
        const securityConfig = await SecurityConfigModel.findOne({
          where: { datasource_id: id },
        });

        return {
          id,
          name: ds.dataValues.name,
          sourceConfiguration: {
            type: sourceConfig?.source_type_id as SourceType,
            url: sourceConfig?.url || '',
          },
          securityConfiguration: {
            type: securityConfig?.security_type_id as SecurityType,
            authServer: securityConfig?.auth_server || '',
            clientId: securityConfig?.client_id || '',
            clientSecret: securityConfig?.client_secret || '',
          },
          municipalities: ds.Municipalities || [],
          dataLayers: ds.DataLayers || [],
        };
      })
    );

    return res.status(200).send(responses);
  } catch (error) {
    return res.status(500).send({
      error: 'Error listing data sources',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

// Get a data source by ID
export const getDataSourceById = async (
  req: FastifyRequest<{ Params: DataSourceParams }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { dataSourceId } = req.params;

    if (!dataSourceId) {
      return res.status(400).send({ error: 'dataSourceId is required' });
    }

    const dataSource = await DataSource.findByPk(dataSourceId, {
      include: [
        {
          model: Municipality,
          as: 'Municipalities',
          through: { attributes: [] }, // <— aquí excluimos las columnas de la tabla intermedia
        },
        { model: DataLayer, as: 'DataLayers' },
      ],
    });

    if (!dataSource) {
      return res.status(404).send({ error: 'Data source not found' });
    }

    const sourceConfig = await SourceConfigModel.findOne({
      where: { datasource_id: dataSource.dataValues.id },
    });
    const securityConfig = await SecurityConfigModel.findOne({
      where: { datasource_id: dataSource.dataValues.id },
    });

    const response: DataSourceResponse = {
      id: dataSource.dataValues.id,
      name: dataSource.dataValues.name,
      sourceConfiguration: {
        type: sourceConfig?.source_type_id as SourceType,
        url: sourceConfig?.url || '',
      },
      securityConfiguration: {
        type: securityConfig?.security_type_id as SecurityType,
        authServer: securityConfig?.auth_server || '',
        clientId: securityConfig?.client_id || '',
        clientSecret: securityConfig?.client_secret || '',
      },
      municipalities: dataSource.Municipalities || [],
      dataLayers: dataSource.DataLayers || [],
    };

    return res.status(200).send(response);
  } catch (error) {
    return res.status(500).send({
      error: 'Error fetching data source',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

// Delete a data source by ID
export const deleteDataSource = async (
  req: FastifyRequest<{ Params: DataSourceParams }>,
  res: FastifyReply
): Promise<void> => {
  const t = await DataSource.sequelize?.transaction();

  try {
    const { dataSourceId } = req.params;

    if (!dataSourceId) {
      return res.status(400).send({ error: 'dataSourceId is required' });
    }

    // Find the data source with its associations
    const dataSource = await DataSource.findByPk(dataSourceId, {
      include: [
        { model: Municipality, as: 'Municipalities' },
        { model: DataLayer, as: 'DataLayers' },
      ],
      transaction: t,
    });

    if (!dataSource) {
      return res.status(404).send({ error: 'Data source not found' });
    }

    // Check if datasource has associated municipalities or data layers
    const hasAssociations =
      (dataSource.Municipalities && dataSource.Municipalities.length > 0) ||
      (dataSource.DataLayers && dataSource.DataLayers.length > 0);

    if (hasAssociations) {
      return res.status(400).send({
        error: 'Cannot delete data source',
        details:
          'Data source has associated municipalities or data layers. Please remove all associations before deleting.',
      });
    }

    // Delete related configurations first (to respect foreign key constraints)
    await SourceConfigModel.destroy({
      where: { datasource_id: dataSourceId },
      transaction: t,
    });

    await SecurityConfigModel.destroy({
      where: { datasource_id: dataSourceId },
      transaction: t,
    });

    // Delete the data source
    await dataSource.destroy({ transaction: t });

    await t?.commit();
    return res.status(204).send();
  } catch (error) {
    await t?.rollback();
    return res.status(500).send({
      error: 'Error deleting data source',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

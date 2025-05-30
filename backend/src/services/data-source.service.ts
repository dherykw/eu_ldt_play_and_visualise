import { Op } from 'sequelize';
import { DataLayer } from '../models/dataLayer.model';
import { DataSource } from '../models/dataSource.model';
import { Municipality } from '../models/municipality.model';
import { SecurityConfiguration as SecurityConfigModel } from '../models/securityConfiguration.model';
import { SourceConfiguration as SourceConfigModel } from '../models/sourceConfiguration.model';
import { SecurityType, SourceType } from '../types/dataSource.types';

export async function createDataSourceService(body: any, transaction: any) {
  const {
    name,
    sourceConfiguration,
    securityConfiguration,
    municipalities = [],
    dataLayers = [],
  } = body;

  // Validaciones de tipo (pueden quedarse aquí o en el controller)
  if (!Object.values(SourceType).includes(sourceConfiguration.type)) {
    throw new Error('Invalid source type');
  }
  if (!Object.values(SecurityType).includes(securityConfiguration.type)) {
    throw new Error('Invalid security type');
  }

  // Crear el DataSource
  const dataSource = await DataSource.create({ name }, { transaction });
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
    { transaction }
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
    { transaction }
  );

  // Asociar municipios
  if (municipalities.length > 0) {
    const municipalityIds: string[] = municipalities.map((id: string) =>
      id.trim()
    );
    const municipalityInstances = await Municipality.findAll({
      where: { id: { [Op.in]: municipalityIds } },
    });
    await dataSource.setMunicipalities(municipalityInstances);
  }

  // Asociar dataLayers
  if (dataLayers.length > 0) {
    const dataLayerIds: string[] = dataLayers.map((id: string) => id.trim());
    const dataLayerInstances = await DataLayer.findAll({
      where: { id: { [Op.in]: dataLayerIds } },
    });
    await dataSource.setDataLayers(dataLayerInstances);
  }

  // Respuesta
  return {
    id: dataSource.dataValues.id,
    name: dataSource.dataValues.name,
    sourceConfiguration: {
      type: sourceConfig.source_type_id as SourceType,
      url: sourceConfig.url,
    },
    securityConfiguration: {
      type: securityConfig.security_type_id as SecurityType,
      authServer: securityConfig.auth_server,
      clientId: securityConfig.client_id,
      clientSecret: securityConfig.client_secret,
    },
  };
}

export async function listDataSourcesService() {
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

  return Promise.all(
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
}

export async function getDataSourceByIdService(dataSourceId: string) {
  if (!dataSourceId) {
    throw new Error('dataSourceId is required');
  }

  const dataSource = await DataSource.findByPk(dataSourceId, {
    include: [
      {
        model: Municipality,
        as: 'Municipalities',
        through: { attributes: [] },
      },
      { model: DataLayer, as: 'DataLayers' },
    ],
  });

  if (!dataSource) {
    return null;
  }

  const sourceConfig = await SourceConfigModel.findOne({
    where: { datasource_id: dataSource.dataValues.id },
  });
  const securityConfig = await SecurityConfigModel.findOne({
    where: { datasource_id: dataSource.dataValues.id },
  });

  return {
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
}

export async function deleteDataSourceService(
  dataSourceId: string,
  transaction: any
) {
  if (!dataSourceId) {
    throw new Error('dataSourceId is required');
  }

  // Buscar el data source con sus asociaciones
  const dataSource = await DataSource.findByPk(dataSourceId, {
    include: [
      { model: Municipality, as: 'Municipalities' },
      { model: DataLayer, as: 'DataLayers' },
    ],
    transaction,
  });

  if (!dataSource) {
    return { notFound: true };
  }

  // Verificar asociaciones
  const hasAssociations =
    (dataSource.Municipalities && dataSource.Municipalities.length > 0) ||
    (dataSource.DataLayers && dataSource.DataLayers.length > 0);

  if (hasAssociations) {
    return { hasAssociations: true };
  }

  // Eliminar configuraciones relacionadas
  await SourceConfigModel.destroy({
    where: { datasource_id: dataSourceId },
    transaction,
  });

  await SecurityConfigModel.destroy({
    where: { datasource_id: dataSourceId },
    transaction,
  });

  // Eliminar el data source
  await dataSource.destroy({ transaction });

  return { deleted: true };
}

export const getDataSourceByName = async (name: string) => {};

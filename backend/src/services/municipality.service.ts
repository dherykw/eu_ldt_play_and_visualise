import { DataSource } from '@models/dataSource.model.js';
import { Municipality } from '@models/municipality.model.js';
import { Op } from 'sequelize';
import { buildQuery } from '../utils/buildQueryFilter.js';

export async function insertMunicipalityBBDD(
  request: any
): Promise<Municipality> {
  const {
    name,
    region,
    minLatitude,
    minLongitude,
    maxLatitude,
    maxLongitude,
    dataSources,
  } = request;

  const municipality = await Municipality.create({
    name,
    region,
    minLatitude,
    minLongitude,
    maxLatitude,
    maxLongitude,
  });

  if (dataSources !== undefined && dataSources?.length > 0) {
    const datasourceIds: string[] = dataSources.map((id: string) => id.trim());
    const datasourceInstances = await DataSource.findAll({
      where: {
        id: {
          [Op.in]: datasourceIds,
        },
      },
    });
    await municipality.setDatasources(datasourceInstances);
  }

  const fullMunicipality = await municipality.reload({
    include: [
      {
        model: DataSource,
        as: 'DataSources',
      },
    ],
  });

  return fullMunicipality;
}

export async function listMunicipalities(params: any): Promise<Municipality[]> {
  const filter = buildQuery(params, Municipality);
  const municipalities = await Municipality.findAll({
    where: filter,
    include: [
      {
        model: DataSource,
      },
    ],
  });
  return municipalities;
}

export async function findMunicipalityById(
  id: string
): Promise<Municipality | null> {
  const municipality = await Municipality.findByPk(id, {
    include: [
      {
        model: DataSource,
      },
    ],
  });
  return municipality;
}

export async function deleteMunicipality(id: string): Promise<void> {
  await Municipality.destroy({
    where: {
      id,
    },
  });
}

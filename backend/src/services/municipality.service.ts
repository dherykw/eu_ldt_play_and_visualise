import { MunicipalityBody } from '@controllers/municipality.controller';
import { DataSource } from '@models/dataSource.model';
import { Municipality } from '@models/municipality.model';
import { Op } from 'sequelize';

export async function insertMunicipalityBBDD(
  request: MunicipalityBody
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
    const datasourceIds: string[] = dataSources.map((id) => id.trim());
    const datasourceInstances = await Municipality.findAll({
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
        as: 'Datasources',
      },
    ],
  });

  return fullMunicipality;
}

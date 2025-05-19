import { DataSource } from '../models/dataSource.model';
import { Op } from 'sequelize';
import { FastifyReply, FastifyRequest } from 'fastify';
import { Municipality } from '../models/municipality.model';
import { DataLayer } from '../models/dataLayer.model';

interface DataSourceBody {
  name: string;
  municipalities?: string[];
  dataLayers?: string[];
}

interface DataSourceParams {
  id: string;
}

interface DataSourceQuery {
  filter?: string;
}

// Create a new datasource
export const createDataSource = async (
  req: FastifyRequest<{ Body: DataSourceBody }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { name, municipalities = [], dataLayers = [] } = req.body;
    
    if (!name) {
      return res.status(400).send({ error: 'Name is required' });
    }

    const dataSource = await DataSource.create({
      name
    });

    if (municipalities.length > 0) {
      const municipalityIds: string[] = municipalities.map(id => id.trim());
      const municipalityInstances = await Municipality.findAll({
        where: {
          id: {
            [Op.in]: municipalityIds
          }
        }
      });
      await dataSource.setMunicipalities(municipalityInstances);
    }

    if (dataLayers.length > 0) {
      const dataLayerIds: string[] = dataLayers.map(id => id.trim());
      const dataLayerInstances = await DataLayer.findAll({
        where: {
          id: {
            [Op.in]: dataLayerIds
          }
        }
      });
      await dataSource.setDataLayers(dataLayerInstances);
    }

    const fullDataSource = await dataSource.reload({
      include: [
        {
          model: Municipality,
          as: 'Municipalities'
        },
        {
          model: DataLayer,
          as: 'DataLayers'
        }
      ]
    });

    return res.status(201).send({
      success: true,
      data: fullDataSource
    });
  } catch (error) {
    console.error('Error creating datasource:', error);
    return res.status(500).send({ 
      error: 'Error creating datasource',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};

// List all datasources with optional filtering
export const listDataSources = async (
  req: FastifyRequest<{ Querystring: DataSourceQuery }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { filter } = req.query as { filter?: string };
    const whereClause = filter ? { where: { name: { [Op.like]: `%${filter}%` } } } : {};
    
    const dataSources = await DataSource.findAll({
      ...whereClause,
      include: [
        {
          model: Municipality,
          as: 'Municipalities'
        },
        {
          model: DataLayer,
          as: 'DataLayers'
        }
      ]
    });
    
    return res.status(200).send({
      success: true,
      data: dataSources,
      total: dataSources.length
    });
  } catch (error) {
    console.error('Error fetching datasources:', error);
    return res.status(500).send({ 
      error: 'Error fetching datasources',
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
};

// Get a datasource by ID
export const getDataSourceById = async (
  req: FastifyRequest<{ Params: DataSourceParams }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).send({ error: 'ID is required' });
    }

    const dataSource = await DataSource.findByPk(id, {
      include: [
        {
          model: Municipality,
          as: 'Municipalities'
        },
        {
          model: DataLayer,
          as: 'DataLayers'
        }
      ]
    });

    if (!dataSource) {
      return res.status(404).send({ error: 'DataSource not found' });
    }

    return res.status(200).send({
      success: true,
      data: dataSource
    });
  } catch (error) {
    console.error('Error fetching datasource:', error);
    return res.status(500).send({ 
      error: 'Error fetching datasource',
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
};

// Update an existing datasource
export const updateDataSource = async (
  req: FastifyRequest<{ Params: DataSourceParams, Body: DataSourceBody }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, municipalities = [], dataLayers = [] } = req.body;
    
    if (!id) {
      return res.status(400).send({ error: 'ID is required' });
    }

    if (!name) {
      return res.status(400).send({ error: 'Name is required' });
    }

    const dataSource = await DataSource.findByPk(id);
    if (!dataSource) {
      return res.status(404).send({ error: 'DataSource not found' });
    }

    await dataSource.update({ name });

    if (municipalities.length > 0) {
      const municipalityIds: string[] = municipalities.map(id => id.trim());
      const municipalityInstances = await Municipality.findAll({
        where: {
          id: {
            [Op.in]: municipalityIds
          }
        }
      });
      await dataSource.setMunicipalities(municipalityInstances);
    }

    if (dataLayers.length > 0) {
      const dataLayerIds: string[] = dataLayers.map(id => id.trim());
      const dataLayerInstances = await DataLayer.findAll({
        where: {
          id: {
            [Op.in]: dataLayerIds
          }
        }
      });
      await dataSource.setDataLayers(dataLayerInstances);
    }

    const updatedDataSource = await dataSource.reload({
      include: [
        {
          model: Municipality,
          as: 'Municipalities'
        },
        {
          model: DataLayer,
          as: 'DataLayers'
        }
      ]
    });

    return res.status(200).send({
      success: true,
      data: updatedDataSource
    });
  } catch (error) {
    console.error('Error updating datasource:', error);
    return res.status(500).send({ 
      error: 'Error updating datasource',
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
};
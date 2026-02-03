// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Luis Aviles
 */
import { Map } from '@models/map.model.js';
import { getInstanceByIdService } from '@services/instance.service.js';
import {
  checkMapDependenciesService,
  checkMapLayerDependenciesService,
  checkMapPlotDependenciesService,
  createMapService,
  deleteMapService,
  getMapByIdService,
  getMapByNameService,
  listMapsService,
  updateMapService,
} from '@services/map.service.js';
import {
  exportMapAsData,
  exportMapAsImage,
} from '@services/mapExport.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { authProvider } from '../providers/provider-resolver.js';
import { ExportParams, ExportRoute } from '../types/export.type.js';
import { FilterRoute } from '../types/filter.type.js';
import { MapBody, MapParams, MapScope } from '../types/map.types.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

export const createMap = async (
  req: FastifyRequest<{ Body: MapBody }>,
  res: FastifyReply
): Promise<void> => {
  try {
    if (!req.body) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating map',
        details: 'Request body is required',
      });
      return;
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const createdMap = await createMapService(req.body, userInfo.sub);

    res
      .status(HTTP_CONSTANTS.HTTP_STATUS_CREATED)
      .send(sanitizeResponse(createdMap));
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (
      errorMessage.includes('Body and UserId are required') ||
      errorMessage.includes('not found')
    ) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating map',
        details: errorMessage,
      });
      return;
    }
    res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error creating map',
    });
  }
};

export const getMapById = async (
  req: FastifyRequest<{ Params: MapParams }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { mapId } = req.params;

    if (!mapId) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching map by Id',
        details: 'MapId is required',
      });
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const mapData = await getMapByIdService(mapId);

    if (!mapData) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
        .send({ error: 'Error fetching map by Id', details: 'Map not found' });
    }

    if (mapData.scope === MapScope.PRIVATE && mapData.owner !== userInfo.sub) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error fetching map by Id',
        details: 'Forbidden access to private map',
      });
    }

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(mapData));
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('MapId is required')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching map by Id',
        details: errorMessage,
      });
    }
    if (errorMessage.includes('Forbidden access to private map')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error fetching map by Id',
        details: errorMessage,
      });
    }
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching map',
    });
  }
};

export const listMaps = async (
  req: FastifyRequest<FilterRoute>,
  res: FastifyReply
): Promise<void> => {
  try {
    let filters: any[] = [];

    if (req.query.filters) {
      try {
        filters = JSON.parse(req.query.filters);
      } catch {
        return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
          error: 'Error fetching maps',
          details: 'Invalid filters format',
        });
      }
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    if (!userInfo.sub) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching maps',
        details: 'UserId is required',
      });
    }

    const responses = await listMapsService(filters, userInfo.sub);
    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(responses));
  } catch {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error fetching maps',
    });
  }
};

export const updateMap = async (
  req: FastifyRequest<{ Params: MapParams; Body: MapBody }>,
  res: FastifyReply
): Promise<void> => {
  const t = await Map.sequelize?.transaction();

  try {
    const { mapId } = req.params;

    if (!mapId) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error updating map', details: 'mapId is required' });
    }

    if (!req.body) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating map',
        details: 'Request body is required',
      });
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const updatedMap = await updateMapService(mapId, req.body, userInfo.sub, t);

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(updatedMap));
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('Forbidden access to private map')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error updating map',
        details: errorMessage,
      });
    }
    if (errorMessage.includes('not found')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating map',
        details: errorMessage,
      });
    }
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error updating map',
    });
  }
};

export const deleteMap = async (
  req: FastifyRequest<{ Params: MapParams }>,
  res: FastifyReply
): Promise<void> => {
  const { mapId } = req.params;

  const t = await Map.sequelize?.transaction();

  if (!mapId) {
    await t?.rollback();

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
      .send({ error: 'Error deleting map', details: 'mapId is required' });
  }

  try {
    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );
    const result = await deleteMapService(mapId, userInfo.sub, t);

    if (!result) {
      await t?.rollback();

      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error deleting map', details: 'Map not found' });
    }

    await t?.commit();
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error) {
    await t?.rollback();
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('Forbidden access to private map')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error deleting map',
        details: errorMessage,
      });
    }
    if (errorMessage.includes('not found')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error deleting map',
        details: errorMessage,
      });
    }
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error deleting map',
    });
  }
};

export const getMapByName = async (
  req: FastifyRequest<{ Params: { name: string } }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { name } = req.params;

    if (!name) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error fetching map', details: 'Name is required' });
    }

    const map = await getMapByNameService(name);
    const sanitizeMap = sanitizeResponse(map);

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeMap ? [sanitizeMap] : []);
  } catch {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error retrieving map by name',
    });
  }
};

const mimeTypes: { [key: string]: string } = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  svg: 'image/svg+xml',
  gif: 'image/gif',
};

export const exportMapImage = async (
  req: FastifyRequest<ExportRoute>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { mapId } = req.params;

    if (!mapId) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error exporting map', details: 'mapId is required' });
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );
    let exportData: ExportParams;

    if (req.query.exportData) {
      try {
        exportData = JSON.parse(req.query.exportData);
      } catch {
        return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
          error: 'Error exporting maps',
          details: 'Invalid exportData query format',
        });
      }

      const mapData = await getMapByIdService(mapId);

      if (
        mapData?.scope === MapScope.PRIVATE &&
        mapData?.owner !== userInfo.sub
      ) {
        return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
          error: 'Error fetching map',
          details: 'Forbidden access to private map',
        });
      }

      const imageBuffer = await exportMapAsImage(mapData, exportData);
      const format = exportData.format.toLowerCase();
      const contentType = mimeTypes[format] || 'application/octet-stream';
      res.header('Content-Type', contentType);

      res.header(
        'Content-Disposition',
        `attachment; filename="map-export.${format}"`
      );
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(imageBuffer);
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Missing export data',
      details: 'exportData query parameter is required.',
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('not found')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error exporting map',
        details: errorMessage,
      });
    }
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error exporting map',
    });
  }
};

export const exportMapData = async (
  req: FastifyRequest<ExportRoute>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { mapId } = req.params;

    if (!mapId) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error exporting map', details: 'mapId is required' });
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const mapData = await getMapByIdService(mapId);
    if (
      mapData?.scope === MapScope.PRIVATE &&
      mapData?.owner !== userInfo.sub
    ) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error fetching map',
        details: 'Forbidden access to private map',
      });
    }

    let layers: string[] = [];
    if (req.query.layers) {
      try {
        layers = JSON.parse(req.query.layers);
      } catch {
        return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
          error: 'Error exporting map',
          details: 'Invalid layers format',
        });
      }
    }

    const geoJson = await exportMapAsData(mapData, layers);

    res.header('Content-Type', 'application/json');

    res.header('Content-Disposition', 'attachment; filename="data.json"');

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(geoJson);
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('not found')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error exporting map',
        details: errorMessage,
      });
    }
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error exporting map',
    });
  }
};

export const getInstanceFile = async (
  req: FastifyRequest<{
    Params: { mapId: string; reportId: string; instanceId: string };
  }>,
  res: FastifyReply
): Promise<void> => {
  const ERROR_FETCHING = 'Error fetching report instance file';

  try {
    const { mapId, reportId, instanceId } = req.params;

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const instance = await getInstanceByIdService(instanceId, userInfo.sub);

    if (
      !instance?.report ||
      !instance.document ||
      instance.report.map_id !== mapId ||
      instance.report_id !== reportId
    ) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: ERROR_FETCHING,
        details: 'Instance not found',
      });
    }

    res.header(
      'Content-Disposition',
      `attachment; filename="report-${instanceId}.pdf"`
    );
    res.header('Content-Type', 'application/octet-stream');
    return res.send(instance.document.content);
  } catch (error) {
    if ((error as any)?.statusCode === HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: ERROR_FETCHING,
        details: 'Forbidden: You do not have access to this instance',
      });
    }
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: ERROR_FETCHING,
      details:
        'Error processing the request on the server. Please try again later',
    });
  }
};

export const checkMapDependencies = async (
  req: FastifyRequest<{
    Params: MapParams;
  }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { mapId } = req.params;

    if (!mapId) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'mapId is required' });
    }

    const dependencies = await checkMapDependenciesService(mapId);
    const hasDependencies =
      (dependencies?.Map?.Reports?.length ?? 0) > 0 ||
      (dependencies?.Map?.Plots?.length ?? 0) > 0 ||
      (dependencies?.Map?.Municipalities?.length ?? 0) > 0;

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
      hasDependencies,
      dependencies: hasDependencies ? dependencies : null,
    });
  } catch (error: unknown) {
    console.error('Check map dependencies error:', error);
    if (error instanceof Error) {
      if (error.message === 'Map not found') {
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
          .send({ error: 'Map not found' });
      }
      if (error.message === 'mapId is required') {
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
          .send({ error: 'mapId is required' });
      }
    }
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error checking map dependencies',
    });
  }
};

export const checkMapLayerDependencies = async (
  req: FastifyRequest<{
    Params: MapParams;
  }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { mapId, layerKey } = req.params;

    if (!mapId) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'mapId is required' });
    }

    if (!layerKey) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'layerKey is required' });
    }

    const dependencies = await checkMapLayerDependenciesService(
      mapId,
      layerKey
    );
    const hasDependencies =
      (dependencies?.Layer?.Map?.Reports?.length ?? 0) > 0;

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
      hasDependencies,
      dependencies: hasDependencies ? dependencies : null,
    });
  } catch (error: unknown) {
    console.error('Check map dependencies error:', error);
    if (error instanceof Error) {
      if (error.message === 'Map not found') {
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
          .send({ error: 'Map not found' });
      }
      if (error.message === 'mapId is required') {
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
          .send({ error: 'mapId is required' });
      }
    }
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error checking map dependencies',
    });
  }
};

export const checkMapPlotDependencies = async (
  req: FastifyRequest<{
    Params: { mapId: string; plotId: string };
  }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { mapId, plotId } = req.params;

    if (!mapId) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'mapId is required' });
    }

    if (!plotId) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'plotId is required' });
    }

    const dependencies = await checkMapPlotDependenciesService(mapId, plotId);
    const hasDependencies = (dependencies?.Plot?.Map?.Reports?.length ?? 0) > 0;

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
      hasDependencies,
      dependencies: hasDependencies ? dependencies : null,
    });
  } catch (error: unknown) {
    console.error('Check map plot dependencies error:', error);
    if (error instanceof Error) {
      if (error.message === 'Map not found') {
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
          .send({ error: 'Map not found' });
      }
      if (error.message === 'mapId is required') {
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
          .send({ error: 'mapId is required' });
      }
      if (error.message === 'plotId is required') {
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
          .send({ error: 'plotId is required' });
      }
    }
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error checking map plot dependencies',
    });
  }
};

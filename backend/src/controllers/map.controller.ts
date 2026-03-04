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
import { serializeErrorForLogging } from '../utils/errorUtils.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

const FILE = 'map.controller.ts';

export const createMap = async (
  req: FastifyRequest<{ Body: MapBody }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'createMap';

  const { userInfo } = await authProvider.getUserInfo(req.cookies.access_token);

  if (!req?.body || !userInfo?.sub) {
    req.raw.context!.errorMessage =
      'Request validation failed: required request body or user authentication is missing';
    res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error creating map',
      details: 'Body and UserId are required',
    });
    return;
  }

  try {
    const createdMap = await createMapService(req.body, userInfo.sub);

    res
      .status(HTTP_CONSTANTS.HTTP_STATUS_CREATED)
      .send(sanitizeResponse(createdMap));
  } catch (error) {
    const errorMessage = String(error);

    if (
      errorMessage.includes('already exists') ||
      errorMessage.includes('not found')
    ) {
      req.raw.context!.errorMessage = errorMessage;

      const details = errorMessage.includes('already exists')
        ? 'A map with this name already exists'
        : 'The referenced resource was not found';

      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating map',
        details: details,
      });
      return;
    }
    serializeErrorForLogging(req, error);
    res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error creating map',
    });
  }
};

export const getMapById = async (
  req: FastifyRequest<{ Params: MapParams }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'getMapById';
  try {
    const { mapId } = req.params;

    if (!mapId) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameter "mapId" is missing or empty';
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
      req.raw.context!.errorMessage =
        'Data retrieval failed: no map record found for the provided mapId in the database';
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
        .send({ error: 'Error fetching map by Id', details: 'Map not found' });
    }

    if (mapData.scope === MapScope.PRIVATE && mapData.owner !== userInfo.sub) {
      req.raw.context!.errorMessage = `Authorization validation failed: user attempted to access private map.`;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error fetching map by Id',
        details: 'Forbidden access to private map',
      });
    }

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(mapData));
  } catch (error) {
    const errorMessage = String(error);

    if (errorMessage.includes('MapId is required')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching map by Id',
        details: 'MapId parameter is required',
      });
    }
    if (errorMessage.includes('Forbidden access to private map')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error fetching map by Id',
        details: 'You do not have permission to access this map',
      });
    }
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching map',
    });
  }
};

export const listMaps = async (
  req: FastifyRequest<FilterRoute>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'listMaps';
  try {
    let filters: any[] = [];

    if (req.query.filters) {
      try {
        filters = JSON.parse(req.query.filters);
      } catch {
        req.raw.context!.errorMessage =
          'Invalid JSON format in filters query parameter';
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
      req.raw.context!.errorMessage =
        'User authentication validation failed: UserId is missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED).send({
        error: 'Error fetching maps',
        details: 'UserId is required',
      });
    }

    const page = req.query.page
      ? Math.max(1, parseInt(req.query.page, 10) || 1)
      : undefined;
    const pageSize = req.query.pageSize
      ? Math.min(50, Math.max(1, parseInt(req.query.pageSize, 10) || 10))
      : undefined;
    const select = req.query.select === 'true';

    const result = await listMapsService(
      filters,
      userInfo.sub,
      page,
      pageSize,
      select
    );

    const maps = Array.isArray(result) ? result : result.maps;

    const responseData = Array.isArray(result)
      ? maps
      : {
          data: maps,
          pagination: {
            total: result.total,
            page: result.page,
            pageSize: result.pageSize,
            totalPages: Math.ceil(result.total / result.pageSize),
          },
        };

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(responseData));
  } catch (error) {
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching maps',
    });
  }
};

export const updateMap = async (
  req: FastifyRequest<{ Params: MapParams; Body: MapBody }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'updateMap';
  const t = await Map.sequelize?.transaction();

  try {
    const { mapId } = req.params;

    if (!mapId || !req.body) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameter "mapId" or request body is missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating map',
        details: 'MapId and request body are required',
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
    const errorMessage = String(error);

    if (errorMessage.includes('Forbidden access to private map')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error updating map',
        details: 'You do not have permission to update this map',
      });
    }
    if (errorMessage.includes('not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating map',
        details: 'The requested resource was not found',
      });
    }
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error updating map',
    });
  }
};

export const deleteMap = async (
  req: FastifyRequest<{ Params: MapParams }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'deleteMap';
  const { mapId } = req.params;

  const t = await Map.sequelize?.transaction();

  if (!mapId) {
    await t?.rollback();
    req.raw.context!.errorMessage =
      'Request validation failed: required path parameter "mapId" is missing';
    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
      .send({ error: 'Error deleting map', details: 'MapId is required' });
  }

  try {
    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );
    const result = await deleteMapService(mapId, userInfo.sub, t);

    if (!result) {
      await t?.rollback();
      req.raw.context!.errorMessage =
        'Data retrieval failed: map not found for deletion';
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error deleting map', details: 'Map not found' });
    }

    await t?.commit();
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error) {
    await t?.rollback();
    const errorMessage = String(error);

    if (errorMessage.includes('Forbidden access to private map')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error deleting map',
        details: 'You do not have permission to delete this map',
      });
    }
    if (errorMessage.includes('not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error deleting map',
        details: 'The requested resource was not found',
      });
    }
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error deleting map',
    });
  }
};

export const getMapByName = async (
  req: FastifyRequest<{ Params: { name: string } }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'getMapByName';

  try {
    const { name } = req.params;

    if (!name) {
      req.raw.context!.errorMessage = 'Map name parameter is missing';
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error fetching map', details: 'Name is required' });
    }

    const map = await getMapByNameService(name);

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(map ? [sanitizeResponse({ id: map.id, name: map.name })] : []);
  } catch (error) {
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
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
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'exportMapImage';

  try {
    const { mapId } = req.params;

    if (!mapId) {
      req.raw.context!.errorMessage = 'mapId parameter is missing';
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
        req.raw.context!.errorMessage =
          'Failed to parse exportData query parameter';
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
        req.raw.context!.errorMessage =
          'User attempted to export private map they do not own';
        return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
          error: 'Error fetching map',
          details: 'You do not have permission to access this map',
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

    req.raw.context!.errorMessage =
      'exportData query parameter missing in export request';
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Missing export data',
      details: 'exportData query parameter is required.',
    });
  } catch (error) {
    const errorMessage = String(error);

    if (errorMessage.includes('not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error exporting map',
        details: 'The requested resource was not found',
      });
    }
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error exporting map',
    });
  }
};

export const exportMapData = async (
  req: FastifyRequest<ExportRoute>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'exportMapData';

  try {
    const { mapId } = req.params;

    if (!mapId) {
      req.raw.context!.errorMessage = 'mapId parameter is missing';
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
      req.raw.context!.errorMessage =
        'User attempted to export private map they do not own';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error fetching map',
        details: 'You do not have permission to access this map',
      });
    }

    let layers: string[] = [];
    if (req.query.layers) {
      try {
        layers = JSON.parse(req.query.layers);
      } catch {
        req.raw.context!.errorMessage =
          'Failed to parse layers query parameter';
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
    const errorMessage = String(error);

    if (errorMessage.includes('not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error exporting map',
        details: 'The requested resource was not found',
      });
    }
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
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
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'getInstanceFile';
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
      req.raw.context!.errorMessage =
        'Instance validation failed: map_id or report_id mismatch';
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
      req.raw.context!.errorMessage =
        'User lacks permission to access instance';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: ERROR_FETCHING,
        details: 'You do not have access to this instance',
      });
    }
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: ERROR_FETCHING,
    });
  }
};

export const checkMapDependencies = async (
  req: FastifyRequest<{
    Params: MapParams;
  }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'checkMapDependencies';

  try {
    const { mapId } = req.params;

    if (!mapId) {
      req.raw.context!.errorMessage = 'mapId parameter is missing';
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
    if (error instanceof Error) {
      if (error.message === 'Map not found') {
        req.raw.context!.errorMessage = 'Map not found in database';
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
          .send({ error: 'Map not found' });
      }
      if (error.message === 'mapId is required') {
        req.raw.context!.errorMessage = 'mapId validation failed';
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
          .send({ error: 'mapId is required' });
      }
      req.raw.context!.errorMessage = error.message;
    }
    serializeErrorForLogging(req, error);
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
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'checkMapLayerDependencies';

  try {
    const { mapId, layerKey } = req.params;

    if (!mapId || !layerKey) {
      req.raw.context!.errorMessage =
        'mapId or layerKey parameters are missing';
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'mapId and layerKey are required' });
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
    if (error instanceof Error) {
      if (error.message === 'Map not found') {
        req.raw.context!.errorMessage = 'Map not found in database';
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
          .send({ error: 'Map not found' });
      }
      if (error.message === 'mapId is required') {
        req.raw.context!.errorMessage = 'mapId validation failed';
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
          .send({ error: 'mapId is required' });
      }
    }
    serializeErrorForLogging(req, error);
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
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'checkMapPlotDependencies';

  try {
    const { mapId, plotId } = req.params;

    if (!mapId || !plotId) {
      req.raw.context!.errorMessage = 'mapId or plotId parameters are missing';
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'mapId and plotId are required' });
    }

    const dependencies = await checkMapPlotDependenciesService(mapId, plotId);
    const hasDependencies = (dependencies?.Plot?.Map?.Reports?.length ?? 0) > 0;

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
      hasDependencies,
      dependencies: hasDependencies ? dependencies : null,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === 'Map not found') {
        req.raw.context!.errorMessage = 'Map not found in database';
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
          .send({ error: 'Map not found' });
      }
      if (error.message === 'mapId is required') {
        req.raw.context!.errorMessage = 'mapId validation failed';
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
          .send({ error: 'mapId is required' });
      }
      if (error.message === 'plotId is required') {
        req.raw.context!.errorMessage = 'plotId validation failed';
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
          .send({ error: 'plotId is required' });
      }
    }
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error checking map plot dependencies',
    });
  }
};

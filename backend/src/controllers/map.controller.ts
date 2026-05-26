// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Luis Aviles
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { validate as isValidUUID } from 'uuid';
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
  hasReportsActions,
  listMapsService,
  updateMapService,
} from '@services/map.service.js';
import {
  exportMapAsData,
  exportMapAsImage,
} from '@services/mapExport.service.js';
import { 
  getPublishCategories as getPublishCategoriesService,
  uploadAndPublishAsset,
} from '@services/marketplace.service.js';
import { authProvider } from '../providers/provider-resolver.js';
import { ExportRoute, PublishRoute } from '../types/export.type.js';
import { FilterRoute } from '../types/filter.type.js';
import { MapBody, MapParams } from '../types/map.types.js';
import {
  FILTERS_ERROR_MESSAGE,
  getFilters,
} from '../utils/buildQueryFilter.js';
import { handleControllerError } from '../utils/errorUtils.js';
import { validateExportData } from '../utils/mapExport.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';
import {
  AccessTypeEnum,
  getReadWriteAccess,
  getUserInfoSummary,
  hasAccessToRecord,
} from '../utils/access.utils.js';

const FILE = 'map.controller.ts';

const getMapData = async (mapId: string, accessToken: string | undefined) => {
  const { userId, userRoles, permissions } =
    await getUserInfoSummary(accessToken);
  const mapDataRaw = await getMapByIdService(mapId, userRoles);

  const { hasReadAccess, hasWriteAccess } = getReadWriteAccess(
    mapDataRaw,
    userId,
    userRoles,
    permissions
  );

  mapDataRaw.actions.readOnly = !hasWriteAccess;
  mapDataRaw.actions.reports = await hasReportsActions(mapId, userRoles);
  
  const { owner, ...mapData } = mapDataRaw;
  return {
    mapData,
    mapDataRaw,
    userId,
    hasAccess: hasReadAccess,
    hasWriteAccess,
  };
};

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
    handleControllerError(req, res, error, 'creating map', 'map');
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

    if (!isValidUUID(mapId)) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameter "mapId" is missing or empty';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching map by Id',
        details: 'MapId is required',
      });
    }

    const { mapData, hasAccess } = await getMapData(
      mapId,
      req.cookies.access_token
    );

    if (!hasAccess) {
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
    handleControllerError(req, res, error, 'fetching map by Id', 'map');
  }
};

export const listMaps = async (
  req: FastifyRequest<FilterRoute>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'listMaps';
  try {
    let filters;
    try {
      filters = getFilters(req.query.filters, Map);
    } catch {
      req.raw.context!.errorMessage = FILTERS_ERROR_MESSAGE;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching maps',
        details: FILTERS_ERROR_MESSAGE,
      });
    }

    const { userId, userRoles, permissions } = await getUserInfoSummary(
      req.cookies.access_token
    );

    const page = req.query.page
      ? Math.max(1, parseInt(req.query.page, 10) || 1)
      : undefined;
    const pageSize = req.query.pageSize
      ? Math.min(50, Math.max(1, parseInt(req.query.pageSize, 10) || 10))
      : undefined;
    const select = req.query.select === 'true';

    const result = await listMapsService(
      filters,
      userId,
      userRoles,
      permissions,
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
    handleControllerError(req, res, error, 'fetching maps');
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

    const { userId, hasWriteAccess } = await getMapData(
      mapId,
      req.cookies.access_token
    );

    if (!hasWriteAccess) {
      req.raw.context!.errorMessage = `Authorization validation failed: user attempted to access private map.`;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error updating map',
        details: 'Forbidden access to private map',
      });
    }

    const updatedMap = await updateMapService(mapId, req.body, userId, t);

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(updatedMap));
  } catch (error) {
    handleControllerError(req, res, error, 'updating map', 'map');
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
    req.raw.context!.errorMessage =
      'Request validation failed: required path parameter "mapId" is missing';
    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
      .send({ error: 'Error deleting map', details: 'MapId is required' });
  }

  try {
    const { userId, hasWriteAccess } = await getMapData(
      mapId,
      req.cookies.access_token
    );

    if (!hasWriteAccess) {
      req.raw.context!.errorMessage = `Authorization validation failed: user attempted to access private map.`;
      throw new Error('Forbidden access to private map');
    }

    await deleteMapService(mapId, userId, t);

    await t?.commit();
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error) {
    await t?.rollback();
    handleControllerError(req, res, error, 'deleting map', 'map');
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
    handleControllerError(req, res, error, 'retrieving map by name', 'map');
  }
};

const mimeTypes: { [key: string]: string } = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  svg: 'image/svg+xml',
  gif: 'image/gif',
};

interface MapExportAccessParams {
  mapId: string;
}

interface MapExportAccessQuery {
  exportData?: string;
}

const validateMapExportAccess = async (
  req: FastifyRequest<{ Params: MapExportAccessParams; Querystring: MapExportAccessQuery }>,
  res: FastifyReply,
  requireWriteAccess: boolean = false
): Promise<{ mapId: string; mapData: any; exportData: any } | null> => {
  const { mapId } = req.params;

  if (!mapId) {
    req.raw.context!.errorMessage = 'mapId parameter is missing';
    res
      .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
      .send({ error: 'Error exporting map', details: 'mapId is required' });
    return null;
  }

  const exportData = validateExportData(req.query.exportData ?? '{}');

  if (!exportData) {
    req.raw.context!.errorMessage = 'Invalid exportData query parameter';
    res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error exporting maps',
      details: 'Invalid exportData query format',
    });
    return null;
  }

  const { mapData, hasAccess, hasWriteAccess } = await getMapData(
    mapId,
    req.cookies.access_token
  );

  const hasRequiredAccess = requireWriteAccess ? hasWriteAccess : hasAccess;

  if (!hasRequiredAccess) {
    req.raw.context!.errorMessage =
      'User attempted to export private map they do not own';
    res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
      error: 'Error fetching map',
      details: 'You do not have permission to access this map',
    });
    return null;
  }

  return { mapId, mapData, exportData };
};

export const exportMapImage = async (
  req: FastifyRequest<ExportRoute>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'exportMapImage';

  try {
    const validated = await validateMapExportAccess(req, res, false);
    if (!validated) return;

    const { mapData, exportData } = validated;

    const imageBuffer = await exportMapAsImage(mapData, exportData);
    const format = exportData.format.toLowerCase();
    const contentType = mimeTypes[format] || 'application/octet-stream';
    res.header('Content-Type', contentType);

    res.header(
      'Content-Disposition',
      `attachment; filename="map-export.${format}"`
    );
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(imageBuffer);
  } catch (error) {
    handleControllerError(req, res, error, 'exporting map', 'map');
  }
};

export const publishMap = async (
  req: FastifyRequest<PublishRoute>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'publishMap';

  try {
    if (!process.env.MARKETPLACE_URL) {
      req.raw.context!.errorMessage = 'MARKETPLACE_URL not configured';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
        error: 'Error publishing map',
        details: 'Marketplace service not configured',
      });
    }

    const validated = await validateMapExportAccess(req, res, true);
    if (!validated) return;

    const { mapData, exportData } = validated;
    const { name, description, categories, licence, price } = req.body;

    let categoriesArray: string[];
    try {
      categoriesArray = typeof categories === 'string' 
        ? JSON.parse(categories) 
        : categories;
    } catch {
      categoriesArray = categories.split(',').map(c => c.trim());
    }

    const imageBuffer = await exportMapAsImage(mapData, exportData);
    const format = exportData.format.toLowerCase();
    const fileName = `maps/map-${mapData.id}.${format}`;

    const baseUrl = process.env.MARKETPLACE_URL.replace(/\/$/, '');
    const metadata = {
      name,
      description,
      categories: categoriesArray,
      licence,
      price,
    };

    const result = await uploadAndPublishAsset(
      baseUrl,
      imageBuffer,
      fileName,
      metadata
    );

    if (result.errors.length > 0) {
      req.raw.context!.errorMessage = `Publish failed: ${result.errors.join(', ')}`;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
        error: 'Error publishing map',
        details: result.errors,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
      message: 'Map published successfully',
    });
  } catch (error) {
    handleControllerError(req, res, error, 'publishing map', 'map');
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

    const { mapDataRaw, hasAccess } = await getMapData(
      mapId,
      req.cookies.access_token
    );

    if (!hasAccess) {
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

    const geoJson = await exportMapAsData(mapDataRaw, layers);

    res.header('Content-Type', 'application/json');

    res.header('Content-Disposition', 'attachment; filename="data.json"');

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(JSON.stringify(geoJson));
  } catch (error) {
    handleControllerError(req, res, error, 'exporting map', 'map');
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

    const instance = await getInstanceByIdService(instanceId);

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

    const { userId, userRoles, permissions } = await getUserInfoSummary(
      req.cookies.access_token
    );

    const hasAccess = hasAccessToRecord(
      AccessTypeEnum.READ,
      { owner: instance.report.owner_id, scope: instance.report.scope },
      { id: userId, roles: userRoles, permissions }
    );
    if (!hasAccess) {
      req.raw.context!.errorMessage =
        'User lacks permission to access instance';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: ERROR_FETCHING,
        details: 'You do not have access to this instance',
      });
    }

    res.header(
      'Content-Disposition',
      `attachment; filename="report-${instanceId}.pdf"`
    );
    res.header('Content-Type', 'application/octet-stream');
    return res.send(instance.document.content);
  } catch (error) {
    handleControllerError(
      req,
      res,
      error,
      'fetching report instance file',
      'instance'
    );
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

    if (!isValidUUID(mapId)) {
      req.raw.context!.errorMessage = 'mapId is required';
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
    handleControllerError(req, res, error, 'checking map dependencies', 'map');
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
    const { mapId, layerId } = req.params;

    if (!isValidUUID(mapId) || !isValidUUID(layerId)) {
      req.raw.context!.errorMessage = 'mapId or layerId parameters are missing';
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'mapId and layerId are required' });
    }

    const dependencies = await checkMapLayerDependenciesService(
      mapId,
      layerId!
    );
    const hasDependencies =
      (dependencies?.Layer?.Map?.Reports?.length ?? 0) > 0;

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
      hasDependencies,
      dependencies: hasDependencies ? dependencies : null,
    });
  } catch (error) {
    handleControllerError(
      req,
      res,
      error,
      'checking map layer dependencies',
      'map layer'
    );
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

    if (!isValidUUID(mapId) || !isValidUUID(plotId)) {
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
    handleControllerError(
      req,
      res,
      error,
      'checking map plot dependencies',
      'map plot'
    );
  }
};

export const getPublishCategories = async (
  req: FastifyRequest,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'getPublishCategories';

  try {    
    if (!process.env.MARKETPLACE_URL) {
      req.raw.context!.errorMessage = 'MARKETPLACE_URL not configured';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
        error: 'Error fetching publish categories',
        details: 'Marketplace service not configured',
      });
    }

    const baseUrl = process.env.MARKETPLACE_URL.replace(/\/$/, '');
    const url = `${baseUrl}/categories`;
    const categories = await getPublishCategoriesService(url);

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(categories);
  } catch (error) {
    handleControllerError(req, res, error, 'fetching publish categories');
  }
};

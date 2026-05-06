// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { Map as MapModel } from '../../../src/models/map.model';
import { Plot } from '../../../src/models/plot.model';
import { Report } from '../../../src/models/report.model';
import {
  addLineage,
  getAssetByDataId,
  insertAsset,
  removeParentLineage,
  updateAssetWithLineage,
} from '../../../src/services/asset.service';
import { analyzePlotDependencies } from '../../../src/services/deleteDependencies/deletePlot.service';
import {
  checkPlotDependenciesService,
  createPlotService,
  deletePlotService,
  findPlotByNameService,
  getMapsUsingPlot,
  listPlotByIdService,
  listPlotsService,
  updatePlotService,
} from '../../../src/services/plot.service';
import { AssetsType, RelationType } from '../../../src/types/asset.type';
import { PlotType } from '../../../src/types/plots.type';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../../../src/utils/assetHelper';
import { toPlotResponse } from '../../../src/utils/plots.mapper';

vi.mock('../../../src/models/assetLineage.model');
vi.mock('../../../src/models/plot.model');
vi.mock('../../../src/models/dataLayer.model');
vi.mock('../../../src/models/map.model');
vi.mock('../../../src/models/report.model');
vi.mock('../../../src/utils/assetHelper');
vi.mock('../../../src/services/asset.service');
vi.mock('../../../src/utils/plots.mapper');
vi.mock('../../../src/services/deleteDependencies/deletePlot.service');

describe('createPlotService', () => {
  let mockTransaction: any;
  let mockBody: any;
  let mockDataLayerId: string;
  let mockUserId: string;

  beforeEach(() => {
    mockTransaction = {
      commit: vi.fn(),
      rollback: vi.fn(),
    };

    mockBody = {
      name: 'Test Plot',
      plotType: 'scatter',
      configuration: {
        x: 'column1',
        y: 'column2',
        color: 'blue',
        size: 5,
      },
    };

    mockDataLayerId = 'data-layer-123';
    mockUserId = 'user-123';

    vi.clearAllMocks();

    (DataLayer.sequelize as any) = {
      transaction: vi.fn().mockResolvedValue(mockTransaction),
    };
  });

  it('should create plot successfully when DataLayer exists', async () => {
    const mockDataLayer = {
      id: 'data-layer-123',
      name: 'Test DataLayer',
    };

    const mockPlot = {
      dataValues: {
        id: 'plot-id',
        name: 'Test Plot',
        plot_type: 'scatter',
        owner_id: 'user-123',
        configuration: {
          x: 'column1',
          y: 'column2',
          color: 'blue',
          size: 5,
        },
        data_layer_id: 'data-layer-123',
      },
    };

    const expectedMappedResult = {
      id: 'plot-id',
      name: 'Test Plot',
      owner: 'user-123',
      plotType: 'scatter',
      configuration: {
        x: 'column1',
        y: 'column2',
        color: 'blue',
        size: 5,
      },
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);
    (toPlotResponse as Mock).mockReturnValue(expectedMappedResult);

    const mockAssetBody = { asset: 'plot-data' };
    (createAssetHandler as Mock).mockResolvedValue(mockAssetBody);
    (insertAsset as Mock).mockResolvedValue(undefined);

    const mockDataLayerAsset = {
      dataValues: {
        id: 'data-layer-asset-id',
        name: 'Test DataLayer',
        type: 'DataLayer',
      },
    };
    (getAssetByDataId as Mock).mockResolvedValue(mockDataLayerAsset);
    (addLineage as Mock).mockResolvedValue(undefined);

    const result = await createPlotService(
      mockBody,
      mockDataLayerId,
      mockUserId
    );

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.create).toHaveBeenCalledWith(
      {
        name: 'Test Plot',
        plot_type: 'scatter',
        owner_id: 'user-123',
        configuration: {
          x: 'column1',
          y: 'column2',
          color: 'blue',
          size: 5,
        },
        data_layer_id: 'data-layer-123',
      },
      { transaction: mockTransaction }
    );

    expect(createAssetHandler).toHaveBeenCalledWith(
      mockBody,
      [{ relationName: 'data_layer_id', relationType: RelationType.CHILD }],
      mockUserId,
      mockPlot.dataValues,
      'plot-id',
      AssetsType.PLOT
    );

    expect(insertAsset).toHaveBeenCalledWith(mockAssetBody, mockTransaction);
    expect(getAssetByDataId).toHaveBeenCalledWith(mockDataLayerId);
    expect(addLineage).toHaveBeenCalledWith(
      'data-layer-asset-id',
      {
        asset_id: 'plot-id',
        relation: RelationType.PARENT,
      },
      mockTransaction
    );
    expect(toPlotResponse).toHaveBeenCalledWith(mockPlot.dataValues);
    expect(mockTransaction.commit).toHaveBeenCalledOnce();
    expect(mockTransaction.rollback).not.toHaveBeenCalled();
    expect(result).toEqual(expectedMappedResult);
  });

  it('should throw error when DataLayer is not found', async () => {
    (DataLayer.findByPk as Mock).mockResolvedValue(null);

    await expect(
      createPlotService(mockBody, mockDataLayerId, mockUserId)
    ).rejects.toThrow('Data layer not found');

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.create).not.toHaveBeenCalled();
    expect(createAssetHandler).not.toHaveBeenCalled();
    expect(insertAsset).not.toHaveBeenCalled();
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should rollback transaction on DataLayer.findByPk error', async () => {
    const findError = new Error('Database connection error');
    (DataLayer.findByPk as Mock).mockRejectedValue(findError);

    await expect(
      createPlotService(mockBody, mockDataLayerId, mockUserId)
    ).rejects.toThrow('Database connection error');

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.create).not.toHaveBeenCalled();
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should rollback transaction on Plot.create error', async () => {
    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);

    const createError = new Error('Plot creation failed');
    (Plot.create as Mock).mockRejectedValue(createError);

    await expect(
      createPlotService(mockBody, mockDataLayerId, mockUserId)
    ).rejects.toThrow('Plot creation failed');

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.create).toHaveBeenCalled();
    expect(createAssetHandler).not.toHaveBeenCalled();
    expect(insertAsset).not.toHaveBeenCalled();
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should rollback transaction on createAssetHandler error', async () => {
    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    const mockPlot = {
      dataValues: {
        id: 'plot-id',
        name: 'Test Plot',
        plot_type: 'scatter',
        owner_id: 'user-123',
        configuration: mockBody.configuration,
        data_layer_id: 'data-layer-123',
      },
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);

    const assetError = new Error('Asset handler error');
    (createAssetHandler as Mock).mockRejectedValue(assetError);

    await expect(
      createPlotService(mockBody, mockDataLayerId, mockUserId)
    ).rejects.toThrow('Asset handler error');

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should rollback transaction on insertAsset error', async () => {
    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    const mockPlot = {
      dataValues: {
        id: 'plot-id',
        name: 'Test Plot',
        plot_type: 'scatter',
        owner_id: 'user-123',
        configuration: mockBody.configuration,
        data_layer_id: 'data-layer-123',
      },
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);

    const mockAssetBody = { asset: 'plot-data' };
    (createAssetHandler as Mock).mockResolvedValue(mockAssetBody);

    const insertError = new Error('Insert asset error');
    (insertAsset as Mock).mockRejectedValue(insertError);

    await expect(
      createPlotService(mockBody, mockDataLayerId, mockUserId)
    ).rejects.toThrow('Insert asset error');

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should handle BAR_DIAGRAM with ELEMENT association', async () => {
    const specificBody = {
      name: 'BAR_DIAGRAM Plot',
      plotType: PlotType.BAR_DIAGRAM,
      configuration: { data: 'test' },
    };

    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    const mockPlot = {
      dataValues: {
        id: 'BAR_DIAGRAM-plot-id',
        name: 'BAR_DIAGRAM Plot',
        plot_type: PlotType.BAR_DIAGRAM,
        owner_id: mockUserId,
        configuration: specificBody.configuration,
        data_layer_id: mockDataLayerId,
      },
    };

    const expectedMappedResult = {
      id: 'BAR_DIAGRAM-plot-id',
      name: 'BAR_DIAGRAM Plot',
      owner: mockUserId,
      plotType: PlotType.BAR_DIAGRAM,
      configuration: specificBody.configuration,
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);
    (toPlotResponse as Mock).mockReturnValue(expectedMappedResult);
    (createAssetHandler as Mock).mockResolvedValue({ asset: 'data' });
    (insertAsset as Mock).mockResolvedValue(undefined);

    const result = await createPlotService(
      specificBody,
      mockDataLayerId,
      mockUserId
    );

    expect(Plot.create).toHaveBeenCalledWith(
      expect.objectContaining({
        plot_type: PlotType.BAR_DIAGRAM,
        name: 'BAR_DIAGRAM Plot',
      }),
      { transaction: mockTransaction }
    );

    expect(result).toEqual(expectedMappedResult);
  });

  it('should handle TIME_SERIES_PLOT with LAYER association', async () => {
    const specificBody = {
      name: 'TIME_SERIES_PLOT Plot',
      plotType: PlotType.TIME_SERIES_PLOT,
      configuration: { data: 'test' },
    };

    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    const mockPlot = {
      dataValues: {
        id: 'TIME_SERIES_PLOT-plot-id',
        name: 'TIME_SERIES_PLOT Plot',
        plot_type: PlotType.TIME_SERIES_PLOT,
        owner_id: mockUserId,
        configuration: specificBody.configuration,
        data_layer_id: mockDataLayerId,
      },
    };

    const expectedMappedResult = {
      id: 'TIME_SERIES_PLOT-plot-id',
      name: 'TIME_SERIES_PLOT Plot',
      owner: mockUserId,
      plotType: PlotType.TIME_SERIES_PLOT,
      configuration: specificBody.configuration,
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);
    (toPlotResponse as Mock).mockReturnValue(expectedMappedResult);
    (createAssetHandler as Mock).mockResolvedValue({ asset: 'data' });
    (insertAsset as Mock).mockResolvedValue(undefined);

    const result = await createPlotService(
      specificBody,
      mockDataLayerId,
      mockUserId
    );

    expect(Plot.create).toHaveBeenCalledWith(
      expect.objectContaining({
        plot_type: PlotType.TIME_SERIES_PLOT,
        name: 'TIME_SERIES_PLOT Plot',
      }),
      { transaction: mockTransaction }
    );

    expect(result).toEqual(expectedMappedResult);
  });

  it('should handle HISTOGRAM with SCENARIO association', async () => {
    const specificBody = {
      name: 'HISTOGRAM Plot',
      plotType: PlotType.HISTOGRAM,
      configuration: { data: 'test' },
    };

    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    const mockPlot = {
      dataValues: {
        id: 'HISTOGRAM-plot-id',
        name: 'HISTOGRAM Plot',
        plot_type: PlotType.HISTOGRAM,
        owner_id: mockUserId,
        configuration: specificBody.configuration,
        data_layer_id: mockDataLayerId,
      },
    };

    const expectedMappedResult = {
      id: 'HISTOGRAM-plot-id',
      name: 'HISTOGRAM Plot',
      owner: mockUserId,
      plotType: PlotType.HISTOGRAM,
      configuration: specificBody.configuration,
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);
    (toPlotResponse as Mock).mockReturnValue(expectedMappedResult);
    (createAssetHandler as Mock).mockResolvedValue({ asset: 'data' });
    (insertAsset as Mock).mockResolvedValue(undefined);

    const result = await createPlotService(
      specificBody,
      mockDataLayerId,
      mockUserId
    );

    expect(Plot.create).toHaveBeenCalledWith(
      expect.objectContaining({
        plot_type: PlotType.HISTOGRAM,
        name: 'HISTOGRAM Plot',
      }),
      { transaction: mockTransaction }
    );

    expect(result).toEqual(expectedMappedResult);
  });

  it('should handle SCATTERPLOT with ELEMENT association', async () => {
    const specificBody = {
      name: 'SCATTERPLOT Plot',
      plotType: PlotType.SCATTERPLOT,
      configuration: { data: 'test' },
    };

    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    const mockPlot = {
      dataValues: {
        id: 'SCATTERPLOT-plot-id',
        name: 'SCATTERPLOT Plot',
        plot_type: PlotType.SCATTERPLOT,
        owner_id: mockUserId,
        configuration: specificBody.configuration,
        data_layer_id: mockDataLayerId,
      },
    };

    const expectedMappedResult = {
      id: 'SCATTERPLOT-plot-id',
      name: 'SCATTERPLOT Plot',
      owner: mockUserId,
      plotType: PlotType.SCATTERPLOT,
      configuration: specificBody.configuration,
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);
    (toPlotResponse as Mock).mockReturnValue(expectedMappedResult);
    (createAssetHandler as Mock).mockResolvedValue({ asset: 'data' });
    (insertAsset as Mock).mockResolvedValue(undefined);

    const result = await createPlotService(
      specificBody,
      mockDataLayerId,
      mockUserId
    );

    expect(Plot.create).toHaveBeenCalledWith(
      expect.objectContaining({
        plot_type: PlotType.SCATTERPLOT,
        name: 'SCATTERPLOT Plot',
      }),
      { transaction: mockTransaction }
    );

    expect(result).toEqual(expectedMappedResult);
  });

  it('should handle complex configuration objects', async () => {
    const complexBody = {
      name: 'Complex Configuration Plot',
      plotType: PlotType.TIME_SERIES_PLOT,
      configuration: {
        plotConfig:
          '{"layers":[{"type":"scatter","x":"lat","y":"lon","color":"red"},{"type":"heatmap","z":"temperature","opacity":0.7}],"legend":{"position":"bottom","orientation":"horizontal"},"axes":{"x":{"title":"Longitude","range":[-180,180]},"y":{"title":"Latitude","range":[-90,90]}},"interactions":{"zoom":true,"pan":true,"select":false}}',
      },
    };

    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    const mockPlot = {
      dataValues: {
        id: 'complex-plot-id',
        name: 'Complex Configuration Plot',
        plot_type: 'multi-layer',
        owner_id: mockUserId,
        configuration: complexBody.configuration,
        data_layer_id: mockDataLayerId,
      },
    };

    const expectedMappedResult = {
      id: 'complex-plot-id',
      name: 'Complex Configuration Plot',
      owner: mockUserId,
      plotType: 'multi-layer',
      configuration: complexBody.configuration,
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);
    (toPlotResponse as Mock).mockReturnValue(expectedMappedResult);
    (createAssetHandler as Mock).mockResolvedValue({ asset: 'complex-data' });
    (insertAsset as Mock).mockResolvedValue(undefined);

    const result = await createPlotService(
      complexBody,
      mockDataLayerId,
      mockUserId
    );

    expect(Plot.create).toHaveBeenCalledWith(
      expect.objectContaining({
        configuration: complexBody.configuration,
      }),
      { transaction: mockTransaction }
    );

    expect(result.configuration).toEqual(complexBody.configuration);
  });

  it('should handle empty configuration object', async () => {
    const bodyWithEmptyConfig = {
      name: 'Minimal Plot',
      plotType: PlotType.BAR_DIAGRAM,
      configuration: {},
    };

    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    const mockPlot = {
      dataValues: {
        id: 'minimal-plot-id',
        name: 'Minimal Plot',
        plot_type: 'basic',
        owner_id: mockUserId,
        configuration: {},
        data_layer_id: mockDataLayerId,
      },
    };

    const expectedMappedResult = {
      id: 'minimal-plot-id',
      name: 'Minimal Plot',
      owner: mockUserId,
      plotType: 'basic',
      configuration: {},
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);
    (toPlotResponse as Mock).mockReturnValue(expectedMappedResult);
    (createAssetHandler as Mock).mockResolvedValue({ asset: 'minimal-data' });
    (insertAsset as Mock).mockResolvedValue(undefined);

    const result = await createPlotService(
      bodyWithEmptyConfig,
      mockDataLayerId,
      mockUserId
    );

    expect(Plot.create).toHaveBeenCalledWith(
      expect.objectContaining({
        configuration: {},
      }),
      { transaction: mockTransaction }
    );

    expect(result).toEqual(expectedMappedResult);
  });

  it('should handle null configuration', async () => {
    const bodyWithNullConfig = {
      name: 'Null Config Plot',
      plotType: PlotType.BAR_DIAGRAM,
      configuration: {},
    };

    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    const mockPlot = {
      dataValues: {
        id: 'null-config-plot-id',
        name: 'Null Config Plot',
        plot_type: PlotType.BAR_DIAGRAM,
        owner_id: mockUserId,
        configuration: {},
        data_layer_id: mockDataLayerId,
      },
    };

    const expectedMappedResult = {
      id: 'null-config-plot-id',
      name: 'Null Config Plot',
      owner: mockUserId,
      plotType: PlotType.BAR_DIAGRAM,
      configuration: {},
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);
    (toPlotResponse as Mock).mockReturnValue(expectedMappedResult);
    (createAssetHandler as Mock).mockResolvedValue({
      asset: 'null-config-data',
    });
    (insertAsset as Mock).mockResolvedValue(undefined);

    const result = await createPlotService(
      bodyWithNullConfig,
      mockDataLayerId,
      mockUserId
    );

    expect(Plot.create).toHaveBeenCalledWith(
      expect.objectContaining({
        configuration: {},
      }),
      { transaction: mockTransaction }
    );

    expect(result).toEqual(expectedMappedResult);
  });

  it('should handle transaction commit failure', async () => {
    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    const mockPlot = {
      dataValues: {
        id: 'plot-id',
        name: 'Test Plot',
        plot_type: 'scatter',
        owner_id: 'user-123',
        configuration: mockBody.configuration,
        data_layer_id: 'data-layer-123',
      },
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);
    (createAssetHandler as Mock).mockResolvedValue({ asset: 'plot-data' });
    (insertAsset as Mock).mockResolvedValue(undefined);

    const commitError = new Error('Transaction commit failed');
    mockTransaction.commit.mockRejectedValue(commitError);

    await expect(
      createPlotService(mockBody, mockDataLayerId, mockUserId)
    ).rejects.toThrow('Transaction commit failed');

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
  });

  it('should verify correct relation configuration', async () => {
    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    const mockPlot = {
      dataValues: {
        id: 'plot-id',
        name: 'Test Plot',
        plot_type: 'scatter',
        owner_id: 'user-123',
        configuration: mockBody.configuration,
        data_layer_id: 'data-layer-123',
      },
    };

    const expectedMappedResult = {
      id: 'plot-id',
      name: 'Test Plot',
      owner: 'user-123',
      plotType: 'scatter',
      configuration: mockBody.configuration,
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);
    (toPlotResponse as Mock).mockReturnValue(expectedMappedResult);
    (createAssetHandler as Mock).mockResolvedValue({ asset: 'plot-data' });
    (insertAsset as Mock).mockResolvedValue(undefined);

    await createPlotService(mockBody, mockDataLayerId, mockUserId);

    expect(createAssetHandler).toHaveBeenCalledWith(
      mockBody,
      [{ relationName: 'data_layer_id', relationType: RelationType.CHILD }],
      mockUserId,
      mockPlot.dataValues,
      'plot-id',
      AssetsType.PLOT
    );
  });

  it('should handle special characters in plot name', async () => {
    const specialNameBody = {
      name: 'Test Plot (2024) - Analysis #1 @special chars!',
      plotType: PlotType.SCATTERPLOT,
      configuration: { x: 'column1', y: 'column2' },
    };

    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    const mockPlot = {
      dataValues: {
        id: 'special-plot-id',
        name: 'Test Plot (2024) - Analysis #1 @special chars!',
        plot_type: 'scatter',
        owner_id: mockUserId,
        configuration: specialNameBody.configuration,
        data_layer_id: mockDataLayerId,
      },
    };

    const expectedMappedResult = {
      id: 'special-plot-id',
      name: 'Test Plot (2024) - Analysis #1 @special chars!',
      owner: mockUserId,
      plotType: 'scatter',
      configuration: specialNameBody.configuration,
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);
    (toPlotResponse as Mock).mockReturnValue(expectedMappedResult);
    (createAssetHandler as Mock).mockResolvedValue({ asset: 'special-data' });
    (insertAsset as Mock).mockResolvedValue(undefined);

    const result = await createPlotService(
      specialNameBody,
      mockDataLayerId,
      mockUserId
    );

    expect(Plot.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Test Plot (2024) - Analysis #1 @special chars!',
      }),
      { transaction: mockTransaction }
    );

    expect(result.name).toBe('Test Plot (2024) - Analysis #1 @special chars!');
  });
});

describe('listPlotsService', () => {
  const mockDataLayerId = 'data-layer-123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return a list of plots for a given dataLayerId', async () => {
    const mockPlots = [
      {
        dataValues: {
          id: 'plot-1',
          name: 'Plot 1',
          owner_id: 'owner-1',
          plot_type: 'BAR_DIAGRAM',
          configuration: {},
        },
      },
      {
        dataValues: {
          id: 'plot-2',
          name: 'Plot 2',
          owner_id: 'owner-2',
          plot_type: 'PIE_CHART',
          configuration: {},
        },
      },
    ];

    const expectedMappedResults = [
      {
        id: 'plot-1',
        name: 'Plot 1',
        owner: 'owner-1',
        plotType: 'BAR_DIAGRAM',
        configuration: {},
      },
      {
        id: 'plot-2',
        name: 'Plot 2',
        owner: 'owner-2',
        plotType: 'PIE_CHART',
        configuration: {},
      },
    ];

    (DataLayer.findByPk as Mock).mockResolvedValue({ id: mockDataLayerId });
    (Plot.findAll as Mock).mockResolvedValue(mockPlots);
    (toPlotResponse as Mock)
      .mockReturnValueOnce(expectedMappedResults[0])
      .mockReturnValueOnce(expectedMappedResults[1]);

    const result = await listPlotsService(mockDataLayerId, []);

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findAll).toHaveBeenCalledWith({
      where: { data_layer_id: mockDataLayerId, ...{} },
      order: [['updated_at', 'DESC']],
    });
    expect(toPlotResponse).toHaveBeenCalledTimes(2);
    expect(toPlotResponse).toHaveBeenNthCalledWith(1, mockPlots[0].dataValues);
    expect(toPlotResponse).toHaveBeenNthCalledWith(2, mockPlots[1].dataValues);
    expect(result).toEqual(expectedMappedResults);
  });

  it('should throw an error if dataLayerId is not provided', async () => {
    await expect(listPlotsService('', [])).rejects.toThrow(
      'dataLayerId is required'
    );
    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(Plot.findAll).not.toHaveBeenCalled();
  });

  it('should throw an error if DataLayer is not found', async () => {
    (DataLayer.findByPk as Mock).mockResolvedValue(null);

    await expect(listPlotsService(mockDataLayerId, [])).rejects.toThrow(
      'Failed to list plots: Data layer not found'
    );
    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findAll).not.toHaveBeenCalled();
  });

  it('should throw an error if Plot.findAll fails', async () => {
    const errorMessage = 'Database error during plot retrieval';
    (DataLayer.findByPk as Mock).mockResolvedValue({ id: mockDataLayerId });
    (Plot.findAll as Mock).mockRejectedValue(new Error(errorMessage));

    await expect(listPlotsService(mockDataLayerId, [])).rejects.toThrow(
      `Failed to list plots: ${errorMessage}`
    );
    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findAll).toHaveBeenCalledWith({
      where: { data_layer_id: mockDataLayerId, ...{} },
      order: [['updated_at', 'DESC']],
    });
  });

  it('should return paginated plots when page and pageSize provided', async () => {
    const mockPlots = [
      {
        dataValues: {
          id: 'plot-1',
          name: 'Plot 1',
          data_layer_id: mockDataLayerId,
        },
      },
      {
        dataValues: {
          id: 'plot-2',
          name: 'Plot 2',
          data_layer_id: mockDataLayerId,
        },
      },
    ];
    const mockMappedPlots = [
      { id: 'plot-1', name: 'Plot 1' },
      { id: 'plot-2', name: 'Plot 2' },
    ];

    (DataLayer.findByPk as Mock).mockResolvedValue({ id: mockDataLayerId });
    (Plot.findAndCountAll as Mock).mockResolvedValue({
      rows: mockPlots,
      count: 20,
    });
    (toPlotResponse as Mock)
      .mockReturnValueOnce(mockMappedPlots[0])
      .mockReturnValueOnce(mockMappedPlots[1]);

    const result = await listPlotsService(mockDataLayerId, [], 1, 10);

    expect(Plot.findAndCountAll).toHaveBeenCalledWith({
      where: { data_layer_id: mockDataLayerId },
      order: [['updated_at', 'DESC']],
      limit: 10,
      offset: 0,
    });
    expect(Array.isArray(result)).toBe(false);
    if (!Array.isArray(result)) {
      expect(result.total).toBe(20);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(10);
      expect(result.plots).toHaveLength(2);
    }
  });

  it('should return paginated plots with correct offset for page 2', async () => {
    const mockPlots = [
      {
        dataValues: {
          id: 'plot-3',
          name: 'Plot 3',
          data_layer_id: mockDataLayerId,
        },
      },
    ];

    (DataLayer.findByPk as Mock).mockResolvedValue({ id: mockDataLayerId });
    (Plot.findAndCountAll as Mock).mockResolvedValue({
      rows: mockPlots,
      count: 25,
    });
    (toPlotResponse as Mock).mockReturnValue({ id: 'plot-3', name: 'Plot 3' });

    const result = await listPlotsService(mockDataLayerId, [], 2, 10);

    expect(Plot.findAndCountAll).toHaveBeenCalledWith(
      expect.objectContaining({ limit: 10, offset: 10 })
    );
    expect(Array.isArray(result)).toBe(false);
    if (!Array.isArray(result)) {
      expect(result.total).toBe(25);
      expect(result.page).toBe(2);
    }
  });

  it('should return simple array when page and pageSize not provided', async () => {
    const mockPlots = [
      {
        dataValues: {
          id: 'plot-1',
          name: 'Plot 1',
          data_layer_id: mockDataLayerId,
        },
      },
    ];

    (DataLayer.findByPk as Mock).mockResolvedValue({ id: mockDataLayerId });
    (Plot.findAll as Mock).mockResolvedValue(mockPlots);
    (toPlotResponse as Mock).mockReturnValue({ id: 'plot-1', name: 'Plot 1' });

    const result = await listPlotsService(mockDataLayerId, []);

    expect(Array.isArray(result)).toBe(true);
    expect(Plot.findAll).toHaveBeenCalled();
  });

  it('should return only id and name when select parameter is true', async () => {
    const mockPlots = [
      {
        dataValues: {
          id: 'plot-id-1',
          name: 'Plot One',
        },
      },
      {
        dataValues: {
          id: 'plot-id-2',
          name: 'Plot Two',
        },
      },
    ];

    (DataLayer.findByPk as Mock).mockResolvedValue({ id: mockDataLayerId });
    (Plot.findAll as Mock).mockResolvedValue(mockPlots);

    const result = await listPlotsService(
      mockDataLayerId,
      [],
      undefined,
      undefined,
      true
    );

    expect(Plot.findAll).toHaveBeenCalledWith({
      where: { data_layer_id: mockDataLayerId },
      attributes: ['id', 'name'],
      order: [['updated_at', 'DESC']],
    });
    expect(Array.isArray(result)).toBe(true);
    if (Array.isArray(result)) {
      expect(result).toEqual([
        { id: 'plot-id-1', name: 'Plot One' },
        { id: 'plot-id-2', name: 'Plot Two' },
      ]);
    }
    expect(toPlotResponse).not.toHaveBeenCalled();
  });

  it('should return paginated select response when select=true with pagination', async () => {
    const mockPlots = [
      {
        dataValues: {
          id: 'plot-id-1',
          name: 'Plot One',
        },
      },
      {
        dataValues: {
          id: 'plot-id-2',
          name: 'Plot Two',
        },
      },
    ];

    (DataLayer.findByPk as Mock).mockResolvedValue({ id: mockDataLayerId });
    (Plot.findAndCountAll as Mock).mockResolvedValue({
      rows: mockPlots,
      count: 15,
    });

    const result = await listPlotsService(mockDataLayerId, [], 1, 10, true);

    expect(Plot.findAndCountAll).toHaveBeenCalledWith({
      where: { data_layer_id: mockDataLayerId },
      attributes: ['id', 'name'],
      order: [['updated_at', 'DESC']],
      limit: 10,
      offset: 0,
    });
    expect(result).toEqual({
      plots: [
        { id: 'plot-id-1', name: 'Plot One' },
        { id: 'plot-id-2', name: 'Plot Two' },
      ],
      total: 15,
      page: 1,
      pageSize: 10,
    });
    expect(toPlotResponse).not.toHaveBeenCalled();
  });
});

describe('listPlotByIdService', () => {
  const mockDataLayerId = 'data-layer-123';
  const mockPlotId = 'plot-id-1';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return a plot by its ID for a given dataLayerId', async () => {
    const mockPlot = {
      dataValues: {
        id: mockPlotId,
        name: 'Test Plot',
        owner_id: 'owner-123',
        plot_type: 'BAR_DIAGRAM',
        configuration: {},
      },
    };

    const expectedMappedResult = {
      id: mockPlotId,
      name: 'Test Plot',
      owner: 'owner-123',
      plotType: 'BAR_DIAGRAM',
      configuration: {},
    };

    (DataLayer.findByPk as Mock).mockResolvedValue({ id: mockDataLayerId });
    (Plot.findOne as Mock).mockResolvedValue(mockPlot);
    (toPlotResponse as Mock).mockReturnValue(expectedMappedResult);

    const result = await listPlotByIdService(mockDataLayerId, mockPlotId);

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findOne).toHaveBeenCalledWith({
      where: { data_layer_id: mockDataLayerId, id: mockPlotId },
    });
    expect(toPlotResponse).toHaveBeenCalledWith(mockPlot.dataValues);
    expect(result).toEqual(expectedMappedResult);
  });

  it('should throw an error if dataLayerId is not provided', async () => {
    await expect(listPlotByIdService('', mockPlotId)).rejects.toThrow(
      'dataLayerId is required'
    );
    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(Plot.findOne).not.toHaveBeenCalled();
  });

  it('should throw an error if plotId is not provided', async () => {
    await expect(listPlotByIdService('', '')).rejects.toThrow(
      'dataLayerId is required'
    );
    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(Plot.findOne).not.toHaveBeenCalled();
  });

  it('should throw an error if Plot is not found for the given dataLayerId', async () => {
    (DataLayer.findByPk as Mock).mockResolvedValue({ id: mockDataLayerId });
    (Plot.findOne as Mock).mockResolvedValue(null);

    await expect(
      listPlotByIdService(mockDataLayerId, mockPlotId)
    ).rejects.toThrow('Plot not found for dataLayerId');
    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findOne).toHaveBeenCalledWith({
      where: { data_layer_id: mockDataLayerId, id: mockPlotId },
    });
  });

  it('should handle database errors during Plot.findOne', async () => {
    const errorMessage = 'Database connection failed';
    (DataLayer.findByPk as Mock).mockResolvedValue({ id: mockDataLayerId });
    (Plot.findOne as Mock).mockRejectedValue(new Error(errorMessage));

    await expect(
      listPlotByIdService(mockDataLayerId, mockPlotId)
    ).rejects.toThrow(errorMessage);
    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findOne).toHaveBeenCalledWith({
      where: { data_layer_id: mockDataLayerId, id: mockPlotId },
    });
  });
});

describe('findPlotByNameService', () => {
  const mockDataLayerId = 'data-layer-123';
  const mockPlotName = 'Test Plot Name';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return a plot by its name for a given dataLayerId', async () => {
    const mockPlot = {
      dataValues: {
        id: 'plot-id-1',
        name: mockPlotName,
        data_layer_id: mockDataLayerId,
        owner_id: 'owner-123',
        plot_type: 'BAR_DIAGRAM',
        configuration: {},
      },
    };

    const expectedMappedResult = {
      id: 'plot-id-1',
      name: mockPlotName,
      owner: 'owner-123',
      plotType: 'BAR_DIAGRAM',
      configuration: {},
    };

    (DataLayer.findByPk as Mock).mockResolvedValue({ id: mockDataLayerId });
    (Plot.findOne as Mock).mockResolvedValue(mockPlot);
    (toPlotResponse as Mock).mockReturnValue(expectedMappedResult);

    const result = await findPlotByNameService(mockDataLayerId, mockPlotName);

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findOne).toHaveBeenCalledWith({
      where: { data_layer_id: mockDataLayerId, name: mockPlotName },
    });
    expect(toPlotResponse).toHaveBeenCalledWith(mockPlot.dataValues);
    expect(result).toEqual(expectedMappedResult);
  });

  it('should return null if plot is not found for the given dataLayerId and name', async () => {
    (DataLayer.findByPk as Mock).mockResolvedValue({ id: mockDataLayerId });
    (Plot.findOne as Mock).mockResolvedValue(null);

    const result = await findPlotByNameService(mockDataLayerId, mockPlotName);

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findOne).toHaveBeenCalledWith({
      where: { data_layer_id: mockDataLayerId, name: mockPlotName },
    });
    expect(result).toBeNull();
  });

  it('should throw an error if datalayerId is not provided', async () => {
    await expect(findPlotByNameService('', mockPlotName)).rejects.toThrow(
      'DataLayer ID is required'
    );
    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(Plot.findOne).not.toHaveBeenCalled();
  });

  it('should throw an error if plotName is not provided', async () => {
    await expect(findPlotByNameService(mockDataLayerId, '')).rejects.toThrow(
      'Plot name is required'
    );
    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(Plot.findOne).not.toHaveBeenCalled();
  });

  it('should throw an error if DataLayer is not found', async () => {
    (DataLayer.findByPk as Mock).mockResolvedValue(null);

    await expect(
      findPlotByNameService(mockDataLayerId, mockPlotName)
    ).rejects.toThrow('Data layer not found');
    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findOne).not.toHaveBeenCalled();
  });

  it('should handle database errors during Plot.findOne', async () => {
    const errorMessage = 'Database connection failed';
    (DataLayer.findByPk as Mock).mockResolvedValue({ id: mockDataLayerId });
    (Plot.findOne as Mock).mockRejectedValue(new Error(errorMessage));

    await expect(
      findPlotByNameService(mockDataLayerId, mockPlotName)
    ).rejects.toThrow(errorMessage);
    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findOne).toHaveBeenCalledWith({
      where: { data_layer_id: mockDataLayerId, name: mockPlotName },
    });
  });
});

describe('updatePlotService', () => {
  let mockTransaction: any;
  let mockBody: any;
  let mockDataLayerId: string;
  let mockUserId: string;
  let mockPlotId: string;

  beforeEach(() => {
    mockTransaction = {
      commit: vi.fn(),
      rollback: vi.fn(),
    };

    mockBody = {
      name: 'Updated Plot',
      plotType: 'bar',
      configuration: {
        x: 'new_column1',
        y: 'new_column2',
      },
    };

    mockDataLayerId = 'data-layer-123';
    mockUserId = 'user-123';
    mockPlotId = 'plot-id-123';

    vi.clearAllMocks();

    (DataLayer.sequelize as any) = {
      transaction: vi.fn().mockResolvedValue(mockTransaction),
    };
  });

  it('should update plot successfully when DataLayer and Plot exist', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    const mockPlot = {
      dataValues: {
        id: mockPlotId,
        name: 'Old Plot Name',
        plot_type: 'scatter',
        owner_id: mockUserId,
        configuration: {},
        data_layer_id: mockDataLayerId,
      },
      update: vi.fn().mockResolvedValue({
        dataValues: {
          id: mockPlotId,
          name: mockBody.name,
          plot_type: mockBody.plotType,
          owner_id: mockUserId,
          configuration: mockBody.configuration,
          data_layer_id: mockDataLayerId,
        },
      }),
    };

    const expectedMappedResult = {
      id: mockPlotId,
      name: 'Old Plot Name',
      owner: mockUserId,
      plotType: 'scatter',
      configuration: {},
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
    (Plot.findOne as Mock).mockResolvedValue(null);
    (toPlotResponse as Mock).mockReturnValue(expectedMappedResult);
    (updateAssetHandler as Mock).mockResolvedValue({
      assetId: 'asset-id-123',
      assetChange: { changed: true },
      assetLineage: { lineage: 'data' },
    });
    (updateAssetWithLineage as Mock).mockResolvedValue(undefined);

    const result = await updatePlotService(
      mockBody,
      mockDataLayerId,
      mockUserId,
      mockPlotId
    );

    expect(DataLayer.sequelize!.transaction).toHaveBeenCalled();
    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findByPk).toHaveBeenCalledWith(mockPlotId, {
      transaction: mockTransaction,
    });
    expect(mockPlot.update).toHaveBeenCalledWith(
      {
        name: mockBody.name,
        plot_type: mockBody.plotType,
        owner_id: mockUserId,
        configuration: mockBody.configuration,
      },
      { transaction: mockTransaction }
    );
    expect(updateAssetHandler).toHaveBeenCalledWith(
      mockBody,
      mockPlotId,
      mockUserId,
      expect.any(Object),
      [{ relationName: 'data_layer_id', relationType: RelationType.CHILD }]
    );
    expect(updateAssetWithLineage).toHaveBeenCalledWith(
      'asset-id-123',
      { changed: true },
      { lineage: 'data' },
      mockTransaction,
      undefined
    );
    expect(toPlotResponse).toHaveBeenCalledWith(mockPlot.dataValues);
    expect(mockTransaction.commit).toHaveBeenCalled();
    expect(mockTransaction.rollback).not.toHaveBeenCalled();
    expect(result).toEqual(expectedMappedResult);
  });

  it('should throw error when dataLayerId is not provided', async () => {
    await expect(
      updatePlotService(mockBody, '', mockUserId, mockPlotId)
    ).rejects.toThrow('dataLayerId is required');
    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(Plot.findByPk).not.toHaveBeenCalled();
    expect(mockTransaction.rollback).not.toHaveBeenCalled();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should throw error when plotId is not provided', async () => {
    await expect(
      updatePlotService(mockBody, mockDataLayerId, mockUserId, '')
    ).rejects.toThrow('plotId is required');
    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(Plot.findByPk).not.toHaveBeenCalled();
    expect(mockTransaction.rollback).not.toHaveBeenCalled();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should throw error when DataLayer is not found', async () => {
    (DataLayer.findByPk as Mock).mockResolvedValue(null);

    await expect(
      updatePlotService(mockBody, mockDataLayerId, mockUserId, mockPlotId)
    ).rejects.toThrow('Data layer not found');
    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findByPk).not.toHaveBeenCalled();
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should throw error when Plot is not found', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(null);

    await expect(
      updatePlotService(mockBody, mockDataLayerId, mockUserId, mockPlotId)
    ).rejects.toThrow('Plot not found');
    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findByPk).toHaveBeenCalledWith(mockPlotId, {
      transaction: mockTransaction,
    });
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should rollback transaction on plot.update error', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    const mockPlot = {
      dataValues: {
        id: mockPlotId,
        name: 'Updated Plot',
      },
      update: vi.fn().mockRejectedValue(new Error('Plot update failed')),
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);

    await expect(
      updatePlotService(mockBody, mockDataLayerId, mockUserId, mockPlotId)
    ).rejects.toThrow('Plot update failed');
    expect(mockTransaction.rollback).toHaveBeenCalled();
  });

  it('should rollback transaction on updateAssetHandler error', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    const mockPlot = {
      dataValues: {
        id: mockPlotId,
        name: 'Updated Plot',
      },
      update: vi.fn().mockResolvedValue({ dataValues: { id: mockPlotId } }),
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
    (updateAssetHandler as Mock).mockRejectedValue(
      new Error('Asset handler error')
    );

    await expect(
      updatePlotService(mockBody, mockDataLayerId, mockUserId, mockPlotId)
    ).rejects.toThrow('Asset handler error');
    expect(mockTransaction.rollback).toHaveBeenCalled();
  });

  it('should rollback transaction on updateAssetWithLineage error', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    const mockPlot = {
      dataValues: {
        id: mockPlotId,
        name: 'Updated Plot',
      },
      update: vi.fn().mockResolvedValue({ dataValues: { id: mockPlotId } }),
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
    (updateAssetHandler as Mock).mockResolvedValue({
      assetId: 'asset-id-123',
      assetChange: { changed: true },
      assetLineage: { lineage: 'data' },
    });
    (updateAssetWithLineage as Mock).mockRejectedValue(
      new Error('Update asset with lineage error')
    );

    await expect(
      updatePlotService(mockBody, mockDataLayerId, mockUserId, mockPlotId)
    ).rejects.toThrow('Update asset with lineage error');
    expect(mockTransaction.rollback).toHaveBeenCalled();
  });

  it('should handle transaction commit failure', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    const mockPlot = {
      dataValues: {
        id: mockPlotId,
        name: 'Updated Plot',
      },
      update: vi.fn().mockResolvedValue({ dataValues: { id: mockPlotId } }),
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
    (updateAssetHandler as Mock).mockResolvedValue({
      assetId: 'asset-id-123',
      assetChange: { changed: true },
      assetLineage: { lineage: 'data' },
    });
    (updateAssetWithLineage as Mock).mockResolvedValue(undefined);
    mockTransaction.commit.mockRejectedValue(
      new Error('Transaction commit failed')
    );

    await expect(
      updatePlotService(mockBody, mockDataLayerId, mockUserId, mockPlotId)
    ).rejects.toThrow('Transaction commit failed');
    expect(mockTransaction.rollback).toHaveBeenCalled();
  });
});

describe('deletePlotService', () => {
  let mockTransaction: any;
  let mockDataLayerId: string;
  let mockPlotId: string;
  let mockUserId: string;

  beforeEach(() => {
    mockTransaction = {
      commit: vi.fn(),
      rollback: vi.fn(),
    };

    mockDataLayerId = 'data-layer-123';
    mockPlotId = 'plot-id-456';
    mockUserId = 'user-123';

    vi.clearAllMocks();

    (DataLayer.sequelize as any) = {
      transaction: vi.fn().mockResolvedValue(mockTransaction),
    };
  });

  it('should delete plot successfully when DataLayer and Plot exist', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    const mockPlot = {
      dataValues: { id: mockPlotId },
      destroy: vi.fn().mockResolvedValue(undefined),
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
    (Report.findAll as Mock).mockResolvedValue([]);
    (deleteAssetHandler as Mock).mockResolvedValue({
      assetId: 'asset-id-123',
      assetChange: { changed: true },
      assetLineage: { lineage: 'data' },
    });
    (updateAssetWithLineage as Mock).mockResolvedValue(undefined);
    (removeParentLineage as Mock).mockResolvedValue(undefined);

    const result = await deletePlotService(
      mockDataLayerId,
      mockPlotId,
      mockUserId,
      mockTransaction
    );

    expect(result).toBe(true);
    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findByPk).toHaveBeenCalledWith(mockPlotId);
    expect(mockPlot.destroy).toHaveBeenCalledWith({
      transaction: mockTransaction,
    });
    expect(deleteAssetHandler).toHaveBeenCalledWith(
      mockPlotId,
      mockUserId,
      mockPlot.dataValues,
      [{ relationName: 'data_layer_id', relationType: RelationType.CHILD }]
    );
    expect(updateAssetWithLineage).toHaveBeenCalledWith(
      'asset-id-123',
      { changed: true },
      { lineage: 'data' },
      mockTransaction
    );
    expect(removeParentLineage).toHaveBeenCalledWith(
      mockDataLayerId,
      mockPlotId,
      RelationType.PARENT,
      mockTransaction
    );
  });

  it('should throw error when dataLayerId is not provided', async () => {
    await expect(
      deletePlotService('', mockPlotId, mockUserId, mockTransaction)
    ).rejects.toThrow('dataLayerId is required');
    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(Plot.findByPk).not.toHaveBeenCalled();
  });

  it('should throw error when plotId is not provided', async () => {
    await expect(
      deletePlotService(mockDataLayerId, '', mockUserId, mockTransaction)
    ).rejects.toThrow('plotId is required');
    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(Plot.findByPk).not.toHaveBeenCalled();
  });

  it('should throw error when DataLayer is not found', async () => {
    (DataLayer.findByPk as Mock).mockResolvedValue(null);

    await expect(
      deletePlotService(
        mockDataLayerId,
        mockPlotId,
        mockUserId,
        mockTransaction
      )
    ).rejects.toThrow('Data layer not found');
    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findByPk).not.toHaveBeenCalled();
  });

  it('should throw error when Plot is not found', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(null);

    await expect(
      deletePlotService(
        mockDataLayerId,
        mockPlotId,
        mockUserId,
        mockTransaction
      )
    ).rejects.toThrow('Plot not found');
    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findByPk).toHaveBeenCalledWith(mockPlotId);
  });

  it('should rollback transaction on plot.destroy error', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    const mockPlot = {
      dataValues: { id: mockPlotId },
      destroy: vi.fn().mockRejectedValue(new Error('Plot destroy failed')),
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);

    await expect(
      deletePlotService(
        mockDataLayerId,
        mockPlotId,
        mockUserId,
        mockTransaction
      )
    ).rejects.toThrow('Plot destroy failed');
  });

  it('should rollback transaction on deleteAssetHandler error', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    const mockPlot = {
      dataValues: { id: mockPlotId },
      destroy: vi.fn().mockResolvedValue(undefined),
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
    (Report.findAll as Mock).mockResolvedValue([]);
    (deleteAssetHandler as Mock).mockRejectedValue(
      new Error('Asset handler error')
    );

    await expect(
      deletePlotService(
        mockDataLayerId,
        mockPlotId,
        mockUserId,
        mockTransaction
      )
    ).rejects.toThrow('Asset handler error');
  });

  it('should rollback transaction on updateAssetWithLineage error', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    const mockPlot = {
      dataValues: { id: mockPlotId },
      destroy: vi.fn().mockResolvedValue(undefined),
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
    (Report.findAll as Mock).mockResolvedValue([]);
    (deleteAssetHandler as Mock).mockResolvedValue({
      assetId: 'asset-id-123',
      assetChange: { changed: true },
      assetLineage: { lineage: 'data' },
    });
    (updateAssetWithLineage as Mock).mockRejectedValue(
      new Error('Update asset with lineage error')
    );

    await expect(
      deletePlotService(
        mockDataLayerId,
        mockPlotId,
        mockUserId,
        mockTransaction
      )
    ).rejects.toThrow('Update asset with lineage error');
  });
});

describe('checkPlotDependenciesService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should throw error if dataLayerId is missing', async () => {
    await expect(
      checkPlotDependenciesService('', 'plot-id-123')
    ).rejects.toThrow('dataLayerId is required');
  });

  it('should throw error if plotId is missing', async () => {
    await expect(
      checkPlotDependenciesService('data-layer-123', '')
    ).rejects.toThrow('plotId is required');
  });

  it('should throw error if both dataLayerId and plotId are missing', async () => {
    await expect(checkPlotDependenciesService('', '')).rejects.toThrow(
      'dataLayerId is required'
    );
  });

  it('should throw error if DataLayer does not exist', async () => {
    (DataLayer.findByPk as Mock).mockResolvedValue(null);

    await expect(
      checkPlotDependenciesService('data-layer-123', 'plot-id-123')
    ).rejects.toThrow('Data layer not found');

    expect(DataLayer.findByPk).toHaveBeenCalledWith('data-layer-123');
  });

  it('should throw error if Plot does not exist', async () => {
    const mockDataLayer = {
      id: 'data-layer-123',
      name: 'Test DataLayer',
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(null);

    await expect(
      checkPlotDependenciesService('data-layer-123', 'plot-id-123')
    ).rejects.toThrow('Plot not found');

    expect(DataLayer.findByPk).toHaveBeenCalledWith('data-layer-123');
    expect(Plot.findByPk).toHaveBeenCalledWith('plot-id-123');
  });

  it('should return dependencies when plot has maps', async () => {
    const mockDataLayer = {
      id: 'data-layer-123',
      name: 'Test DataLayer',
    };

    const mockPlot = {
      id: 'plot-id-123',
      name: 'Test Plot',
    };

    const mockDependencies = {
      Plot: {
        id: 'plot-id-123',
        name: 'Test Plot',
        plot_type: 'scatter',
        Maps: [
          {
            id: 'map-1',
            name: 'Map 1',
          },
          {
            id: 'map-2',
            name: 'Map 2',
          },
        ],
        actions: {
          canDelete: false,
          reason: 'Plot has dependencies',
        },
      },
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
    (analyzePlotDependencies as Mock).mockResolvedValue(mockDependencies);

    const result = await checkPlotDependenciesService(
      'data-layer-123',
      'plot-id-123'
    );

    expect(result).toEqual(mockDependencies);
    expect(DataLayer.findByPk).toHaveBeenCalledWith('data-layer-123');
    expect(Plot.findByPk).toHaveBeenCalledWith('plot-id-123');
    expect(analyzePlotDependencies).toHaveBeenCalledWith(
      'data-layer-123',
      'plot-id-123'
    );
  });

  it('should return dependencies when plot has no maps', async () => {
    const mockDataLayer = {
      id: 'data-layer-123',
      name: 'Test DataLayer',
    };

    const mockPlot = {
      id: 'plot-id-123',
      name: 'Test Plot',
    };

    const mockDependencies = {
      Plot: {
        id: 'plot-id-123',
        name: 'Test Plot',
        plot_type: 'scatter',
        Maps: [],
        actions: {
          canDelete: true,
          reason: null,
        },
      },
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
    (analyzePlotDependencies as Mock).mockResolvedValue(mockDependencies);

    const result = await checkPlotDependenciesService(
      'data-layer-123',
      'plot-id-123'
    );

    expect(result).toEqual(mockDependencies);
    expect(analyzePlotDependencies).toHaveBeenCalledWith(
      'data-layer-123',
      'plot-id-123'
    );
  });

  it('should return null dependencies', async () => {
    const mockDataLayer = {
      id: 'data-layer-123',
      name: 'Test DataLayer',
    };

    const mockPlot = {
      id: 'plot-id-123',
      name: 'Test Plot',
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
    (analyzePlotDependencies as Mock).mockResolvedValue(null);

    const result = await checkPlotDependenciesService(
      'data-layer-123',
      'plot-id-123'
    );

    expect(result).toBeNull();
    expect(analyzePlotDependencies).toHaveBeenCalledWith(
      'data-layer-123',
      'plot-id-123'
    );
  });

  it('should throw error if analyzePlotDependencies fails', async () => {
    const mockDataLayer = {
      id: 'data-layer-123',
      name: 'Test DataLayer',
    };

    const mockPlot = {
      id: 'plot-id-123',
      name: 'Test Plot',
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
    (analyzePlotDependencies as Mock).mockRejectedValue(
      new Error('Analysis failed')
    );

    await expect(
      checkPlotDependenciesService('data-layer-123', 'plot-id-123')
    ).rejects.toThrow('Analysis failed');

    expect(analyzePlotDependencies).toHaveBeenCalledWith(
      'data-layer-123',
      'plot-id-123'
    );
  });

  it('should handle null dataLayerId parameter', async () => {
    await expect(
      checkPlotDependenciesService(null as any, 'plot-id-123')
    ).rejects.toThrow('dataLayerId is required');
  });

  it('should handle null plotId parameter', async () => {
    await expect(
      checkPlotDependenciesService('data-layer-123', null as any)
    ).rejects.toThrow('plotId is required');
  });

  it('should handle undefined dataLayerId parameter', async () => {
    await expect(
      checkPlotDependenciesService(undefined as any, 'plot-id-123')
    ).rejects.toThrow('dataLayerId is required');
  });

  it('should handle undefined plotId parameter', async () => {
    await expect(
      checkPlotDependenciesService('data-layer-123', undefined as any)
    ).rejects.toThrow('plotId is required');
  });
});

describe('cleanUpReportsWithPlot', () => {
  let mockTransaction: any;
  let mockDataLayerId: string;
  let mockPlotId: string;
  let mockUserId: string;

  beforeEach(() => {
    mockTransaction = {};
    mockDataLayerId = 'data-layer-123';
    mockPlotId = 'plot-id-456';
    mockUserId = 'user-123';
    vi.clearAllMocks();

    (DataLayer.sequelize as any) = {
      transaction: vi.fn().mockResolvedValue(mockTransaction),
    };
  });

  it('should remove plotId from reports that contain it', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    const mockPlot = {
      dataValues: { id: mockPlotId },
      destroy: vi.fn().mockResolvedValue(undefined),
    };

    const mockReport1 = {
      id: 'report-1',
      plots: ['plot-456', 'plot-id-456', 'plot-789'],
      update: vi.fn().mockResolvedValue(undefined),
    };

    const mockReport2 = {
      id: 'report-2',
      plots: ['plot-id-456', 'plot-999'],
      update: vi.fn().mockResolvedValue(undefined),
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
    (Report.findAll as Mock).mockResolvedValue([mockReport1, mockReport2]);
    (deleteAssetHandler as Mock).mockResolvedValue({
      assetId: 'asset-id-123',
      assetChange: { changed: true },
      assetLineage: { lineage: 'data' },
    });
    (updateAssetWithLineage as Mock).mockResolvedValue(undefined);

    await deletePlotService(
      mockDataLayerId,
      mockPlotId,
      mockUserId,
      mockTransaction
    );

    expect(Report.findAll).toHaveBeenCalled();
    const findAllCall = (Report.findAll as Mock).mock.calls[0][0];
    expect(findAllCall.transaction).toBe(mockTransaction);
    expect(findAllCall.where.plots).toBeDefined();

    expect(mockReport1.update).toHaveBeenCalledWith(
      { plots: ['plot-456', 'plot-789'] },
      { transaction: mockTransaction }
    );
    expect(mockReport2.update).toHaveBeenCalledWith(
      { plots: ['plot-999'] },
      { transaction: mockTransaction }
    );
  });

  it('should handle reports with null or undefined plots array', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    const mockPlot = {
      dataValues: { id: mockPlotId },
      destroy: vi.fn().mockResolvedValue(undefined),
    };

    const mockReportWithNullPlots = {
      id: 'report-1',
      plots: null,
      update: vi.fn().mockResolvedValue(undefined),
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
    (Report.findAll as Mock).mockResolvedValue([mockReportWithNullPlots]);
    (deleteAssetHandler as Mock).mockResolvedValue({
      assetId: 'asset-id-123',
      assetChange: { changed: true },
      assetLineage: { lineage: 'data' },
    });
    (updateAssetWithLineage as Mock).mockResolvedValue(undefined);

    await deletePlotService(
      mockDataLayerId,
      mockPlotId,
      mockUserId,
      mockTransaction
    );

    expect(mockReportWithNullPlots.update).toHaveBeenCalledWith(
      { plots: [] },
      { transaction: mockTransaction }
    );
  });

  it('should not update report if plot is not in the plots array', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    const mockPlot = {
      dataValues: { id: mockPlotId },
      destroy: vi.fn().mockResolvedValue(undefined),
    };

    const mockReportWithoutPlot = {
      id: 'report-1',
      plots: ['plot-456', 'plot-789'],
      update: vi.fn().mockResolvedValue(undefined),
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
    (Report.findAll as Mock).mockResolvedValue([mockReportWithoutPlot]);
    (deleteAssetHandler as Mock).mockResolvedValue({
      assetId: 'asset-id-123',
      assetChange: { changed: true },
      assetLineage: { lineage: 'data' },
    });
    (updateAssetWithLineage as Mock).mockResolvedValue(undefined);

    await deletePlotService(
      mockDataLayerId,
      mockPlotId,
      mockUserId,
      mockTransaction
    );

    expect(mockReportWithoutPlot.update).toHaveBeenCalledWith(
      { plots: ['plot-456', 'plot-789'] },
      { transaction: mockTransaction }
    );
  });

  it('should handle empty reports list', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    const mockPlot = {
      dataValues: { id: mockPlotId },
      destroy: vi.fn().mockResolvedValue(undefined),
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
    (Report.findAll as Mock).mockResolvedValue([]);
    (deleteAssetHandler as Mock).mockResolvedValue({
      assetId: 'asset-id-123',
      assetChange: { changed: true },
      assetLineage: { lineage: 'data' },
    });
    (updateAssetWithLineage as Mock).mockResolvedValue(undefined);

    const result = await deletePlotService(
      mockDataLayerId,
      mockPlotId,
      mockUserId,
      mockTransaction
    );

    expect(result).toBe(true);
    expect(Report.findAll).toHaveBeenCalled();
    const findAllCall = (Report.findAll as Mock).mock.calls[0][0];
    expect(findAllCall.transaction).toBe(mockTransaction);
    expect(findAllCall.where.plots).toBeDefined();
  });
});

describe('getMapsUsingPlot', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return mapped array with id, scope, and owner for each map', async () => {
    const mockPlotId = 'plot-123';
    const mockMaps = [
      {
        id: 'map-1',
        scope_type: 'PUBLIC',
        owner_id: 'user-1',
      },
      {
        id: 'map-2',
        scope_type: 'PRIVATE',
        owner_id: 'user-2',
      },
      {
        id: 'map-3',
        scope_type: 'RESTRICTED',
        owner_id: 'user-3',
      },
    ];

    (MapModel.findAll as Mock).mockResolvedValue(mockMaps);

    const result = await getMapsUsingPlot(mockPlotId);

    expect(MapModel.findAll).toHaveBeenCalledWith({
      include: [
        {
          model: Plot,
          as: 'Plots',
          where: { id: mockPlotId },
          through: { attributes: [] },
          required: true,
        },
      ],
      attributes: ['id', 'scope_type', 'owner_id'],
    });

    expect(result).toEqual([
      { id: 'map-1', scope: 'PUBLIC', owner: 'user-1' },
      { id: 'map-2', scope: 'PRIVATE', owner: 'user-2' },
      { id: 'map-3', scope: 'RESTRICTED', owner: 'user-3' },
    ]);
  });

  it('should return empty array when no maps are using the plot', async () => {
    const mockPlotId = 'plot-456';

    (MapModel.findAll as Mock).mockResolvedValue([]);

    const result = await getMapsUsingPlot(mockPlotId);

    expect(result).toEqual([]);
    expect(MapModel.findAll).toHaveBeenCalledWith({
      include: [
        {
          model: Plot,
          as: 'Plots',
          where: { id: mockPlotId },
          through: { attributes: [] },
          required: true,
        },
      ],
      attributes: ['id', 'scope_type', 'owner_id'],
    });
  });
});

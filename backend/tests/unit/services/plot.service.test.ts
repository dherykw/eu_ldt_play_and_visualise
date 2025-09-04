import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { Plot } from '../../../src/models/plot.model';
import {
  insertAsset,
  updateAssetWithLineage,
} from '../../../src/services/asset.service';
import {
  createPlotService,
  deletePlotService,
  findPlotByNameService,
  listPlotByIdService,
  listPlotsService,
  updatePlotService,
} from '../../../src/services/plot.service';
import { AssetsType, RelationType } from '../../../src/types/asset.type';
import { PlotAssociationType, PlotType } from '../../../src/types/plots.type';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../../../src/utils/assetHelper';

vi.mock('../../../src/models/plot.model');
vi.mock('../../../src/models/dataLayer.model');
vi.mock('../../../src/utils/assetHelper');
vi.mock('../../../src/services/asset.service');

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
      associationType: 'direct',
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
        association_type: 'direct',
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

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);

    const mockAssetBody = { asset: 'plot-data' };
    (createAssetHandler as Mock).mockResolvedValue(mockAssetBody);
    (insertAsset as Mock).mockResolvedValue(undefined);

    const result = await createPlotService(
      mockBody,
      mockDataLayerId,
      mockUserId
    );

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.create).toHaveBeenCalledWith(
      {
        name: 'Test Plot',
        association_type: 'direct',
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
      [{ relationName: 'data_layer_id', relationType: RelationType.PARENT }],
      mockUserId,
      mockPlot.dataValues,
      'plot-id',
      AssetsType.PLOT
    );

    expect(insertAsset).toHaveBeenCalledWith(mockAssetBody, mockTransaction);
    expect(mockTransaction.commit).toHaveBeenCalledOnce();
    expect(mockTransaction.rollback).not.toHaveBeenCalled();
    expect(result).toEqual(mockPlot.dataValues);
  });

  it('should throw error when DataLayer is not found', async () => {
    (DataLayer.findByPk as Mock).mockResolvedValue(null);

    await expect(
      createPlotService(mockBody, mockDataLayerId, mockUserId)
    ).rejects.toThrow('DataLayer not found');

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
        association_type: 'direct',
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
        association_type: 'direct',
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

  it('should handle different plot types and association types', async () => {
    const testCases = [
      {
        plotType: PlotType.BAR_DIAGRAM,
        associationType: PlotAssociationType.ELEMENT,
      },
      {
        plotType: PlotType.TIME_SERIES_PLOT,
        associationType: PlotAssociationType.LAYER,
      },
      {
        plotType: PlotType.HISTOGRAM,
        associationType: PlotAssociationType.SCENARIO,
      },
      {
        plotType: PlotType.SCATTERPLOT,
        associationType: PlotAssociationType.ELEMENT,
      },
    ];

    await Promise.all(
      testCases.map(async (testCase) => {
        const specificBody = {
          name: `${testCase.plotType} Plot`,
          associationType: testCase.associationType,
          plotType: testCase.plotType,
          configuration: { data: 'test' },
        };

        const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
        const mockPlot = {
          dataValues: {
            id: `${testCase.plotType}-plot-id`,
            name: `${testCase.plotType} Plot`,
            association_type: testCase.associationType,
            plot_type: testCase.plotType,
            owner_id: mockUserId,
            configuration: specificBody.configuration,
            data_layer_id: mockDataLayerId,
          },
        };

        (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
        (Plot.create as Mock).mockImplementation((plotData) => {
          return {
            dataValues: {
              id: `${plotData.plot_type}-plot-id`,
              name: plotData.name,
              association_type: plotData.association_type,
              plot_type: plotData.plot_type,
              owner_id: mockUserId,
              configuration: plotData.configuration,
              data_layer_id: mockDataLayerId,
            },
          };
        });
        (createAssetHandler as Mock).mockResolvedValue({ asset: 'data' });
        (insertAsset as Mock).mockResolvedValue(undefined);

        const result = await createPlotService(
          specificBody,
          mockDataLayerId,
          mockUserId
        );

        expect(Plot.create).toHaveBeenCalledWith(
          expect.objectContaining({
            plot_type: testCase.plotType,
            association_type: testCase.associationType,
            name: `${testCase.plotType} Plot`,
          }),
          { transaction: mockTransaction }
        );

        expect(result).toEqual(mockPlot.dataValues);
      })
    );
  });

  it('should handle complex configuration objects', async () => {
    const complexBody = {
      name: 'Complex Configuration Plot',
      associationType: PlotAssociationType.LAYER,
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
        association_type: 'advanced',
        plot_type: 'multi-layer',
        owner_id: mockUserId,
        configuration: complexBody.configuration,
        data_layer_id: mockDataLayerId,
      },
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);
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
      associationType: PlotAssociationType.ELEMENT,
      plotType: PlotType.BAR_DIAGRAM,
      configuration: {},
    };

    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    const mockPlot = {
      dataValues: {
        id: 'minimal-plot-id',
        name: 'Minimal Plot',
        association_type: 'simple',
        plot_type: 'basic',
        owner_id: mockUserId,
        configuration: {},
        data_layer_id: mockDataLayerId,
      },
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);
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

    expect(result).toEqual(mockPlot.dataValues);
  });

  it('should handle null configuration', async () => {
    const bodyWithNullConfig = {
      name: 'Null Config Plot',
      associationType: PlotAssociationType.ELEMENT,
      plotType: PlotType.BAR_DIAGRAM,
      configuration: {},
    };

    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    const mockPlot = {
      dataValues: {
        id: 'null-config-plot-id',
        name: 'Null Config Plot',
        association_type: PlotAssociationType.ELEMENT,
        plot_type: PlotType.BAR_DIAGRAM,
        owner_id: mockUserId,
        configuration: {},
        data_layer_id: mockDataLayerId,
      },
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);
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

    expect(result).toEqual(mockPlot.dataValues);
  });

  it('should handle transaction commit failure', async () => {
    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    const mockPlot = {
      dataValues: {
        id: 'plot-id',
        name: 'Test Plot',
        association_type: 'direct',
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
        association_type: 'direct',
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

    await createPlotService(mockBody, mockDataLayerId, mockUserId);

    expect(createAssetHandler).toHaveBeenCalledWith(
      mockBody,
      [{ relationName: 'data_layer_id', relationType: RelationType.PARENT }],
      mockUserId,
      mockPlot.dataValues,
      'plot-id',
      AssetsType.PLOT
    );
  });

  it('should handle special characters in plot name', async () => {
    const specialNameBody = {
      name: 'Test Plot (2024) - Analysis #1 @special chars!',
      associationType: PlotAssociationType.ELEMENT,
      plotType: PlotType.SCATTERPLOT,
      configuration: { x: 'column1', y: 'column2' },
    };

    const mockDataLayer = { id: mockDataLayerId, name: 'Test DataLayer' };
    const mockPlot = {
      dataValues: {
        id: 'special-plot-id',
        name: 'Test Plot (2024) - Analysis #1 @special chars!',
        association_type: 'direct',
        plot_type: 'scatter',
        owner_id: mockUserId,
        configuration: specialNameBody.configuration,
        data_layer_id: mockDataLayerId,
      },
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.create as Mock).mockResolvedValue(mockPlot);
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
  const mockPlots = [
    { dataValues: { id: 'plot-1', name: 'Plot 1' } },
    { dataValues: { id: 'plot-2', name: 'Plot 2' } },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return a list of plots for a given dataLayerId', async () => {
    (DataLayer.findByPk as Mock).mockResolvedValue({ id: mockDataLayerId });
    (Plot.findAll as Mock).mockResolvedValue(mockPlots);

    const result = await listPlotsService(mockDataLayerId, []);

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findAll).toHaveBeenCalledWith({
      where: { data_layer_id: mockDataLayerId, ...{} },
    });
    expect(result).toEqual(mockPlots.map((plot) => plot.dataValues));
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
      'DataLayer not found'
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
    });
  });
});

describe('listPlotByIdService', () => {
  const mockDataLayerId = 'data-layer-123';
  const mockPlotId = 'plot-id-1';
  const mockPlot = { dataValues: { id: mockPlotId, name: 'Test Plot' } };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return a plot by its ID for a given dataLayerId', async () => {
    (DataLayer.findByPk as Mock).mockResolvedValue({ id: mockDataLayerId });
    (Plot.findOne as Mock).mockResolvedValue(mockPlot);

    const result = await listPlotByIdService(mockDataLayerId, mockPlotId);

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findOne).toHaveBeenCalledWith({
      where: { data_layer_id: mockDataLayerId, id: mockPlotId },
    });
    expect(result).toEqual(mockPlot.dataValues);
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
  const mockPlot = {
    dataValues: {
      id: 'plot-id-1',
      name: mockPlotName,
      data_layer_id: mockDataLayerId,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return a plot by its name for a given dataLayerId', async () => {
    (DataLayer.findByPk as Mock).mockResolvedValue({ id: mockDataLayerId });
    (Plot.findOne as Mock).mockResolvedValue(mockPlot);

    const result = await findPlotByNameService(mockDataLayerId, mockPlotName);

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findOne).toHaveBeenCalledWith({
      where: { data_layer_id: mockDataLayerId, name: mockPlotName },
    });
    expect(result).toEqual(mockPlot.dataValues);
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
    ).rejects.toThrow('DataLayer not found');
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
      associationType: 'element',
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
        name: 'Updated Plot',
        association_type: 'direct',
        plot_type: 'scatter',
        owner_id: mockUserId,
        configuration: {},
        data_layer_id: mockDataLayerId,
      },
      update: vi.fn().mockResolvedValue({
        dataValues: {
          id: mockPlotId,
          name: mockBody.name,
          association_type: mockBody.associationType,
          plot_type: mockBody.plotType,
          owner_id: mockUserId,
          configuration: mockBody.configuration,
          data_layer_id: mockDataLayerId,
        },
      }),
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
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
      mockPlotId,
      mockTransaction
    );

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findByPk).toHaveBeenCalledWith(mockPlotId, {
      transaction: mockTransaction,
    });
    expect(mockPlot.update).toHaveBeenCalledWith(
      {
        name: mockBody.name,
        association_type: mockBody.associationType,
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
      [{ relationName: 'data_layer_id', relationType: RelationType.PARENT }]
    );
    expect(updateAssetWithLineage).toHaveBeenCalledWith(
      'asset-id-123',
      { changed: true },
      { lineage: 'data' },
      mockTransaction
    );
    expect(mockTransaction.commit).toHaveBeenCalledOnce();
    expect(mockTransaction.rollback).not.toHaveBeenCalled();
    expect(result).toEqual(mockPlot.dataValues);
  });

  it('should throw error when dataLayerId is not provided', async () => {
    await expect(
      updatePlotService(mockBody, '', mockUserId, mockPlotId, mockTransaction)
    ).rejects.toThrow('dataLayerId is required');
    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(Plot.findByPk).not.toHaveBeenCalled();
    expect(mockTransaction.rollback).not.toHaveBeenCalled();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should throw error when plotId is not provided', async () => {
    await expect(
      updatePlotService(
        mockBody,
        mockDataLayerId,
        mockUserId,
        '',
        mockTransaction
      )
    ).rejects.toThrow('plotId is required');
    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(Plot.findByPk).not.toHaveBeenCalled();
    expect(mockTransaction.rollback).not.toHaveBeenCalled();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should throw error when DataLayer is not found', async () => {
    (DataLayer.findByPk as Mock).mockResolvedValue(null);

    await expect(
      updatePlotService(
        mockBody,
        mockDataLayerId,
        mockUserId,
        mockPlotId,
        mockTransaction
      )
    ).rejects.toThrow('DataLayer not found');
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
      updatePlotService(
        mockBody,
        mockDataLayerId,
        mockUserId,
        mockPlotId,
        mockTransaction
      )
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
      updatePlotService(
        mockBody,
        mockDataLayerId,
        mockUserId,
        mockPlotId,
        mockTransaction
      )
    ).rejects.toThrow('Failed to update plot: Plot update failed');
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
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
      updatePlotService(
        mockBody,
        mockDataLayerId,
        mockUserId,
        mockPlotId,
        mockTransaction
      )
    ).rejects.toThrow('Failed to update plot: Asset handler error');
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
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
      updatePlotService(
        mockBody,
        mockDataLayerId,
        mockUserId,
        mockPlotId,
        mockTransaction
      )
    ).rejects.toThrow('Failed to update plot: Update asset with lineage error');
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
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
      updatePlotService(
        mockBody,
        mockDataLayerId,
        mockUserId,
        mockPlotId,
        mockTransaction
      )
    ).rejects.toThrow('Failed to update plot: Transaction commit failed');
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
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

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findByPk).toHaveBeenCalledWith(mockPlotId, {
      transaction: mockTransaction,
    });
    expect(mockPlot.destroy).toHaveBeenCalledWith({
      transaction: mockTransaction,
    });
    expect(deleteAssetHandler).toHaveBeenCalledWith(mockPlotId, mockUserId);
    expect(updateAssetWithLineage).toHaveBeenCalledWith(
      'asset-id-123',
      { changed: true },
      { lineage: 'data' },
      mockTransaction
    );
    expect(mockTransaction.commit).not.toHaveBeenCalled();
    expect(mockTransaction.rollback).not.toHaveBeenCalled();
  });

  it('should throw error when dataLayerId is not provided', async () => {
    await expect(
      deletePlotService('', mockPlotId, mockUserId, mockTransaction)
    ).rejects.toThrow('dataLayerId is required');
    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(Plot.findByPk).not.toHaveBeenCalled();
    expect(mockTransaction.rollback).not.toHaveBeenCalled();
  });

  it('should throw error when plotId is not provided', async () => {
    await expect(
      deletePlotService(mockDataLayerId, '', mockUserId, mockTransaction)
    ).rejects.toThrow('plotId is required');
    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(Plot.findByPk).not.toHaveBeenCalled();
    expect(mockTransaction.rollback).not.toHaveBeenCalled();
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
    ).rejects.toThrow('DataLayer not found');
    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(Plot.findByPk).not.toHaveBeenCalled();
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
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
    expect(Plot.findByPk).toHaveBeenCalledWith(mockPlotId, {
      transaction: mockTransaction,
    });
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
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
    ).rejects.toThrow('Failed to delete plot: Plot destroy failed');
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
  });

  it('should rollback transaction on deleteAssetHandler error', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    const mockPlot = {
      dataValues: { id: mockPlotId },
      destroy: vi.fn().mockResolvedValue(undefined),
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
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
    ).rejects.toThrow('Failed to delete plot: Asset handler error');
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
  });

  it('should rollback transaction on updateAssetWithLineage error', async () => {
    const mockDataLayer = { id: mockDataLayerId };
    const mockPlot = {
      dataValues: { id: mockPlotId },
      destroy: vi.fn().mockResolvedValue(undefined),
    };

    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);
    (Plot.findByPk as Mock).mockResolvedValue(mockPlot);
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
    ).rejects.toThrow('Failed to delete plot: Update asset with lineage error');
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
  });
});

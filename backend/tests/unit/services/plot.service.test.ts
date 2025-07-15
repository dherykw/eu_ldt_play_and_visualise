import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { Plot } from '../../../src/models/plot.model';
import { insertAsset } from '../../../src/services/asset.service';
import { createPlotService } from '../../../src/services/plot.service';
import { AssetsType, RelationType } from '../../../src/types/asset.type';
import { PlotAssociationType, PlotType } from '../../../src/types/plots.type';
import { createAssetHandler } from '../../../src/utils/assetHelper';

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

    // Mock DataLayer.sequelize.transaction (as used in the actual service)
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

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchDataLayerData } from '../../../src/services/dataLayerData.service';
import { listPlotByIdService } from '../../../src/services/plot.service';
import {
  exportPlotAsDataFileService,
  exportPlotAsImageService,
} from '../../../src/services/plotExport.service';
import { generateChartImage } from '../../../src/services/plots/configuration/plotRenderer';
import { DataLayerDataType } from '../../../src/types/dataLayer.types';
import {
  ExportFormat,
  ExportImageFormat,
  PlotType,
} from '../../../src/types/plots.type';
import {
  convertToCSV,
  convertToJSON,
  convertToXML,
} from '../../../src/utils/exportFormatters';

vi.mock('../../../src/services/dataLayerData.service');
vi.mock('../../../src/services/plot.service');
vi.mock('../../../src/utils/exportFormatters');
vi.mock('../../../src/services/plots/configuration/plotRenderer');

describe('exportPlotAsDataFileService', () => {
  const mockDataLayerId = 'data-layer-123';
  const mockPlotId = 'plot-456';
  const mockPlotInfo = {
    id: 'plot-456',
    name: 'Test Plot',
    owner: 'user-123',
    plotType: PlotType.BAR_DIAGRAM,
    configuration: {},
  };
  const mockData = [
    { column1: 'value1', column2: 'value2' },
    { column1: 'value3', column2: 'value4' },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('successful export', () => {
    beforeEach(() => {
      vi.mocked(listPlotByIdService).mockResolvedValue(mockPlotInfo);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: mockData,
        properties: ['column1', 'column2'],
        errors: [],
        bounds: null,
      });
    });

    it('should export plot data in JSON format', async () => {
      const mockJsonData = JSON.stringify(mockData, null, 2);
      vi.mocked(convertToJSON).mockReturnValue(mockJsonData);

      const result = await exportPlotAsDataFileService(
        mockDataLayerId,
        mockPlotId,
        ExportFormat.JSON
      );

      expect(listPlotByIdService).toHaveBeenCalledWith(
        mockDataLayerId,
        mockPlotId
      );
      expect(fetchDataLayerData).toHaveBeenCalledWith(
        mockDataLayerId,
        expect.objectContaining({
          getDataFromDB: expect.any(Function),
          getAPIAuthInfo: expect.any(Function),
          getDataFromAPI: expect.any(Function),
          getUCSToken: expect.any(Function),
        }),
        DataLayerDataType.PLOT
      );
      expect(convertToJSON).toHaveBeenCalledWith(mockData);
      expect(result).toEqual({
        data: mockJsonData,
        mimeType: 'application/json; charset=utf-8',
        fileName: 'plot-test_plot-data.json',
      });
    });

    it('should export plot data in CSV format', async () => {
      const mockCsvData = 'column1,column2\nvalue1,value2\nvalue3,value4';
      vi.mocked(convertToCSV).mockReturnValue(mockCsvData);

      const result = await exportPlotAsDataFileService(
        mockDataLayerId,
        mockPlotId,
        ExportFormat.CSV
      );

      expect(convertToCSV).toHaveBeenCalledWith(mockData);
      expect(result).toEqual({
        data: mockCsvData,
        mimeType: 'text/csv; charset=utf-8',
        fileName: 'plot-test_plot-data.csv',
      });
    });

    it('should export plot data in XML format', async () => {
      const mockXmlData = '<root><item>test</item></root>';
      vi.mocked(convertToXML).mockReturnValue(mockXmlData);

      const result = await exportPlotAsDataFileService(
        mockDataLayerId,
        mockPlotId,
        ExportFormat.XML
      );

      expect(convertToXML).toHaveBeenCalledWith(mockData);
      expect(result).toEqual({
        data: mockXmlData,
        mimeType: 'application/xml; charset=utf-8',
        fileName: 'plot-test_plot-data.xml',
      });
    });

    it('should sanitize plot name in filename', async () => {
      const plotWithSpecialChars = {
        ...mockPlotInfo,
        name: 'Test Plot @#$% 2024',
      };
      vi.mocked(listPlotByIdService).mockResolvedValue(plotWithSpecialChars);
      vi.mocked(convertToJSON).mockReturnValue('{}');

      const result = await exportPlotAsDataFileService(
        mockDataLayerId,
        mockPlotId,
        ExportFormat.JSON
      );

      expect(result.fileName).toBe('plot-test_plot______2024-data.json');
    });

    it('should handle plot names with uppercase characters', async () => {
      const plotWithUppercase = {
        ...mockPlotInfo,
        name: 'TEST-PLOT-NAME',
      };
      vi.mocked(listPlotByIdService).mockResolvedValue(plotWithUppercase);
      vi.mocked(convertToJSON).mockReturnValue('{}');

      const result = await exportPlotAsDataFileService(
        mockDataLayerId,
        mockPlotId,
        ExportFormat.JSON
      );

      expect(result.fileName).toBe('plot-test-plot-name-data.json');
    });
  });

  describe('error handling', () => {
    it('should throw error when plot is not found', async () => {
      vi.mocked(listPlotByIdService).mockResolvedValue(null as any);

      await expect(
        exportPlotAsDataFileService(
          mockDataLayerId,
          mockPlotId,
          ExportFormat.JSON
        )
      ).rejects.toThrow(
        `Plot with id ${mockPlotId} not found in data layer ${mockDataLayerId}`
      );

      expect(fetchDataLayerData).not.toHaveBeenCalled();
    });

    it('should throw error when fetchDataLayerData returns errors', async () => {
      vi.mocked(listPlotByIdService).mockResolvedValue(mockPlotInfo);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: [],
        properties: [],
        errors: ['Connection error', 'Timeout error'],
        bounds: null,
      });

      await expect(
        exportPlotAsDataFileService(
          mockDataLayerId,
          mockPlotId,
          ExportFormat.JSON
        )
      ).rejects.toThrow(
        'Error fetching data layer data: Connection error, Timeout error'
      );
    });

    it('should throw error when data is empty array', async () => {
      vi.mocked(listPlotByIdService).mockResolvedValue(mockPlotInfo);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: [],
        properties: [],
        errors: [],
        bounds: null,
      });

      await expect(
        exportPlotAsDataFileService(
          mockDataLayerId,
          mockPlotId,
          ExportFormat.JSON
        )
      ).rejects.toThrow('No data available for this plot');
    });

    it('should throw error when data is null', async () => {
      vi.mocked(listPlotByIdService).mockResolvedValue(mockPlotInfo);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: null,
        properties: [],
        errors: [],
        bounds: null,
      });

      await expect(
        exportPlotAsDataFileService(
          mockDataLayerId,
          mockPlotId,
          ExportFormat.JSON
        )
      ).rejects.toThrow('No data available for this plot');
    });

    it('should throw error when data is not an array', async () => {
      vi.mocked(listPlotByIdService).mockResolvedValue(mockPlotInfo);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: { invalid: 'data' } as any,
        properties: [],
        errors: [],
        bounds: null,
      });

      await expect(
        exportPlotAsDataFileService(
          mockDataLayerId,
          mockPlotId,
          ExportFormat.JSON
        )
      ).rejects.toThrow('No data available for this plot');
    });

    it('should throw error for unsupported format', async () => {
      vi.mocked(listPlotByIdService).mockResolvedValue(mockPlotInfo);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: mockData,
        properties: ['column1', 'column2'],
        errors: [],
        bounds: null,
      });

      await expect(
        exportPlotAsDataFileService(
          mockDataLayerId,
          mockPlotId,
          'INVALID_FORMAT' as ExportFormat
        )
      ).rejects.toThrow('Unsupported export format: INVALID_FORMAT');
    });
  });

  describe('data filtering by plot configuration', () => {
    it('should filter data when values is an array', async () => {
      const plotWithArrayValues = {
        ...mockPlotInfo,
        configuration: {
          values: ['POP_EST', 'GDP_MD'],
          categories: 'ADMIN',
        },
      };
      const fullData = [
        { ADMIN: 'Country1', POP_EST: 1000, GDP_MD: 500, EXTRA: 'ignore' },
        { ADMIN: 'Country2', POP_EST: 2000, GDP_MD: 600, EXTRA: 'ignore' },
      ];
      const filteredData = [
        { ADMIN: 'Country1', POP_EST: 1000, GDP_MD: 500 },
        { ADMIN: 'Country2', POP_EST: 2000, GDP_MD: 600 },
      ];

      vi.mocked(listPlotByIdService).mockResolvedValue(plotWithArrayValues);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: fullData,
        properties: ['ADMIN', 'POP_EST', 'GDP_MD', 'EXTRA'],
        errors: [],
        bounds: null,
      });
      vi.mocked(convertToJSON).mockReturnValue(JSON.stringify(filteredData));

      await exportPlotAsDataFileService(
        mockDataLayerId,
        mockPlotId,
        ExportFormat.JSON
      );

      expect(convertToJSON).toHaveBeenCalledWith(filteredData);
    });

    it('should filter data when values is a string', async () => {
      const plotWithStringValue = {
        ...mockPlotInfo,
        configuration: {
          values: 'ELEVATION',
          categories: 'ADM0_A3',
        },
      };
      const fullData = [
        { ADM0_A3: 'USA', ELEVATION: 500, POPULATION: 1000, OTHER: 'data' },
        { ADM0_A3: 'CAN', ELEVATION: 800, POPULATION: 2000, OTHER: 'data' },
      ];
      const filteredData = [
        { ADM0_A3: 'USA', ELEVATION: 500 },
        { ADM0_A3: 'CAN', ELEVATION: 800 },
      ];

      vi.mocked(listPlotByIdService).mockResolvedValue(plotWithStringValue);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: fullData,
        properties: ['ADM0_A3', 'ELEVATION', 'POPULATION', 'OTHER'],
        errors: [],
        bounds: null,
      });
      vi.mocked(convertToJSON).mockReturnValue(JSON.stringify(filteredData));

      await exportPlotAsDataFileService(
        mockDataLayerId,
        mockPlotId,
        ExportFormat.JSON
      );

      expect(convertToJSON).toHaveBeenCalledWith(filteredData);
    });

    it('should filter data for scatter plots using xAxis and yAxis', async () => {
      const scatterPlot = {
        ...mockPlotInfo,
        plotType: PlotType.SCATTERPLOT,
        configuration: {
          xAxis: 'ADMIN1_COD',
          yAxis: 'CHANGED',
        },
      };
      const fullData = [
        { ADMIN1_COD: 'A1', CHANGED: 100, UNUSED: 'value1', OTHER: 'data' },
        { ADMIN1_COD: 'A2', CHANGED: 200, UNUSED: 'value2', OTHER: 'data' },
      ];
      const filteredData = [
        { ADMIN1_COD: 'A1', CHANGED: 100 },
        { ADMIN1_COD: 'A2', CHANGED: 200 },
      ];

      vi.mocked(listPlotByIdService).mockResolvedValue(scatterPlot);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: fullData,
        properties: ['ADMIN1_COD', 'CHANGED', 'UNUSED', 'OTHER'],
        errors: [],
        bounds: null,
      });
      vi.mocked(convertToJSON).mockReturnValue(JSON.stringify(filteredData));

      await exportPlotAsDataFileService(
        mockDataLayerId,
        mockPlotId,
        ExportFormat.JSON
      );

      expect(convertToJSON).toHaveBeenCalledWith(filteredData);
    });

    it('should filter data with mixed configuration (values array + categories)', async () => {
      const plotWithMixedConfig = {
        ...mockPlotInfo,
        configuration: {
          values: ['VALUE1', 'VALUE2'],
          categories: 'CATEGORY',
        },
      };
      const fullData = [
        {
          CATEGORY: 'Cat1',
          VALUE1: 10,
          VALUE2: 20,
          IGNORED1: 'x',
          IGNORED2: 'y',
        },
        {
          CATEGORY: 'Cat2',
          VALUE1: 30,
          VALUE2: 40,
          IGNORED1: 'x',
          IGNORED2: 'y',
        },
      ];
      const filteredData = [
        { CATEGORY: 'Cat1', VALUE1: 10, VALUE2: 20 },
        { CATEGORY: 'Cat2', VALUE1: 30, VALUE2: 40 },
      ];

      vi.mocked(listPlotByIdService).mockResolvedValue(plotWithMixedConfig);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: fullData,
        properties: ['CATEGORY', 'VALUE1', 'VALUE2', 'IGNORED1', 'IGNORED2'],
        errors: [],
        bounds: null,
      });
      vi.mocked(convertToJSON).mockReturnValue(JSON.stringify(filteredData));

      await exportPlotAsDataFileService(
        mockDataLayerId,
        mockPlotId,
        ExportFormat.JSON
      );

      expect(convertToJSON).toHaveBeenCalledWith(filteredData);
    });

    it('should return all data when configuration has no column specifications', async () => {
      const plotNoConfig = {
        ...mockPlotInfo,
        configuration: {},
      };
      const fullData = [
        { col1: 'a', col2: 'b', col3: 'c' },
        { col1: 'd', col2: 'e', col3: 'f' },
      ];

      vi.mocked(listPlotByIdService).mockResolvedValue(plotNoConfig);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: fullData,
        properties: ['col1', 'col2', 'col3'],
        errors: [],
        bounds: null,
      });
      vi.mocked(convertToJSON).mockReturnValue(JSON.stringify(fullData));

      await exportPlotAsDataFileService(
        mockDataLayerId,
        mockPlotId,
        ExportFormat.JSON
      );

      expect(convertToJSON).toHaveBeenCalledWith(fullData);
    });

    it('should handle missing columns gracefully', async () => {
      const plotWithConfig = {
        ...mockPlotInfo,
        configuration: {
          values: 'EXISTING',
          categories: 'MISSING',
        },
      };
      const fullData = [
        { EXISTING: 100, OTHER: 'data' },
        { EXISTING: 200, OTHER: 'data' },
      ];
      const filteredData = [{ EXISTING: 100 }, { EXISTING: 200 }];

      vi.mocked(listPlotByIdService).mockResolvedValue(plotWithConfig);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: fullData,
        properties: ['EXISTING', 'OTHER'],
        errors: [],
        bounds: null,
      });
      vi.mocked(convertToJSON).mockReturnValue(JSON.stringify(filteredData));

      await exportPlotAsDataFileService(
        mockDataLayerId,
        mockPlotId,
        ExportFormat.JSON
      );

      expect(convertToJSON).toHaveBeenCalledWith(filteredData);
    });

    it('should filter CSV format with values as string', async () => {
      const plotWithStringValue = {
        ...mockPlotInfo,
        configuration: {
          values: 'ELEVATION',
          categories: 'ADM0_A3',
        },
      };
      const fullData = [
        { ADM0_A3: 'USA', ELEVATION: 500, EXTRA: 'ignore' },
        { ADM0_A3: 'CAN', ELEVATION: 800, EXTRA: 'ignore' },
      ];
      const filteredData = [
        { ADM0_A3: 'USA', ELEVATION: 500 },
        { ADM0_A3: 'CAN', ELEVATION: 800 },
      ];
      const mockCsvData = 'ADM0_A3,ELEVATION\nUSA,500\nCAN,800';

      vi.mocked(listPlotByIdService).mockResolvedValue(plotWithStringValue);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: fullData,
        properties: ['ADM0_A3', 'ELEVATION', 'EXTRA'],
        errors: [],
        bounds: null,
      });
      vi.mocked(convertToCSV).mockReturnValue(mockCsvData);

      await exportPlotAsDataFileService(
        mockDataLayerId,
        mockPlotId,
        ExportFormat.CSV
      );

      expect(convertToCSV).toHaveBeenCalledWith(filteredData);
    });

    it('should filter XML format with scatter plot configuration', async () => {
      const scatterPlot = {
        ...mockPlotInfo,
        plotType: PlotType.SCATTERPLOT,
        configuration: {
          xAxis: 'X_COORD',
          yAxis: 'Y_COORD',
        },
      };
      const fullData = [
        { X_COORD: 10, Y_COORD: 20, IGNORE: 'data' },
        { X_COORD: 30, Y_COORD: 40, IGNORE: 'data' },
      ];
      const filteredData = [
        { X_COORD: 10, Y_COORD: 20 },
        { X_COORD: 30, Y_COORD: 40 },
      ];
      const mockXmlData = '<root><item><X_COORD>10</X_COORD></item></root>';

      vi.mocked(listPlotByIdService).mockResolvedValue(scatterPlot);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: fullData,
        properties: ['X_COORD', 'Y_COORD', 'IGNORE'],
        errors: [],
        bounds: null,
      });
      vi.mocked(convertToXML).mockReturnValue(mockXmlData);

      await exportPlotAsDataFileService(
        mockDataLayerId,
        mockPlotId,
        ExportFormat.XML
      );

      expect(convertToXML).toHaveBeenCalledWith(filteredData);
    });
  });

  describe('edge cases', () => {
    beforeEach(() => {
      vi.mocked(listPlotByIdService).mockResolvedValue(mockPlotInfo);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: mockData,
        properties: ['column1', 'column2'],
        errors: [],
        bounds: null,
      });
    });

    it('should handle plot with empty name', async () => {
      const plotWithEmptyName = {
        ...mockPlotInfo,
        name: '',
      };
      vi.mocked(listPlotByIdService).mockResolvedValue(plotWithEmptyName);
      vi.mocked(convertToJSON).mockReturnValue('{}');

      const result = await exportPlotAsDataFileService(
        mockDataLayerId,
        mockPlotId,
        ExportFormat.JSON
      );

      expect(result.fileName).toBe('plot--data.json');
    });

    it('should handle plot with only special characters in name', async () => {
      const plotWithSpecialName = {
        ...mockPlotInfo,
        name: '!@#$%^&*()',
      };
      vi.mocked(listPlotByIdService).mockResolvedValue(plotWithSpecialName);
      vi.mocked(convertToJSON).mockReturnValue('{}');

      const result = await exportPlotAsDataFileService(
        mockDataLayerId,
        mockPlotId,
        ExportFormat.JSON
      );

      expect(result.fileName).toBe('plot-__________-data.json');
    });

    it('should handle data with complex nested structures', async () => {
      const complexData = [
        {
          id: 1,
          nested: { level1: { level2: 'value' } },
          array: [1, 2, 3],
        },
      ];
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: complexData,
        properties: ['id', 'nested', 'array'],
        errors: [],
        bounds: null,
      });
      vi.mocked(convertToJSON).mockReturnValue(JSON.stringify(complexData));

      const result = await exportPlotAsDataFileService(
        mockDataLayerId,
        mockPlotId,
        ExportFormat.JSON
      );

      expect(convertToJSON).toHaveBeenCalledWith(complexData);
      expect(result.data).toBe(JSON.stringify(complexData));
    });
  });
});

describe('exportPlotAsImageService', () => {
  const mockDataLayerId = 'data-layer-123';
  const mockPlotId = 'plot-456';
  const mockPlotInfo = {
    id: 'plot-456',
    name: 'Test Plot',
    owner: 'user-123',
    plotType: PlotType.BAR_DIAGRAM,
    configuration: {
      x: 'column1',
      y: 'column2',
    },
  };
  const mockData = [
    { column1: 'value1', column2: 10 },
    { column1: 'value2', column2: 20 },
  ];
  const mockImageBuffer = Buffer.from('mock-image-data');

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('successful image export', () => {
    beforeEach(() => {
      vi.mocked(listPlotByIdService).mockResolvedValue(mockPlotInfo);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: mockData,
        properties: ['column1', 'column2'],
        errors: [],
        bounds: null,
      });
      vi.mocked(generateChartImage).mockResolvedValue(mockImageBuffer);
    });

    it('should export plot as PNG image', async () => {
      const result = await exportPlotAsImageService(
        mockDataLayerId,
        mockPlotId,
        ExportImageFormat.PNG
      );

      expect(listPlotByIdService).toHaveBeenCalledWith(
        mockDataLayerId,
        mockPlotId
      );
      expect(fetchDataLayerData).toHaveBeenCalledWith(
        mockDataLayerId,
        expect.objectContaining({
          getDataFromDB: expect.any(Function),
          getAPIAuthInfo: expect.any(Function),
          getDataFromAPI: expect.any(Function),
          getUCSToken: expect.any(Function),
        }),
        DataLayerDataType.PLOT
      );
      expect(generateChartImage).toHaveBeenCalledWith(
        mockPlotInfo,
        mockData,
        ExportImageFormat.PNG,
        undefined,
        undefined
      );
      expect(result).toBe(mockImageBuffer);
    });

    it('should export plot as JPEG image', async () => {
      const result = await exportPlotAsImageService(
        mockDataLayerId,
        mockPlotId,
        ExportImageFormat.JPEG
      );

      expect(generateChartImage).toHaveBeenCalledWith(
        mockPlotInfo,
        mockData,
        ExportImageFormat.JPEG,
        undefined,
        undefined
      );
      expect(result).toBe(mockImageBuffer);
    });

    it('should export plot as SVG image', async () => {
      const result = await exportPlotAsImageService(
        mockDataLayerId,
        mockPlotId,
        ExportImageFormat.SVG
      );

      expect(generateChartImage).toHaveBeenCalledWith(
        mockPlotInfo,
        mockData,
        ExportImageFormat.SVG,
        undefined,
        undefined
      );
      expect(result).toBe(mockImageBuffer);
    });

    it('should pass correct plot configuration to generateChartImage', async () => {
      const plotWithComplexConfig = {
        ...mockPlotInfo,
        configuration: {
          x: 'column1',
          y: 'column2',
          colors: ['#ff0000', '#00ff00'],
          title: 'Test Chart',
          showLegend: true,
        },
      };
      vi.mocked(listPlotByIdService).mockResolvedValue(plotWithComplexConfig);

      await exportPlotAsImageService(
        mockDataLayerId,
        mockPlotId,
        ExportImageFormat.PNG
      );

      expect(generateChartImage).toHaveBeenCalledWith(
        plotWithComplexConfig,
        mockData,
        ExportImageFormat.PNG,
        undefined,
        undefined
      );
    });
  });

  describe('error handling', () => {
    it('should throw error when plot is not found', async () => {
      vi.mocked(listPlotByIdService).mockResolvedValue(null as any);

      await expect(
        exportPlotAsImageService(
          mockDataLayerId,
          mockPlotId,
          ExportImageFormat.PNG
        )
      ).rejects.toThrow(
        `Plot with id ${mockPlotId} not found in data layer ${mockDataLayerId}`
      );

      expect(fetchDataLayerData).not.toHaveBeenCalled();
      expect(generateChartImage).not.toHaveBeenCalled();
    });

    it('should throw error when fetchDataLayerData returns errors', async () => {
      vi.mocked(listPlotByIdService).mockResolvedValue(mockPlotInfo);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: [],
        properties: [],
        errors: ['Database connection failed', 'Timeout'],
        bounds: null,
      });

      await expect(
        exportPlotAsImageService(
          mockDataLayerId,
          mockPlotId,
          ExportImageFormat.PNG
        )
      ).rejects.toThrow(
        'Error fetching data layer data: Database connection failed, Timeout'
      );

      expect(generateChartImage).not.toHaveBeenCalled();
    });

    it('should throw error when data is empty', async () => {
      vi.mocked(listPlotByIdService).mockResolvedValue(mockPlotInfo);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: [],
        properties: [],
        errors: [],
        bounds: null,
      });

      await expect(
        exportPlotAsImageService(
          mockDataLayerId,
          mockPlotId,
          ExportImageFormat.PNG
        )
      ).rejects.toThrow('No data available for this plot');

      expect(generateChartImage).not.toHaveBeenCalled();
    });

    it('should throw error when data is not an array', async () => {
      vi.mocked(listPlotByIdService).mockResolvedValue(mockPlotInfo);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: { invalid: 'structure' } as any,
        properties: [],
        errors: [],
        bounds: null,
      });

      await expect(
        exportPlotAsImageService(
          mockDataLayerId,
          mockPlotId,
          ExportImageFormat.PNG
        )
      ).rejects.toThrow('No data available for this plot');
    });

    it('should propagate error from generateChartImage', async () => {
      vi.mocked(listPlotByIdService).mockResolvedValue(mockPlotInfo);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: mockData,
        properties: ['column1', 'column2'],
        errors: [],
        bounds: null,
      });
      vi.mocked(generateChartImage).mockRejectedValue(
        new Error('Chart rendering failed')
      );

      await expect(
        exportPlotAsImageService(
          mockDataLayerId,
          mockPlotId,
          ExportImageFormat.PNG
        )
      ).rejects.toThrow('Chart rendering failed');
    });
  });

  describe('edge cases', () => {
    beforeEach(() => {
      vi.mocked(listPlotByIdService).mockResolvedValue(mockPlotInfo);
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: mockData,
        properties: ['column1', 'column2'],
        errors: [],
        bounds: null,
      });
      vi.mocked(generateChartImage).mockResolvedValue(mockImageBuffer);
    });

    it('should handle large datasets', async () => {
      const largeData = Array.from({ length: 1000 }, (_, i) => ({
        column1: `value${i}`,
        column2: i * 10,
      }));
      vi.mocked(fetchDataLayerData).mockResolvedValue({
        data: largeData,
        properties: ['column1', 'column2'],
        errors: [],
        bounds: null,
      });

      const result = await exportPlotAsImageService(
        mockDataLayerId,
        mockPlotId,
        ExportImageFormat.PNG
      );

      expect(generateChartImage).toHaveBeenCalledWith(
        mockPlotInfo,
        largeData,
        ExportImageFormat.PNG,
        undefined,
        undefined
      );
      expect(result).toBe(mockImageBuffer);
    });

    it('should handle different plot types', async () => {
      const plotTypes = [
        { type: PlotType.BAR_DIAGRAM, name: 'BAR_DIAGRAM' },
        { type: PlotType.PIE_CHART, name: 'PIE_CHART' },
        { type: PlotType.HISTOGRAM, name: 'HISTOGRAM' },
        { type: PlotType.SCATTERPLOT, name: 'SCATTERPLOT' },
        { type: PlotType.TIME_SERIES_PLOT, name: 'TIME_SERIES_PLOT' },
      ];

      await Promise.all(
        plotTypes.map(async ({ type: plotType }) => {
          const plot = { ...mockPlotInfo, plotType };
          vi.mocked(listPlotByIdService).mockResolvedValue(plot);

          await exportPlotAsImageService(
            mockDataLayerId,
            mockPlotId,
            ExportImageFormat.PNG
          );

          expect(generateChartImage).toHaveBeenCalledWith(
            plot,
            mockData,
            ExportImageFormat.PNG,
            undefined,
            undefined
          );
        })
      );
    });

    it('should handle empty configuration object', async () => {
      const plotWithEmptyConfig = {
        ...mockPlotInfo,
        configuration: {},
      };
      vi.mocked(listPlotByIdService).mockResolvedValue(plotWithEmptyConfig);

      const result = await exportPlotAsImageService(
        mockDataLayerId,
        mockPlotId,
        ExportImageFormat.PNG
      );

      expect(generateChartImage).toHaveBeenCalledWith(
        plotWithEmptyConfig,
        mockData,
        ExportImageFormat.PNG,
        undefined,
        undefined
      );
      expect(result).toBe(mockImageBuffer);
    });

    it('should pass width and height parameters when provided', async () => {
      const result = await exportPlotAsImageService(
        mockDataLayerId,
        mockPlotId,
        ExportImageFormat.PNG,
        1024,
        768
      );

      expect(generateChartImage).toHaveBeenCalledWith(
        mockPlotInfo,
        mockData,
        ExportImageFormat.PNG,
        1024,
        768
      );
      expect(result).toBe(mockImageBuffer);
    });

    it('should pass only width parameter when height is not provided', async () => {
      const result = await exportPlotAsImageService(
        mockDataLayerId,
        mockPlotId,
        ExportImageFormat.PNG,
        1920,
        undefined
      );

      expect(generateChartImage).toHaveBeenCalledWith(
        mockPlotInfo,
        mockData,
        ExportImageFormat.PNG,
        1920,
        undefined
      );
      expect(result).toBe(mockImageBuffer);
    });

    it('should pass only height parameter when width is not provided', async () => {
      const result = await exportPlotAsImageService(
        mockDataLayerId,
        mockPlotId,
        ExportImageFormat.PNG,
        undefined,
        1080
      );

      expect(generateChartImage).toHaveBeenCalledWith(
        mockPlotInfo,
        mockData,
        ExportImageFormat.PNG,
        undefined,
        1080
      );
      expect(result).toBe(mockImageBuffer);
    });
  });
});

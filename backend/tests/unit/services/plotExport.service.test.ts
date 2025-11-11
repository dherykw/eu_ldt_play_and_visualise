// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchDataLayerData } from '../../../src/services/dataLayerData.service';
import { listPlotByIdService } from '../../../src/services/plot.service';
import { exportPlotAsDataFileService } from '../../../src/services/plotExport.service';
import { DataLayerDataType } from '../../../src/types/dataLayer.types';
import {
  ExportFormat,
  PlotAssociationType,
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

describe('exportPlotAsDataFileService', () => {
  const mockDataLayerId = 'data-layer-123';
  const mockPlotId = 'plot-456';
  const mockPlotInfo = {
    id: 'plot-456',
    name: 'Test Plot',
    owner: 'user-123',
    associationType: PlotAssociationType.LAYER,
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

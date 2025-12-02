// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { jsPDF } from 'jspdf';
import {
  generateReportFileService,
  MAIN_IMAGE_DIMENSIONS,
} from '../../../src/services/report-file.service';
import { getReportWithMapAndPlotsByIdService } from '../../../src/services/report.service';
import { exportMapAsImage } from '../../../src/services/mapExport.service';
import { exportPlotAsImageService } from '../../../src/services/plotExport.service';
import { ReportWithMapResponse } from '../../../src/types/report.types';
import { PDF_CONFIG_DEFAULT } from '../../../src/utils/PdfBuilder';
import { MapScope } from '../../../src/types/map.types';
import { MapResponse } from '../../../src/utils/maps.mapper';

vi.mock('../../../src/services/report.service');
vi.mock('../../../src/services/mapExport.service');
vi.mock('../../../src/services/plotExport.service');
vi.mock('jspdf');

describe('Report File Service', () => {
  const mapId = 'map-123';
  const reportId = 'report-123';
  const userId = 'user-123';

  const mockMapResponse: MapResponse = {
    id: mapId,
    name: 'Test Map',
    owner: userId,
    scope: MapScope.PUBLIC,
    description: 'Test Map Description',
    style_url: 'style-url',
    map_image: 'map-image',
    municipalities: [],
    layers: [],
    plots: [],
  };

  const mockReport: ReportWithMapResponse = {
    id: reportId,
    name: 'Test Report',
    description: 'Test Description',
    scope: MapScope.PUBLIC,
    layers: ['layer-1'],
    plots: ['plot-1'],
    frecuency: 'weekly',
    map: {
      layers: [
        {
          map_id: mapId,
          datalayer_id: 'layer-1',
          key: 'key-1',
          configuration: {},
        },
      ],
      plots: [
        {
          map_id: mapId,
          plot_id: 'plot-1',
          configuration: { dataLayerId: 'data-layer-1' },
        },
      ],
    },
    owner: 'owner-123',
  };

  const mockMapImage = Buffer.from('test-map-image');

  let mockJsPdfInstance: any;

  beforeEach(() => {
    vi.clearAllMocks();

    mockJsPdfInstance = {
      text: vi.fn(),
      addImage: vi.fn(),
      output: vi.fn().mockReturnValue('pdf-array-buffer'),
      internal: {
        pageSize: {
          getWidth: vi.fn().mockReturnValue(595.28),
          getHeight: vi.fn().mockReturnValue(841.89),
        },
        getNumberOfPages: vi.fn().mockReturnValue(1),
      },
      setFontSize: vi.fn(),
      addPage: vi.fn(),
      setPage: vi.fn(),
      setTextColor: vi.fn(),
    };

    (jsPDF as unknown as any).mockImplementation(function jsPDFMockConstructor(
      this: any
    ) {
      return mockJsPdfInstance;
    });
    vi.mocked(getReportWithMapAndPlotsByIdService).mockResolvedValue(
      mockReport
    );
    vi.mocked(exportMapAsImage).mockResolvedValue(mockMapImage);
    vi.mocked(exportPlotAsImageService).mockResolvedValue(
      Buffer.from('test-plot-image')
    );
  });

  it('should generate a report file successfully', async () => {
    const result = await generateReportFileService(
      mockMapResponse,
      reportId,
      new Date()
    );

    expect(getReportWithMapAndPlotsByIdService).toHaveBeenCalledWith(
      mapId,
      reportId
    );
    expect(exportMapAsImage).toHaveBeenCalledWith(
      mockMapResponse,
      {
        format: 'png',
        width: MAIN_IMAGE_DIMENSIONS.width,
        height: MAIN_IMAGE_DIMENSIONS.height,
        legend: true,
      },
      mockReport.layers
    );
    expect(jsPDF).toHaveBeenCalled();
    expect(mockJsPdfInstance.setFontSize).toHaveBeenCalledWith(
      PDF_CONFIG_DEFAULT.title.fontSize
    );
    expect(mockJsPdfInstance.text).toHaveBeenCalledWith(
      mockReport.name,
      expect.any(Number),
      expect.any(Number),
      { align: 'center' }
    );
    expect(mockJsPdfInstance.addImage).toHaveBeenCalledWith(
      mockMapImage,
      'PNG',
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number)
    );
    expect(mockJsPdfInstance.output).toHaveBeenCalledWith('arraybuffer');
    expect(result).toBeInstanceOf(Buffer);
    expect(result.toString()).toBe('pdf-array-buffer');
  });

  it('should throw an error if report is not found', async () => {
    // @ts-expect-error
    vi.mocked(getReportWithMapAndPlotsByIdService).mockResolvedValue(null);

    await expect(
      generateReportFileService(mockMapResponse, reportId, new Date())
    ).rejects.toThrow('Report not found');
  });

  it('should handle errors from exportMapAsImage', async () => {
    const error = new Error('Failed to export map');
    vi.mocked(exportMapAsImage).mockRejectedValue(error);

    await expect(
      generateReportFileService(mockMapResponse, reportId, new Date())
    ).rejects.toThrow('Failed to export map');
  });

  it('should throw an error if map data is null', async () => {
    await expect(
      generateReportFileService(null, reportId, new Date())
    ).rejects.toThrow('Map not found');
  });

  it('should pass correct layers to exportMapAsImage', async () => {
    await generateReportFileService(mockMapResponse, reportId, new Date());

    expect(exportMapAsImage).toHaveBeenCalledWith(
      mockMapResponse,
      expect.objectContaining({
        format: 'png',
        width: MAIN_IMAGE_DIMENSIONS.width,
        height: MAIN_IMAGE_DIMENSIONS.height,
        legend: true,
      }),
      mockReport.layers
    );
  });

  it('should call exportPlotAsImageService with correct parameters for plots', async () => {
    await generateReportFileService(mockMapResponse, reportId, new Date());

    expect(exportPlotAsImageService).toHaveBeenCalledWith(
      'data-layer-1',
      'plot-1',
      'png',
      MAIN_IMAGE_DIMENSIONS.width / 2,
      MAIN_IMAGE_DIMENSIONS.height / 2
    );
  });

  it('should generate plots with default dimensions of 400x300', async () => {
    const mockPlotBuffer = Buffer.from('plot-image');
    vi.mocked(exportPlotAsImageService).mockResolvedValue(mockPlotBuffer);

    await generateReportFileService(mockMapResponse, reportId, new Date());

    expect(exportPlotAsImageService).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(String),
      'png',
      MAIN_IMAGE_DIMENSIONS.width / 2,
      MAIN_IMAGE_DIMENSIONS.height / 2
    );
  });

  it('should handle missing plot configurations gracefully', async () => {
    const reportWithMissingPlotConfig: ReportWithMapResponse = {
      ...mockReport,
      plots: ['plot-missing'],
      map: {
        ...mockReport.map,
        plots: [],
      },
    };

    vi.mocked(getReportWithMapAndPlotsByIdService).mockResolvedValue(
      reportWithMissingPlotConfig
    );

    const result = await generateReportFileService(
      mockMapResponse,
      reportId,
      new Date()
    );

    expect(exportPlotAsImageService).not.toHaveBeenCalled();
    expect(result).toBeInstanceOf(Buffer);
  });

  it('should handle plot export failures gracefully', async () => {
    vi.mocked(exportPlotAsImageService).mockRejectedValue(
      new Error('Plot export failed')
    );

    const result = await generateReportFileService(
      mockMapResponse,
      reportId,
      new Date()
    );

    expect(result).toBeInstanceOf(Buffer);
    expect(exportPlotAsImageService).toHaveBeenCalled();
  });
});

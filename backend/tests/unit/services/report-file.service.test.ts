// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { jsPDF } from 'jspdf';
import { generateReportFileService } from '../../../src/services/report-file.service';
import { getReportWithMapByIdService } from '../../../src/services/report.service';
import { exportMapAsImage } from '../../../src/services/mapExport.service';
import { ReportWithMapResponse } from '../../../src/types/report.types';
import { MapScope } from '../../../src/types/map.types';

vi.mock('../../../src/services/report.service');
vi.mock('../../../src/services/mapExport.service');
vi.mock('jspdf');

describe('Report File Service', () => {
  const mapId = 'map-123';
  const reportId = 'report-123';
  const userId = 'user-123';

  const mockReport: ReportWithMapResponse = {
    id: reportId,
    name: 'Test Report',
    description: 'Test Description',
    scope: 'PUBLIC' as MapScope,
    layers: ['layer-1'],
    plots: ['plot-1'],
    frecuency: 'weekly',
    map: {
      id: mapId,
      name: 'Test Map',
      owner_id: userId,
      scope_type: 'PUBLIC',
      description: 'Test Map Description',
      style_url: 'style-url',
      map_image: 'map-image',
      created_at: new Date(),
      updated_at: new Date(),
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
    };

    vi.mocked(jsPDF).mockImplementation(() => mockJsPdfInstance);
    vi.mocked(getReportWithMapByIdService).mockResolvedValue(mockReport);
    vi.mocked(exportMapAsImage).mockResolvedValue(mockMapImage);
  });

  it('should generate a report file successfully', async () => {
    const result = await generateReportFileService(mapId, reportId, userId);

    expect(getReportWithMapByIdService).toHaveBeenCalledWith(mapId, reportId);
    expect(exportMapAsImage).toHaveBeenCalledWith(
      mapId,
      userId,
      {
        format: 'png',
        width: 800,
        height: 600,
        legend: true,
      },
      ['layer-1']
    );
    expect(jsPDF).toHaveBeenCalled();
    expect(mockJsPdfInstance.text).toHaveBeenCalledWith(
      `Report: ${mockReport.name}`,
      10,
      10
    );
    expect(mockJsPdfInstance.text).toHaveBeenCalledWith(
      `Description: ${mockReport.description}`,
      10,
      20
    );
    expect(mockJsPdfInstance.text).toHaveBeenCalledWith(
      `Map: ${mockReport.map.name}`,
      10,
      30
    );
    expect(mockJsPdfInstance.text).toHaveBeenCalledWith(
      `Frecuency: ${mockReport.frecuency}`,
      10,
      40
    );
    expect(mockJsPdfInstance.addImage).toHaveBeenCalledWith(
      mockMapImage.toString('base64'),
      'PNG',
      10,
      50,
      180,
      100
    );
    expect(mockJsPdfInstance.output).toHaveBeenCalledWith('arraybuffer');
    expect(result).toBeInstanceOf(Buffer);
    expect(result.toString()).toBe('pdf-array-buffer');
  });

  it('should throw an error if report is not found', async () => {
    // @ts-expect-error
    vi.mocked(getReportWithMapByIdService).mockResolvedValue(null);

    await expect(
      generateReportFileService(mapId, reportId, userId)
    ).rejects.toThrow('Report not found');
  });

  it('should handle errors from exportMapAsImage', async () => {
    const error = new Error('Failed to export map');
    vi.mocked(exportMapAsImage).mockRejectedValue(error);

    await expect(
      generateReportFileService(mapId, reportId, userId)
    ).rejects.toThrow('Failed to export map');
  });
});

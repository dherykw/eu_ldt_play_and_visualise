// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { getReportWithMapByIdService } from './report.service.js';
import { exportMapAsImage } from './mapExport.service.js';
import { ReportWithMapResponse } from '../types/report.types.js';
import {
  PDF_CONFIG_DEFAULT,
  PdfBuilder,
  ReportImageInput,
} from '../utils/PdfBuilder.js';

async function generatePdf(report: ReportWithMapResponse, mapImage: Buffer) {
  const mainImage: ReportImageInput = {
    buffer: mapImage,
    dimensions: { width: 800, height: 600 },
    format: 'PNG',
  };
  const secondaryImages: ReportImageInput[] = [];
  const title = report.name;
  const builder = new PdfBuilder(PDF_CONFIG_DEFAULT);

  const pdfBuffer: Buffer = await builder
    .addTitle(title)
    .addMainImage(mainImage)
    .addSecondaryImages(secondaryImages)
    .build();

  return pdfBuffer;
}

export async function generateReportFileService(
  mapId: string,
  reportId: string,
  userId: string
): Promise<Buffer> {
  const report = await getReportWithMapByIdService(mapId, reportId);

  if (!report) {
    throw new Error('Report not found');
  }

  const exportData = {
    format: 'png',
    width: 800,
    height: 600,
    legend: true,
  };

  const mapImage = await exportMapAsImage(
    mapId,
    userId,
    exportData,
    report.layers
  );

  const pdfBuffer = await generatePdf(report, mapImage);

  return pdfBuffer;
}

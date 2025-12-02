// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { getReportWithMapAndPlotsByIdService } from './report.service.js';
import { exportMapAsImage } from './mapExport.service.js';
import { ReportWithMapResponse } from '../types/report.types.js';
import { MapResponse } from '../utils/maps.mapper.js';
import {
  PDF_CONFIG_DEFAULT,
  PdfBuilder,
  ReportImageInput,
} from '../utils/PdfBuilder.js';

async function generatePdf(
  report: ReportWithMapResponse,
  mapImage: Buffer,
  reportDate: Date
) {
  const mainImage: ReportImageInput = {
    buffer: mapImage,
    dimensions: { width: 800, height: 600 },
    format: 'PNG',
  };
  const secondaryImages: ReportImageInput[] = [];
  const title = report.name;
  const builder = new PdfBuilder(PDF_CONFIG_DEFAULT, title, reportDate);

  const pdfBuffer: Buffer = await builder
    .addTitle(title)
    .addMainImage(mainImage)
    .addSecondaryImages(secondaryImages)
    .build();

  return pdfBuffer;
}

export async function generateReportFileService(
  mapData: MapResponse | null,
  reportId: string,
  reportDate: Date
): Promise<Buffer> {
  if (!mapData) {
    throw new Error('Map not found');
  }

  const report = await getReportWithMapAndPlotsByIdService(
    mapData.id,
    reportId
  );

  if (!report) {
    throw new Error('Report not found');
  }

  const exportData = {
    format: 'png',
    width: 800,
    height: 600,
    legend: true,
  };

  const mapImage = await exportMapAsImage(mapData, exportData, report.layers);

  const pdfBuffer = await generatePdf(report, mapImage, reportDate);

  return pdfBuffer;
}

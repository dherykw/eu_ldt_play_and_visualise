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
import {
  preparePlotConfigurations,
  generatePlotImages,
} from '../utils/report.utils.js';

export const MAIN_IMAGE_DIMENSIONS = { width: 1100, height: 620 };

async function generatePdf(
  report: ReportWithMapResponse,
  mapImage: Buffer,
  reportDate: Date,
  secondaryImages: ReportImageInput[]
) {
  const mainImage: ReportImageInput = {
    buffer: mapImage,
    dimensions: MAIN_IMAGE_DIMENSIONS,
    format: 'PNG',
  };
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

  const exportMapData = {
    format: 'png',
    width: MAIN_IMAGE_DIMENSIONS.width,
    height: MAIN_IMAGE_DIMENSIONS.height,
    legend: true,
  };

  const mapImage = await exportMapAsImage(
    mapData,
    exportMapData,
    report.layers
  );

  const plotConfigurations = preparePlotConfigurations(report);
  const plotImages: ReportImageInput[] = await generatePlotImages(
    plotConfigurations,
    exportMapData.width / 2,
    exportMapData.height / 2
  );

  const pdfBuffer = await generatePdf(report, mapImage, reportDate, plotImages);

  return pdfBuffer;
}

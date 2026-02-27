// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import sharp from 'sharp';
import { ReportResponseData } from '../types/report.types.js';
import {
  PDF_CONFIG_DEFAULT,
  PdfBuilder,
  ReportImageInput,
} from './PdfBuilder.js';
import { exportPlotAsImageService } from '../services/plotExport.service.js';
import { ExportImageFormat } from '../types/plots.type.js';

export const getFileReportName = (timeStamp: number) => {
  return `report_${timeStamp}.pdf`;
};

export async function generateErrorPlotImage(
  width: number,
  height: number
): Promise<Buffer> {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 204, g: 204, b: 204 },
    },
  })
    .png()
    .toBuffer();
}

export interface PlotConfiguration {
  plotId: string;
  dataLayerId: string | null;
  hasError: boolean;
}

export function preparePlotConfigurations(
  report: ReportResponseData
): PlotConfiguration[] {
  if (!report.plots || report.plots.length === 0) {
    return [];
  }

  return report.plots.map((plotId) => {
    const plotConfig = report.map?.plots?.find((p) => p.id === plotId);

    if (!plotConfig?.configuration?.dataLayerId) {
      return {
        plotId,
        dataLayerId: null,
        hasError: true,
      };
    }

    return {
      plotId,
      dataLayerId: plotConfig.configuration.dataLayerId,
      hasError: false,
    };
  });
}

export async function generatePlotImages(
  plotConfigurations: PlotConfiguration[],
  plotWidth: number = 400,
  plotHeight: number = 300
): Promise<ReportImageInput[]> {
  if (plotConfigurations.length === 0) {
    return [];
  }

  const plotImages: ReportImageInput[] = [];

  for (const config of plotConfigurations) {
    if (config.hasError) {
      const errorBuffer = await generateErrorPlotImage(plotWidth, plotHeight);
      plotImages.push({
        buffer: errorBuffer,
        dimensions: { width: plotWidth, height: plotHeight },
        format: 'PNG',
      });
    } else {
      try {
        const imageBuffer = await exportPlotAsImageService(
          config.dataLayerId!,
          config.plotId,
          ExportImageFormat.PNG,
          plotWidth,
          plotHeight
        );
        plotImages.push({
          buffer: imageBuffer,
          dimensions: { width: plotWidth, height: plotHeight },
          format: 'PNG',
        });
      } catch {
        const errorBuffer = await generateErrorPlotImage(plotWidth, plotHeight);
        plotImages.push({
          buffer: errorBuffer,
          dimensions: { width: plotWidth, height: plotHeight },
          format: 'PNG',
        });
      }
    }
  }

  return plotImages;
}

export async function generatePdf(
  report: ReportResponseData,
  mapImage: Buffer,
  mainImageDimensions: { width: number; height: number },
  reportDate: Date,
  secondaryImages: ReportImageInput[]
) {
  if (!report.map || !report.map.plots) {
    throw new Error('Report map data is required for PDF generation');
  }

  const mainImage: ReportImageInput = {
    buffer: mapImage,
    dimensions: mainImageDimensions,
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

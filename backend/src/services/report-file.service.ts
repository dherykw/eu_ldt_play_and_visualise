// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { jsPDF as JsPDF } from 'jspdf';
import { getReportWithMapByIdService } from './report.service.js';
import { exportMapAsImage } from './mapExport.service.js';
import { ReportWithMapResponse } from '../types/report.types.js';

function generatePdf(report: ReportWithMapResponse, mapImage: Buffer): Buffer {
  const doc = new JsPDF();

  doc.text(`Report: ${report.name}`, 10, 10);
  doc.text(`Description: ${report.description}`, 10, 20);
  doc.text(`Map: ${report.map.name}`, 10, 30);
  doc.text(`Frecuency: ${report.frecuency}`, 10, 40);

  if (mapImage) {
    const image = Buffer.from(mapImage).toString('base64');
    doc.addImage(image, 'PNG', 10, 50, 180, 100);
  }

  const pdfBuffer = doc.output('arraybuffer');
  return Buffer.from(pdfBuffer);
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

  const pdfBuffer = generatePdf(report, mapImage);

  return pdfBuffer;
}

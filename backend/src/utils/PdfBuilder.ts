// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { jsPDF as JsPDF, TextOptionsLight } from 'jspdf';

export const PDF_CONFIG_DEFAULT = {
  doc: {
    unit: 'pt' as const,
    format: 'a4' as const,
  },
  layout: {
    margins: {
      top: 75,
      right: 50,
      bottom: 50,
      left: 50,
    },
  },
  title: {
    fontSize: 25,
    marginBottom: 50,
  },
  mainImage: {
    maxHeightRatio: 1 / 3,
    marginBottom: 30,
  },
  secondaryImages: {
    columnGap: 20,
    rowGap: 20,
  },
};

export type PdfConfig = typeof PDF_CONFIG_DEFAULT;

type ImageDimensions = { width: number; height: number };
export type ReportImageInput = {
  buffer: Buffer;
  dimensions: ImageDimensions;
  format: 'PNG' | 'JPEG' | 'JPG';
};

const calculateColumnLayout = (
  pageWidth: number,
  pageMargins: { left: number; right: number },
  columnGap: number
): { columnWidth: number; leftColumnX: number; rightColumnX: number } => {
  const availableWidth = pageWidth - pageMargins.left - pageMargins.right;
  const columnWidth = (availableWidth - columnGap) / 2;
  const leftColumnX = pageMargins.left;
  const rightColumnX = pageMargins.left + columnWidth + columnGap;
  return { columnWidth, leftColumnX, rightColumnX };
};

const calculateFitDimensions = (
  original: ImageDimensions,
  container: { width: number; height: number }
): ImageDimensions => {
  const containerRatio = container.width / container.height;
  const imageRatio = original.width / original.height;

  if (imageRatio > containerRatio) {
    const newHeight = container.width / imageRatio;
    return { width: container.width, height: newHeight };
  }
  const newWidth = container.height * imageRatio;
  return { width: newWidth, height: container.height };
};

export class PdfBuilder {
  private readonly config: PdfConfig;

  private readonly doc: JsPDF;

  private yPos: number;

  private readonly pageWidth: number;

  private readonly pageHeight: number;

  private readonly headerText: string;

  private readonly reportDate: Date;

  constructor(config: PdfConfig, headerText: string, reportDate: Date) {
    this.config = config;
    this.headerText = headerText;
    this.reportDate = reportDate;
    this.doc = new JsPDF({
      unit: this.config.doc.unit,
      format: this.config.doc.format,
    });
    this.pageWidth = this.doc.internal.pageSize.getWidth();
    this.pageHeight = this.doc.internal.pageSize.getHeight();
    this.yPos = this.config.layout.margins.top;
  }

  addTitle(title: string): this {
    this.doc.setFontSize(this.config.title.fontSize);
    const textOptions: TextOptionsLight = { align: 'center' };
    this.doc.text(title, this.pageWidth / 2, this.yPos, textOptions);
    this.yPos += this.config.title.marginBottom;
    return this;
  }

  addMainImage(mainImage: ReportImageInput): this {
    const pageMargins = this.config.layout.margins;
    const availableWidth =
      this.pageWidth - pageMargins.left - pageMargins.right;
    const availableHeight =
      this.pageHeight * this.config.mainImage.maxHeightRatio;

    const fitDims = calculateFitDimensions(mainImage.dimensions, {
      width: availableWidth,
      height: availableHeight,
    });
    const xPos = pageMargins.left + (availableWidth - fitDims.width) / 2;

    this.doc.addImage(
      mainImage.buffer,
      mainImage.format,
      xPos,
      this.yPos,
      fitDims.width,
      fitDims.height
    );
    this.yPos += fitDims.height + this.config.mainImage.marginBottom;
    return this;
  }

  addSecondaryImages(secondaryImages: ReportImageInput[]): this {
    if (secondaryImages.length === 0) {
      return this;
    }

    const pageMargins = this.config.layout.margins;
    const { columnWidth, leftColumnX, rightColumnX } = calculateColumnLayout(
      this.pageWidth,
      pageMargins,
      this.config.secondaryImages.columnGap
    );
    const { rowGap } = this.config.secondaryImages;
    let maxHeightInRow = 0;

    secondaryImages.forEach((image, index) => {
      const isLeftColumn = index % 2 === 0;

      if (isLeftColumn && index > 0) {
        this.yPos += maxHeightInRow + rowGap;
        maxHeightInRow = 0;
      }

      const scaledHeight =
        (image.dimensions.height * columnWidth) / image.dimensions.width;
      maxHeightInRow = Math.max(maxHeightInRow, scaledHeight);

      if (this.yPos + scaledHeight > this.pageHeight - pageMargins.bottom) {
        this.doc.addPage();
        this.yPos = pageMargins.top;
        this.addHeaderAndFooter();
        maxHeightInRow = scaledHeight;
      }

      const xPos = isLeftColumn ? leftColumnX : rightColumnX;
      this.doc.addImage(
        image.buffer,
        image.format,
        xPos,
        this.yPos,
        columnWidth,
        scaledHeight
      );
    });

    return this;
  }

  private addHeaderAndFooter(): void {
    const totalPages = (this.doc.internal as any).getNumberOfPages();
    for (let i = 1; i <= totalPages; i += 1) {
      this.doc.setPage(i);
      this.doc.setFontSize(10);
      this.doc.setTextColor(150);

      const headerY = this.config.layout.margins.top / 2;
      this.doc.text(this.headerText, this.config.layout.margins.left, headerY);

      const pad = (n: number) => n.toString().padStart(2, '0');
      const date = `${pad(this.reportDate.getUTCDate())}/${pad(this.reportDate.getUTCMonth() + 1)}/${this.reportDate.getUTCFullYear().toString().slice(-2)}`;
      const time = `${pad(this.reportDate.getUTCHours())}:${pad(this.reportDate.getUTCMinutes())}:${pad(this.reportDate.getUTCSeconds())} UTC`;
      const dateText = `${date} ${time}`;
      this.doc.text(
        dateText,
        this.pageWidth - this.config.layout.margins.right,
        headerY,
        { align: 'right' }
      );

      const footerText = `${i} / ${totalPages}`;
      const footerY = this.pageHeight - this.config.layout.margins.bottom / 2;
      this.doc.text(footerText, this.pageWidth / 2, footerY, {
        align: 'center',
      });
    }
  }

  async build(): Promise<Buffer> {
    this.addHeaderAndFooter();
    const arrayBuffer = this.doc.output('arraybuffer');
    return Buffer.from(arrayBuffer);
  }
}

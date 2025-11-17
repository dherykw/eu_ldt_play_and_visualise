import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  PDF_CONFIG_DEFAULT,
  PdfBuilder,
  ReportImageInput,
} from '../../../src/utils/PdfBuilder';

const mockAddPage = vi.fn();
const mockAddImage = vi.fn();
const mockSetFontSize = vi.fn();
const mockText = vi.fn();
const mockOutput = vi.fn().mockReturnValue(new ArrayBuffer(8));
const mockSetPage = vi.fn();
const mockSetTextColor = vi.fn();

vi.mock('jspdf', () => {
  return {
    jsPDF: vi.fn().mockImplementation(() => {
      return {
        addPage: mockAddPage,
        addImage: mockAddImage,
        setFontSize: mockSetFontSize,
        text: mockText,
        output: mockOutput,
        internal: {
          pageSize: {
            getWidth: () => 595,
            getHeight: () => 842,
          },
          getNumberOfPages: () => 1,
        },
        setPage: mockSetPage,
        setTextColor: mockSetTextColor,
      };
    }),
  };
});

describe('PdfBuilder', () => {
  let builder: PdfBuilder;
  const config = PDF_CONFIG_DEFAULT;
  const headerText = 'Header';
  const reportDate = new Date('2025-01-01T12:00:00Z');

  beforeEach(() => {
    vi.clearAllMocks();
    builder = new PdfBuilder(config, headerText, reportDate);
  });

  it('should be instantiated correctly', async () => {
    expect(builder).toBeInstanceOf(PdfBuilder);
    const { jsPDF } = await import('jspdf');
    expect(jsPDF).toHaveBeenCalledWith({
      unit: config.doc.unit,
      format: config.doc.format,
    });
  });

  describe('addTitle', () => {
    it('should add a title to the document', () => {
      const title = 'Test Report';
      builder.addTitle(title);

      expect(mockSetFontSize).toHaveBeenCalledWith(config.title.fontSize);
      expect(mockText).toHaveBeenCalledWith(
        title,
        595 / 2,
        config.layout.margins.top,
        {
          align: 'center',
        }
      );
    });
  });

  describe('addMainImage', () => {
    it('should add a main image to the document, respecting the position after a title', () => {
      const image: ReportImageInput = {
        buffer: Buffer.from('test-image'),
        dimensions: { width: 800, height: 600 },
        format: 'PNG',
      };

      builder.addTitle('Title');
      builder.addMainImage(image);

      expect(mockAddImage).toHaveBeenCalled();
      const addImageCall = mockAddImage.mock.calls[0];
      const [buffer, format, x, y, width, height] = addImageCall;

      const expectedYPosAfterTitle =
        config.layout.margins.top + config.title.marginBottom;

      expect(buffer).toBe(image.buffer);
      expect(format).toBe(image.format);
      expect(x).toBeGreaterThan(config.layout.margins.left);
      expect(y).toBe(expectedYPosAfterTitle);
      expect(width).toBeLessThanOrEqual(
        595 - config.layout.margins.left - config.layout.margins.right
      );
      expect(height).toBeLessThanOrEqual(842 * config.mainImage.maxHeightRatio);
    });
  });

  describe('addSecondaryImages', () => {
    const createImage = (width: number, height: number): ReportImageInput => ({
      buffer: Buffer.from(`image-${width}x${height}`),
      dimensions: { width, height },
      format: 'JPEG',
    });

    it('should do nothing if no images are provided', () => {
      builder.addSecondaryImages([]);
      expect(mockAddImage).not.toHaveBeenCalled();
    });

    it('should add a single image in the left column', () => {
      const images = [createImage(400, 300)];
      builder.addSecondaryImages(images);

      expect(mockAddImage).toHaveBeenCalledTimes(1);
      const { calls } = mockAddImage.mock;
      expect(calls[0][2]).toBe(config.layout.margins.left);
      expect(calls[0][3]).toBe(config.layout.margins.top);
    });

    it('should add two images in a single row', () => {
      const images = [createImage(400, 300), createImage(400, 300)];
      builder.addSecondaryImages(images);

      expect(mockAddImage).toHaveBeenCalledTimes(2);
      const { calls } = mockAddImage.mock;
      const firstImageY = calls[0][3];
      const secondImageY = calls[1][3];

      expect(secondImageY).toBe(firstImageY);
    });

    it('should add three images in two rows', () => {
      const images = [
        createImage(400, 300),
        createImage(400, 300),
        createImage(400, 300),
      ];
      builder.addSecondaryImages(images);

      expect(mockAddImage).toHaveBeenCalledTimes(3);
      const { calls } = mockAddImage.mock;
      const firstRowY = calls[0][3];
      const secondRowY = calls[2][3];

      expect(calls[1][3]).toBe(firstRowY); // Second image on the same row
      expect(secondRowY).toBeGreaterThan(firstRowY); // Third image on a new row
    });

    it('should add a new page if content overflows', () => {
      // Create many images to force an overflow.
      const images = new Array(20).fill(createImage(300, 200));
      builder.addSecondaryImages(images);
      expect(mockAddPage).toHaveBeenCalled();
    });
  });

  describe('build', () => {
    it('should produce a PDF buffer', async () => {
      const result = await builder.build();
      expect(mockOutput).toHaveBeenCalledWith('arraybuffer');
      expect(result).toBeInstanceOf(Buffer);
    });
  });
});

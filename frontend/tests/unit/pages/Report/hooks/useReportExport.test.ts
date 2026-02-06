// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { act, renderHook } from '@testing-library/react';
import useFileDownload from '../../../../../src/hooks/useFileDownload';
import useReportExport from '../../../../../src/pages/Report/hooks/useReportExport';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en' },
  }),
}));

jest.mock('../../../../../src/hooks/useFileDownload');

describe('useReportExport', () => {
  const mockDownloadFile = jest.fn();
  const mockSetSuccessNotification = jest.fn();
  const mockSetOperationError = jest.fn();

  const defaultProps = {
    domainKey: 'domains.reports',
    setSuccessNotification: mockSetSuccessNotification,
    setOperationError: mockSetOperationError,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useFileDownload as jest.Mock).mockReturnValue({
      downloadFile: mockDownloadFile,
    });
  });

  describe('Initialization', () => {
    it('should initialize with exportReport function', () => {
      const { result } = renderHook(() => useReportExport(defaultProps));

      expect(result.current.exportReport).toBeDefined();
      expect(typeof result.current.exportReport).toBe('function');
    });
  });

  describe('exportReport', () => {
    it('should successfully export report', async () => {
      mockDownloadFile.mockResolvedValue(undefined);

      const { result } = renderHook(() => useReportExport(defaultProps));

      await act(async () => {
        await result.current.exportReport('map-123', 'report-456');
      });

      expect(mockDownloadFile).toHaveBeenCalledWith('/maps/map-123/reports/report-456/file', {
        filename: 'report-report-456.pdf',
      });

      expect(mockSetSuccessNotification).toHaveBeenCalledWith({
        message: 'domains.reports.export_success',
        severity: 'success',
      });

      expect(mockSetOperationError).not.toHaveBeenCalled();
    });

    it('should handle export error', async () => {
      const exportError = new Error('Export failed');
      mockDownloadFile.mockRejectedValue(exportError);

      const { result } = renderHook(() => useReportExport(defaultProps));

      await expect(
        act(async () => {
          await result.current.exportReport('map-123', 'report-456');
        }),
      ).rejects.toThrow('Export failed');

      expect(mockSetOperationError).toHaveBeenCalledWith({
        message: 'domains.reports.export_error',
        severity: 'error',
      });

      expect(mockSetSuccessNotification).not.toHaveBeenCalled();
    });

    it('should throw error after handling', async () => {
      const customError = new Error('Custom export error');
      mockDownloadFile.mockRejectedValue(customError);

      const { result } = renderHook(() => useReportExport(defaultProps));

      await expect(
        act(async () => {
          await result.current.exportReport('map-1', 'report-1');
        }),
      ).rejects.toThrow('Custom export error');
    });

    it('should handle different domainKey', async () => {
      mockDownloadFile.mockResolvedValue(undefined);

      const customProps = {
        ...defaultProps,
        domainKey: 'domains.customReports',
      };

      const { result } = renderHook(() => useReportExport(customProps));

      await act(async () => {
        await result.current.exportReport('map-1', 'report-1');
      });

      expect(mockSetSuccessNotification).toHaveBeenCalledWith({
        message: 'domains.customReports.export_success',
        severity: 'success',
      });
    });

    it('should construct correct API URL with different IDs', async () => {
      mockDownloadFile.mockResolvedValue(undefined);

      const { result } = renderHook(() => useReportExport(defaultProps));

      await act(async () => {
        await result.current.exportReport('test-map-id', 'test-report-id');
      });

      expect(mockDownloadFile).toHaveBeenCalledWith(
        '/maps/test-map-id/reports/test-report-id/file',
        {
          filename: 'report-test-report-id.pdf',
        },
      );
    });

    it('should handle network errors', async () => {
      const networkError = new Error('Network timeout');
      mockDownloadFile.mockRejectedValue(networkError);

      const { result } = renderHook(() => useReportExport(defaultProps));

      await expect(
        act(async () => {
          await result.current.exportReport('map-1', 'report-1');
        }),
      ).rejects.toThrow('Network timeout');

      expect(mockSetOperationError).toHaveBeenCalled();
    });

    it('should handle 404 errors', async () => {
      const notFoundError = new Error('Report not found');
      mockDownloadFile.mockRejectedValue(notFoundError);

      const { result } = renderHook(() => useReportExport(defaultProps));

      await expect(
        act(async () => {
          await result.current.exportReport('invalid-map', 'invalid-report');
        }),
      ).rejects.toThrow('Report not found');

      expect(mockSetOperationError).toHaveBeenCalledWith({
        message: 'domains.reports.export_error',
        severity: 'error',
      });
    });
  });

  describe('Memoization', () => {
    it('should update exportReport when dependencies change', () => {
      const { result, rerender } = renderHook((props) => useReportExport(props), {
        initialProps: defaultProps,
      });

      const firstExportReport = result.current.exportReport;

      const newSetSuccessNotification = jest.fn();
      rerender({
        ...defaultProps,
        setSuccessNotification: newSetSuccessNotification,
      });

      const secondExportReport = result.current.exportReport;

      expect(firstExportReport).not.toBe(secondExportReport);
    });
  });

  describe('Multiple exports', () => {
    it('should handle multiple sequential exports', async () => {
      mockDownloadFile.mockResolvedValue(undefined);

      const { result } = renderHook(() => useReportExport(defaultProps));

      await act(async () => {
        await result.current.exportReport('map-1', 'report-1');
      });

      await act(async () => {
        await result.current.exportReport('map-2', 'report-2');
      });

      await act(async () => {
        await result.current.exportReport('map-3', 'report-3');
      });

      expect(mockDownloadFile).toHaveBeenCalledTimes(3);
      expect(mockSetSuccessNotification).toHaveBeenCalledTimes(3);
    });

    it('should handle mixed success and error exports', async () => {
      const { result } = renderHook(() => useReportExport(defaultProps));

      mockDownloadFile.mockResolvedValueOnce(undefined);
      await act(async () => {
        await result.current.exportReport('map-1', 'report-1');
      });

      expect(mockSetSuccessNotification).toHaveBeenCalledTimes(1);

      mockDownloadFile.mockRejectedValueOnce(new Error('Failed'));
      try {
        await act(async () => {
          await result.current.exportReport('map-2', 'report-2');
        });
      } catch {
        // Expected
      }

      expect(mockSetOperationError).toHaveBeenCalledTimes(1);

      mockDownloadFile.mockResolvedValueOnce(undefined);
      await act(async () => {
        await result.current.exportReport('map-3', 'report-3');
      });

      expect(mockSetSuccessNotification).toHaveBeenCalledTimes(2);
    });
  });
});

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useFileDownload from '../../../hooks/useFileDownload';

interface UseReportExportProps {
  domainKey: string;
  setSuccessNotification: (notification: { message: string; severity: 'success' }) => void;
  setOperationError: (error: { message: string; severity: 'error' }) => void;
}

const useReportExport = ({
  domainKey,
  setSuccessNotification,
  setOperationError,
}: UseReportExportProps) => {
  const { t } = useTranslation();
  const { downloadFile } = useFileDownload();
  const [isExporting, setIsExporting] = useState(false);

  const exportReport = useCallback(
    async (mapId: string, reportId: string): Promise<void> => {
      setIsExporting(true);
      try {
        const url = `/maps/${mapId}/reports/${reportId}/file`;

        await downloadFile(url, {
          filename: `report-${reportId}.pdf`,
        });

        setSuccessNotification({
          message: t(`${domainKey}.export_success`),
          severity: 'success',
        });
      } catch (error) {
        setOperationError({
          message: t(`${domainKey}.export_error`),
          severity: 'error',
        });
        throw error;
      } finally {
        setIsExporting(false);
      }
    },
    [t, domainKey, setSuccessNotification, setOperationError],
  );
  return { exportReport, isExporting };
};

export default useReportExport;

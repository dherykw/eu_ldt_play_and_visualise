// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useApiService } from '../../../context/ApiServiceContext';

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
  const apiService = useApiService();

  const exportReport = useCallback(
    async (mapId: string, reportId: string): Promise<void> => {
      try {
        const url = `/maps/${mapId}/reports/${reportId}/file`;
        await apiService.request<Blob>(url, 'GET', { responseFormat: 'blob' });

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
      }
    },
    [apiService, t, domainKey, setSuccessNotification, setOperationError],
  );

  return { exportReport };
};

export default useReportExport;

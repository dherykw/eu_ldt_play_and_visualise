// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useCallback } from 'react';
import { useApiService } from '../context/ApiServiceContext';

interface DownloadOptions {
  filename?: string;
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
}

const useFileDownload = () => {
  const apiService = useApiService();

  const downloadFile = useCallback(
    async (url: string, options: DownloadOptions = {}): Promise<void> => {
      const { filename = 'download.pdf', onSuccess, onError } = options;

      try {
        const blob = await apiService.request<Blob>(url, 'GET', { responseFormat: 'blob' });

        const downloadUrl = globalThis.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.setAttribute('download', filename);
        const container = document.createDocumentFragment();
        container.appendChild(link);
        link.click();

        link.remove();
        globalThis.URL.revokeObjectURL(downloadUrl);

        if (onSuccess) {
          onSuccess();
        }
      } catch (error) {
        if (onError) {
          onError(error);
        } else {
          throw error;
        }
      }
    },
    [apiService],
  );

  return { downloadFile };
};

export default useFileDownload;

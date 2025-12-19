// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useState, useEffect } from 'react';
import useList from '../../../hooks/useList';
import { useApiService } from '../../../context/ApiServiceContext';
import { ReportsModel } from '../../../models/reports.model';

interface UseReportNameResolverResult {
  reportName: string;
  isLoading: boolean;
}

export const useReportNameResolver = (
  mapId: string | undefined,
  reportId: string | undefined,
): UseReportNameResolverResult => {
  const apiService = useApiService();
  const [reportName, setReportName] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const {
    data: reportsData,
    loading: reportsLoading,
    setTrigger: setReportsTrigger,
  } = useList<ReportsModel>(apiService, `maps/${mapId}/reports`);

  useEffect(() => {
    if (mapId) {
      setReportsTrigger(Date.now());
    }
  }, [setReportsTrigger, mapId]);

  useEffect(() => {
    if (reportsLoading) return;

    if (!reportsData || reportsData.length === 0 || !reportId) {
      setReportName('');
      setIsLoading(false);
      return;
    }

    const currentReport = reportsData.find((report) => report.id === reportId);
    setReportName(currentReport ? currentReport.name : '');
    setIsLoading(false);
  }, [reportsData, reportsLoading, reportId]);

  return { reportName, isLoading };
};

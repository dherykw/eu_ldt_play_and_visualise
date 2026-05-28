// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import { IconButton, Tooltip } from '@mui/material';
import Box from '@mui/material/Box';
import { GridColDef } from '@mui/x-data-grid';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import type { PVSnackbarProps } from '../../components/PVSnackbar/PVSnackbar';
import PVSnackbar from '../../components/PVSnackbar/PVSnackbar';
import useFileDownload from '../../hooks/useFileDownload';
import { InstanceModel } from '../../models/instances.model';
import { CustomError } from '../../services/api';
import { formatDateTime } from '../../utils/dateUtils';

interface InstancesListProps {
  readonly data: InstanceModel[];
  readonly pagination?: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  readonly currentPageSize?: number;
  readonly onPageChange?: (page: number) => void;
  readonly onPageSizeChange?: (pageSize: number) => void;
  readonly onPublish: (instance: InstanceModel) => void;
}

interface SnackbarState {
  id: string;
  severity: PVSnackbarProps['severity'];
  message: string;
}

function InstancesList({
  data,
  pagination,
  currentPageSize,
  onPageChange,
  onPageSizeChange,
  onPublish,
}: InstancesListProps) {
  const { t } = useTranslation();
  const { downloadFile } = useFileDownload();
  const [activeSnackbars, setActiveSnackbars] = useState<SnackbarState[]>([]);

  const muiPage = pagination ? pagination.page - 1 : 0;

  const handlePageChange = (muiPage: number) => {
    onPageChange?.(muiPage + 1);
  };

  const handleDownload = async (instance: InstanceModel) => {
    const mapId = instance.report?.map_id;
    const reportId = instance.report_id;
    const instanceId = instance.id;

    if (!mapId || !reportId) {
      return;
    }

    const url = `/maps/${mapId}/reports/${reportId}/instances/${instanceId}/file`;

    try {
      await downloadFile(url, {
        filename: `report-${instanceId}.pdf`,
      });
    } catch (error) {
      let errorMessage = t('common.fetchError');

      if (error instanceof CustomError) {
        const statusCode = Number(error.code);
        if (statusCode >= 500) {
          errorMessage = t('common.serverError');
        }
      }

      setActiveSnackbars((prev) => [
        ...prev,
        {
          id: `download-error-${Date.now()}`,
          severity: 'error' as const,
          message: errorMessage,
        },
      ]);
    }
  };

  const columns: GridColDef<InstanceModel>[] = [
    {
      field: 'map_name',
      headerName: t('domains.reports.fields.map_associated'),
      flex: 0.6,
      sortable: true,
      disableColumnMenu: true,
      valueGetter: (_value, row) => row.report?.map?.name ?? row.map_name ?? '-',
    },
    {
      field: 'created_at',
      headerName: t('domains.reports.fields.creation_date'),
      flex: 0.6,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => <Box>{formatDateTime(params.value)}</Box>,
    },
    {
      field: 'actions',
      renderHeader: () => null,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      width: 120,
      renderCell: (params) => {
        const canPublish = params.row.actions?.canPublish ?? false;

        return (
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5, width: '100%' }}>
            {canPublish && (
              <Tooltip title={t('common.publish.button')}>
                <IconButton aria-label="publish" onClick={() => onPublish(params.row)} size="small">
                  <CloudUploadOutlinedIcon />
                </IconButton>
              </Tooltip>
            )}
            <Tooltip title={t('common.download')}>
              <IconButton
                aria-label="download"
                onClick={() => handleDownload(params.row)}
                size="small"
              >
                <DownloadOutlinedIcon />
              </IconButton>
            </Tooltip>
          </Box>
        );
      },
    },
  ];

  return (
    <>
      <GenericDataGrid
        variants={{ scope: 'crud' }}
        rows={data}
        columns={columns}
        disableRowSelectionOnClick
        testId="instances-list"
        serverPagination={!!pagination}
        totalRows={pagination?.total}
        currentPage={muiPage}
        currentPageSize={currentPageSize}
        onPageChange={handlePageChange}
        onPageSizeChange={onPageSizeChange}
      />
      {activeSnackbars.map((snackbar) => (
        <PVSnackbar key={snackbar.id} severity={snackbar.severity} message={snackbar.message} />
      ))}
    </>
  );
}

export default InstancesList;

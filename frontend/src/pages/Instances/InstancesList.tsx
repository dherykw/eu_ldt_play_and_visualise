// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import Box from '@mui/material/Box';
import { GridColDef } from '@mui/x-data-grid';
import { useTranslation } from 'react-i18next';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import { IconButton } from '@mui/material';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import { InstanceModel } from '../../models/instances.model';
import { formatDateTime } from '../../utils/dateUtils';
import { useApiService } from '../../context/ApiServiceContext';

interface InstancesListProps {
  readonly data: InstanceModel[];
  readonly checkboxSelection: boolean;
}

function InstancesList({ data, checkboxSelection }: InstancesListProps) {
  const { t } = useTranslation();
  const apiService = useApiService();

  const handleDownload = async (instance: InstanceModel) => {
    const mapId = instance.report?.map_id;
    const reportId = instance.report_id;
    const instanceId = instance.id;

    if (!mapId || !reportId) {
      return;
    }

    const url = `/maps/${mapId}/reports/${reportId}/instances/${instanceId}/file`;
    const blob = await apiService.request<Blob>(url, 'GET', { responseFormat: 'blob' });

    const downloadUrl = globalThis.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.setAttribute('download', `report-${instanceId}.pdf`);
    const container = document.createDocumentFragment();
    container.appendChild(link);
    link.click();

    link.remove();
    globalThis.URL.revokeObjectURL(downloadUrl);
  };

  const columns: GridColDef<InstanceModel>[] = [
    {
      field: 'map_name',
      headerName: t('domains.reports.fields.map_associated'),
      flex: 0.6,
      sortable: true,
      disableColumnMenu: true,
      valueGetter: (_value, row) => row.map_name || '-',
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
      width: 80,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
          <IconButton aria-label="download" onClick={() => handleDownload(params.row)} size="small">
            <DownloadOutlinedIcon />
          </IconButton>
        </Box>
      ),
    },
  ];

  return (
    <GenericDataGrid
      variants={{ scope: 'crud' }}
      rows={data}
      columns={columns}
      checkboxSelection={checkboxSelection}
      disableRowSelectionOnClick
      testId="instances-list"
    />
  );
}

export default InstancesList;

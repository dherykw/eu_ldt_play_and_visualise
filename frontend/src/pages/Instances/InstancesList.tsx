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
import useFileDownload from '../../hooks/useFileDownload';

interface InstancesListProps {
  readonly data: InstanceModel[];
  readonly checkboxSelection: boolean;
}

function InstancesList({ data, checkboxSelection }: InstancesListProps) {
  const { t } = useTranslation();
  const { downloadFile } = useFileDownload();

  const handleDownload = async (instance: InstanceModel) => {
    const mapId = instance.report?.map_id;
    const reportId = instance.report_id;
    const instanceId = instance.id;

    if (!mapId || !reportId) {
      return;
    }

    const url = `/maps/${mapId}/reports/${reportId}/instances/${instanceId}/file`;
    await downloadFile(url, {
      filename: `report-${instanceId}.pdf`,
    });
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

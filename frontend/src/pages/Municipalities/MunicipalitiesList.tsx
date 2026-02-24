// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import Box from '@mui/material/Box';
import { GridColDef } from '@mui/x-data-grid';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import PVActionsMenu, { createDefaultPVActions } from '../../components/PVDataGrid/PVActionsMenu';
import GenericDataGrid from '../../components/PVDataGrid/PVDataGrid';
import { ListActions } from '../../crud/CrudView';
import { MunicipalitiesModel } from '../../models/municipalities.model';
import { renderCellWithEllipsis } from '../../utils/ellipsis.utils';

interface MunicipalitiesListProps {
  readonly data: MunicipalitiesModel[];
  readonly actions: ListActions<MunicipalitiesModel>;
  readonly checkboxSelection: boolean;
  readonly pagination?: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  readonly currentPageSize?: number;
  readonly onPageChange?: (page: number) => void;
  readonly onPageSizeChange?: (pageSize: number) => void;
}

function MunicipalitiesList({
  data,
  actions,
  checkboxSelection,
  pagination,
  currentPageSize,
  onPageChange,
  onPageSizeChange,
}: MunicipalitiesListProps) {
  const { t } = useTranslation();

  const muiPage = pagination ? pagination.page - 1 : 0;

  const handlePageChange = (muiPage: number) => {
    onPageChange?.(muiPage + 1);
  };

  const getActions = useCallback(
    (record: MunicipalitiesModel) => {
      const editAction = () => actions?.onEdit?.(record);
      const removeAction = () => actions?.onRemove?.(record);
      return createDefaultPVActions(t, editAction, removeAction);
    },
    [t, actions],
  );

  const columns: GridColDef<MunicipalitiesModel>[] = [
    {
      field: 'name',
      headerName: t('domains.municipalities.fields.name'),
      flex: 0.6,
      sortable: true,
      disableColumnMenu: true,
      renderCell: renderCellWithEllipsis,
    },
    {
      field: 'region',
      headerName: t('domains.municipalities.fields.region'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
      renderCell: renderCellWithEllipsis,
    },
    {
      field: 'actions',
      renderHeader: () => null,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
          <PVActionsMenu<MunicipalitiesModel>
            record={params.row}
            actions={getActions(params.row)}
          />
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
      testId="data-list"
      serverPagination={!!pagination}
      totalRows={pagination?.total}
      currentPage={muiPage}
      currentPageSize={currentPageSize}
      onPageChange={handlePageChange}
      onPageSizeChange={onPageSizeChange}
    />
  );
}
export default MunicipalitiesList;

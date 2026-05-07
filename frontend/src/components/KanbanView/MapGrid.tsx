// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 */
import { Box } from '@mui/material';
import { useNavigate } from 'react-router-dom';

import { APP_ROUTES } from '../../config/routes.const';
import { ListActions } from '../../crud/CrudView';
import { MapActions } from '../../models/maps.model';
import PVPagination from '../PVPagination/PVPagination';
import ListCard from './ListCard';

export interface MapGridItem {
  id: string | number;
  name: string;
  description: string;
  imageUrl: string;
  scope: string;
  actions: MapActions;
}

export interface MapGridProps<TModel extends MapGridItem> {
  readonly data: TModel[];
  readonly actions: ListActions<TModel>;
  readonly pagination?: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  readonly currentPageSize?: number;
  readonly onPageChange?: (page: number) => void;
  readonly onPageSizeChange?: (pageSize: number) => void;
  readonly isUserLoggedIn: boolean;
}

export default function MapGrid<TModel extends MapGridItem>(props: MapGridProps<TModel>) {
  const {
    data: items,
    actions,
    pagination,
    currentPageSize,
    onPageChange,
    onPageSizeChange,
    isUserLoggedIn,
  } = props;

  const navigate = useNavigate();

  const handleOpenShowMap = (card: TModel) => {
    navigate(`${APP_ROUTES.MAPS_VISUALISATION}/${card.id}`);
  };

  const handlePageChange = (_event: unknown, newPage: number) => {
    onPageChange?.(newPage + 1);
  };

  const handleRowsPerPageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newSize = Number.parseInt(event.target.value, 10);
    onPageSizeChange?.(newSize);
  };

  const displayItems = items;

  return (
    <Box>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            md: 'repeat(3, 1fr)',
            lg: 'repeat(3, minmax(300px, 394px))',
            xl: 'repeat(3, minmax(300px, 394px))',
          },
          gap: '32px',
          backgroundColor: '#FFFFFF',
          justifyContent: 'center',
          maxWidth: 'calc(4 * 394px + 3 * 32px)',
          margin: '0 auto',
        }}
        data-testid="map-grid-container"
      >
        {displayItems.map((item) => (
          <Box
            key={item.id}
            sx={{
              minWidth: '225px',
              maxWidth: '394px',
              width: '100%',
            }}
            data-testid={`map-item-${item.name.trim().toLowerCase().replaceAll(/\s+/g, '-')}`}
          >
            <ListCard
              card={item}
              actions={actions}
              handleOpenShowMap={handleOpenShowMap}
              isUserLoggedIn={isUserLoggedIn}
              allowReports={item.actions.reports}
            />
          </Box>
        ))}
      </Box>
      {pagination && (
        <PVPagination
          count={pagination.total}
          page={pagination.page - 1}
          rowsPerPage={currentPageSize ?? pagination.pageSize}
          onPageChange={handlePageChange}
          onRowsPerPageChange={handleRowsPerPageChange}
        />
      )}
    </Box>
  );
}

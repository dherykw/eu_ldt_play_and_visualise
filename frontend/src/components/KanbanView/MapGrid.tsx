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
import ListCard from './ListCard';

export interface MapGridItem {
  id: string | number;
  name: string;
  description: string;
  imageUrl: string;
}

export interface MapGridProps<TModel extends MapGridItem> {
  readonly data: TModel[];
  readonly actions: ListActions<TModel>;
}

export default function MapGrid<TModel extends MapGridItem>(props: MapGridProps<TModel>) {
  const { data: items, actions } = props;

  const navigate = useNavigate();

  const handleOpenShowMap = (card: TModel) => {
    navigate(`${APP_ROUTES.MAPS_VISUALISATION}/${card.id}`);
  };

  return (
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
        marginTop: '16px',
      }}
      data-testid="map-grid-container"
    >
      {items.map((item) => (
        <Box
          key={item.id}
          sx={{
            minWidth: '225px',
            maxWidth: '394px',
            width: '100%',
          }}
          data-testid={`map-item-${item.name.trim().toLowerCase().replaceAll(/\s+/g, '-')}`}
        >
          <ListCard card={item} actions={actions} handleOpenShowMap={handleOpenShowMap} />
        </Box>
      ))}
    </Box>
  );
}

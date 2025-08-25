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
        flexGrow: 1,
        p: 3,
        backgroundColor: '#FFFFFF',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '20px',
      }}
      data-testid="map-grid-container"
    >
      {items.map((item) => (
        <Box
          key={item.id}
          sx={{
            flexBasis: { xs: '100%', sm: 'calc(50% - 12px)', md: 'calc(25% - 16px)' },
            minWidth: '225px',
          }}
          data-testid={`map-item-${item.name.trim().toLowerCase().replace(/\s+/g, '-')}`}
        >
          <ListCard card={item} actions={actions} handleOpenShowMap={handleOpenShowMap} />
        </Box>
      ))}
    </Box>
  );
}

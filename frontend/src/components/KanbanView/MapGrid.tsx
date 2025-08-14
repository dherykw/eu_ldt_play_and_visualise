import { Box } from '@mui/material';
import ListCard from './ListCard';

import { ListActions } from '../../crud/CrudView';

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

  return (
    <Box
      sx={{
        flexGrow: 1,
        p: 3,
        backgroundColor: '#fafafa',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '24px',
      }}
      data-testid="map-grid-container"
    >
      {items.map((item) => (
        <Box
          key={item.id}
          sx={{ flexBasis: { xs: '100%', sm: 'calc(50% - 12px)', md: 'calc(33.33% - 16px)' } }}
          data-testid={`map-item-${item.name.trim().toLowerCase().replace(/\s+/g, '-')}`}
        >
          <ListCard card={item} actions={actions} />
        </Box>
      ))}
    </Box>
  );
}

import {
  Card,
  CardMedia,
  CardContent,
  CardActions,
  Typography,
  Button,
  IconButton,
  Chip,
  Box,
} from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { useTranslation } from 'react-i18next';

interface MapGridItem {
  id: string | number;
  title: string;
  description: string;
  imageUrl: string;
}

interface MapGridProps<TModel extends MapGridItem> {
  data: TModel[];
  onEdit: (item: TModel) => void;
  onRemove: (item: TModel) => void;
}

function MapCard<TModel extends MapGridItem>({
  card,
  onEdit,
  onRemove,
}: {
  card: TModel;
  onEdit: (item: TModel) => void;
  onRemove: (item: TModel) => void;
}) {
  const { t } = useTranslation();

  const handleOpen = () => {
    // Placeholder for opening the map details
  };

  const handleEdit = () => {
    onEdit(card);
  };

  const handleRemove = () => {
    onRemove(card);
  };

  return (
    <Card sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          p: 2,
        }}
      >
        <Box>
          <Chip
            label={t('common.information')}
            size="small"
            sx={{ mb: 1, backgroundColor: '#eef2ff', color: '#4355b9', fontWeight: 'medium' }}
          />
          <Typography variant="h6" component="div">
            {card.title}
          </Typography>
        </Box>
        <IconButton aria-label="settings" sx={{ mt: -1, mr: -1 }}>
          <MoreVertIcon />
        </IconButton>
      </Box>

      <CardMedia component="img" height="140" image={card.imageUrl} alt={`Map for ${card.title}`} />

      <CardContent sx={{ flexGrow: 1 }}>
        <Typography variant="body2" color="text.secondary">
          {card.description}
        </Typography>
      </CardContent>

      <CardActions sx={{ pl: 2, pb: 2 }}>
        <Button size="small" variant="text" onClick={handleOpen}>
          {t('common.open')}
        </Button>
        <Button size="small" variant="text" onClick={handleEdit}>
          {t('common.edit')}
        </Button>
        <Button size="small" variant="text" onClick={handleRemove}>
          {t('common.remove')}
        </Button>
      </CardActions>
    </Card>
  );
}

export default function MapGrid<TModel extends MapGridItem>(props: MapGridProps<TModel>) {
  const { data: items, onEdit, onRemove } = props;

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
        >
          <MapCard card={item} onEdit={onEdit} onRemove={onRemove} />
        </Box>
      ))}
    </Box>
  );
}

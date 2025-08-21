import { Box, Button, Card, CardContent, CardMedia, Chip, Typography } from '@mui/material';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '../../config/routes.const';
import { ListActions } from '../../crud/CrudView';
import PVActionsMenu, { createDefaultPVActions } from '../PVDataGrid/PVActionsMenu';

interface ListCardItem {
  id: string | number;
  name: string;
  description?: string;
  imageUrl?: string;
}

interface ListCardProps<TModel extends ListCardItem> {
  readonly card: TModel;
  readonly actions: ListActions<TModel>;
}

export default function ListCard<TModel extends ListCardItem>({
  card,
  actions: newActions,
}: ListCardProps<TModel>) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const actions = useMemo(() => {
    const editAction = () => newActions?.onEdit?.(card);
    const removeAction = () => newActions?.onRemove?.(card);
    return createDefaultPVActions(t, editAction, removeAction);
  }, [t, newActions, card]);

  const handleOpen = () => {
    // Navegar a la ruta con el id del card
    navigate(`${APP_ROUTES.MAPS_VISUALISATION}/${card.id}`);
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
            {card.name}
          </Typography>
        </Box>
        <PVActionsMenu record={card} actions={actions} />
      </Box>

      <CardMedia
        component="img"
        image={card.imageUrl ?? '/images/default-map.png'}
        alt={`Map for ${card.name}`}
        sx={{
          width: '100%',
          height: 'auto',
          aspectRatio: '4 / 3',
          objectFit: 'cover',
        }}
      />

      <CardContent sx={{ flexGrow: 1 }}>
        <Typography variant="body2" color="text.secondary">
          {card.description}
        </Typography>
      </CardContent>

      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', pb: 2 }}>
        <Button size="small" variant="text" onClick={handleOpen}>
          {t('common.open')}
        </Button>
      </Box>
    </Card>
  );
}

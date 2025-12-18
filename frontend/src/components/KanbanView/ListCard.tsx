// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Pablo Bruixola
 */
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import {
  Box,
  Card,
  CardActions,
  CardContent,
  CardMedia,
  Chip,
  Tooltip,
  Typography,
} from '@mui/material';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ListActions } from '../../crud/CrudView';
import PVButton from '../PVButton/PVButton';
import PVActionsMenu, {
  createDefaultPVActions,
  PVActionsMenuItem,
} from '../PVDataGrid/PVActionsMenu';

interface ListCardItem {
  id: string | number;
  name: string;
  description?: string;
  imageUrl?: string;
}

interface ListCardProps<TModel extends ListCardItem> {
  readonly card: TModel;
  readonly actions: ListActions<TModel>;
  readonly handleOpenShowMap: (card: TModel) => void;
}

export default function ListCard<TModel extends ListCardItem>({
  card,
  actions: newActions,
  handleOpenShowMap,
}: ListCardProps<TModel>) {
  const { t } = useTranslation();

  const actions = useMemo(() => {
    const editAction = () => newActions?.onEdit?.(card);
    const removeAction = () => newActions?.onRemove?.(card);
    const defaultActions = createDefaultPVActions(t, editAction, removeAction);

    const customActions: PVActionsMenuItem<TModel>[] = [];

    if (newActions?.onReports) {
      customActions.push({
        label: t('common.reports', 'Reports'),
        icon: AssignmentOutlinedIcon,
        onClick: (record) => newActions.onReports?.(record),
      });
    }

    return [defaultActions[0], ...customActions, defaultActions[1]];
  }, [t, newActions, card]);

  return (
    <Card
      onClick={() => handleOpenShowMap(card)}
      sx={{
        padding: '16px',
        gap: '10px',
        display: 'flex',
        flexDirection: 'column',
        minWidth: '225px',
        height: '412px',
        borderRadius: '12px',
        boxShadow: '1px 3px 7px rgba(0, 0, 0, 0.3)',
        cursor: 'pointer',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          p: '0px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <Chip
          label={t('common.information')}
          size="small"
          sx={{
            backgroundColor: '#D8E2FF',
            color: '#004494',
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '4px',
          }}
        />
        <PVActionsMenu record={card} actions={actions} />
      </Box>
      <Box>
        <Tooltip title={card.name} placement="top" arrow>
          <Typography
            component="div"
            sx={{
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: '100%',
              minHeight: '52px',
              maxHeight: '62px',
              fontWeight: '600',
              fontSize: '16px',
            }}
          >
            {card.name}
          </Typography>
        </Tooltip>
      </Box>
      <CardMedia
        component="img"
        image={card.imageUrl ?? '/images/default-map.png'}
        alt={`Map for ${card.name}`}
        sx={{
          width: '100%',
          height: '170px',
          aspectRatio: '4 / 3',
          objectFit: 'cover',
          borderRadius: '6px',
          marginBottom: '8px',
        }}
      />
      <CardContent sx={{ padding: '0px', minHeight: '40px' }}>
        <Tooltip title={card.description ?? ''} placement="top">
          <Typography
            sx={{
              wordBreak: 'break-word',
              maxWidth: '100%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              color: '#3F484A',
              fontSize: '14px',
              fontWeight: '400',
            }}
          >
            {card.description}
          </Typography>
        </Tooltip>
      </CardContent>{' '}
      <CardActions sx={{ padding: '0px', alignContent: 'center', justifyContent: 'center' }}>
        <PVButton
          variants={{ type: 'primary', scope: 'openMap' }}
          onClick={(e) => {
            e.stopPropagation();
            handleOpenShowMap(card);
          }}
        >
          {t('common.open')}
        </PVButton>
      </CardActions>
    </Card>
  );
}

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Pablo Bruixola
 */
import {
  Box,
  Card,
  CardActions,
  CardContent,
  CardMedia,
  Chip,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ListActions } from '../../crud/CrudView';
import PVButton from '../PVButton/PVButton';
import PVActionsMenu from '../PVDataGrid/PVActionsMenu';
import { createMapsPVActions } from '../PVDataGrid/createMapsPVActions';

interface ListCardItem {
  id: string | number;
  name: string;
  description?: string;
  imageUrl?: string;
  scope?: string;
}

interface ListCardProps<TModel extends ListCardItem> {
  readonly card: TModel;
  readonly actions: ListActions<TModel>;
  readonly handleOpenShowMap: (card: TModel) => void;
  readonly isUserLoggedIn: boolean;
  readonly allowReports: boolean;
}

export default function ListCard<TModel extends ListCardItem>({
  card,
  actions: newActions,
  handleOpenShowMap,
  isUserLoggedIn,
  allowReports,
}: ListCardProps<TModel>) {
  const { t } = useTranslation();
  const theme = useTheme();

  const scopeChipStyles = {
    PUBLIC: {
      color: theme.palette.success.main,
      backgroundColor: theme.palette.success.light,
    },
    RESTRICTED: {
      color: theme.palette.primary.main,
      backgroundColor: '#D8E2FF',
    },
    PRIVATE: {
      color: theme.palette.error.main,
      backgroundColor: theme.palette.error.light,
    },
  };

  const chipStyles =
    (card.scope && scopeChipStyles[card.scope as keyof typeof scopeChipStyles]) ??
    scopeChipStyles.PUBLIC;

  const actions = useMemo(
    () =>
      createMapsPVActions(t, {
        onEdit: isUserLoggedIn && newActions?.onEdit ? () => newActions.onEdit?.(card) : undefined,
        onReports:
          allowReports && newActions?.onReports ? () => newActions.onReports?.(card) : undefined,
        onRemove:
          isUserLoggedIn && newActions?.onRemove ? () => newActions.onRemove?.(card) : undefined,
      }),
    [t, newActions, card, isUserLoggedIn],
  );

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
          label={t(`domains.maps.scopeTypes.${card.scope}`)}
          size="small"
          sx={{
            ...chipStyles,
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

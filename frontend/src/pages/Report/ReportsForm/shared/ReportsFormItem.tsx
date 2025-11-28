// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import React from 'react';
import { Box, Typography, IconButton, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import DragIndicatorOutlinedIcon from '@mui/icons-material/DragIndicatorOutlined';
import RemoveCircleOutlineOutlinedIcon from '@mui/icons-material/RemoveCircleOutlineOutlined';
import { MapError } from '../../../../components/Maps/maps.interfaces';

interface ShowErrorProps {
  readonly errors: MapError[];
  readonly type?: 'layers' | 'plots';
}

function ShowError({ errors, type = 'layers' }: ShowErrorProps): React.ReactElement | null {
  const { t } = useTranslation();
  if (!errors || errors.length === 0) {
    return null;
  }

  const errorMessage = errors[0].error.message;
  const itemType = type === 'plots' ? 'plot' : 'layer';

  return (
    <Box
      sx={{
        marginLeft: 2,
        color: 'error.main',
        display: 'flex',
        alignItems: 'center',
      }}
      data-testid={`reports-form-${itemType}-item-errors`}
    >
      <Typography variant="caption" display="block">
        {t(`domains.reports.${type}.errors.${itemType}CannotBeDisplayed`)}
      </Typography>
      <Tooltip title={errorMessage}>
        <IconButton size="small">
          <RemoveCircleOutlineOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  );
}

export interface ReportsFormItemProps {
  readonly name: string;
  readonly onRemove: (e?: React.MouseEvent) => void;
  readonly errors: MapError[];
  readonly type?: 'layers' | 'plots';
}

function ReportsFormItem({
  name,
  onRemove,
  errors,
  type = 'layers',
}: ReportsFormItemProps): React.ReactElement {
  const handleRemoveClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRemove();
  };

  const itemType = type === 'plots' ? 'plot' : 'layer';

  return (
    <Box data-testid={`reports-form-${itemType}-item`}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          padding: '8px 12px',
          backgroundColor: '#E9EBEF',
          borderRadius: '8px',
          marginBottom: '8px',
          minHeight: '48px',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            marginRight: '12px',
            cursor: 'grab',
            color: '#959B9F',
            '&:active': {
              cursor: 'grabbing',
            },
          }}
        >
          <DragIndicatorOutlinedIcon />
        </Box>

        <Box sx={{ flexGrow: 1 }}>
          <Typography fontWeight={500} variant="body2">
            {name}
          </Typography>
        </Box>

        <Box
          onClick={handleRemoveClick}
          sx={{
            display: 'flex',
            alignItems: 'center',
            marginLeft: '12px',
            cursor: 'pointer',
            color: '#D32F2F',
            '&:hover': {
              opacity: 0.8,
            },
          }}
          data-testid={`reports-form-remove-${itemType}-button`}
        >
          <RemoveCircleOutlineOutlinedIcon />
        </Box>
      </Box>
      <ShowError errors={errors} type={type} />
    </Box>
  );
}

ReportsFormItem.defaultProps = {
  type: 'layers',
};

ShowError.defaultProps = {
  type: 'layers',
};

export default ReportsFormItem;

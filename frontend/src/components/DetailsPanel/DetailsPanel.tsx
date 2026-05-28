// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import ClearIcon from '@mui/icons-material/Clear';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {
  Accordion,
  AccordionSummary,
  Box,
  IconButton,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { GridColDef } from '@mui/x-data-grid';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { accordionStyleSx } from '../../assets/styles/ComponentStyles';
import { MapPlot } from '../../pages/Plots/utils/shared';
import ViewPlots from '../ViewPlots/ViewPlots';
import ViewProperties from '../ViewProperties/ViewProperties';

interface DetailsPanelProps {
  readonly properties: Record<string, unknown>;
  readonly onClose: () => void;
  readonly plots: MapPlot[];
  readonly isEditable: boolean;
}

function DetailsPanel({
  properties,
  onClose,
  plots,
  isEditable,
}: DetailsPanelProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';
  const isMobile = useMediaQuery('(pointer: coarse)');

  const theme = useTheme();

  const renderWithTooltip = (value: unknown) => {
    if (value === null || value === undefined) return '';

    let stringValue: string;
    if (typeof value === 'string' || typeof value === 'number') {
      stringValue = String(value);
    } else {
      stringValue = JSON.stringify(value);
    }

    return (
      <Tooltip
        title={stringValue}
        disableHoverListener={isMobile}
        enterTouchDelay={0}
        leaveTouchDelay={3000}
      >
        <Typography
          noWrap
          variant="body2"
          sx={{
            maxWidth: '100%',
            textOverflow: 'ellipsis',
            overflow: 'hidden',
          }}
        >
          {stringValue}
        </Typography>
      </Tooltip>
    );
  };

  const convertValueToPropertyType = (value: unknown): string | number | null | undefined => {
    if (value === null || value === undefined) {
      return value;
    }
    if (typeof value === 'string' || typeof value === 'number') {
      return value;
    }
    return JSON.stringify(value);
  };

  const propertyRows = Object.entries(properties).map(([key, value], index) => ({
    id: index + 1,
    property: key,
    value: convertValueToPropertyType(value),
  }));

  const propertyColumns: GridColDef[] = [
    {
      field: 'property',
      headerName: t(`${TRANSLATION_PREFIX}.mapDetails.key`),
      flex: 1,
      renderCell: (params) => renderWithTooltip(params.value),
    },
    {
      field: 'value',
      headerName: t(`${TRANSLATION_PREFIX}.mapDetails.value`),
      flex: 2,
      renderCell: (params) => renderWithTooltip(params.value),
    },
  ];

  return (
    <Box
      data-testid="map-details"
      sx={{
        width: { sm: '250px', md: '350px', lg: '380px' },
        minWidth: '280px',
        maxWidth: '100%',
        backgroundColor: '#FFF',
        height: '100%',
        borderRadius: '10px',
        padding: '0px 8px 8px 16px',
        marginRight: '8px',
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
        maxHeight: 'calc(100vh - 215px)',
        '&::-webkit-scrollbar': {
          width: '7px',
        },
        '&::-webkit-scrollbar-track': {
          background: '#f1f1f1',
          borderRadius: '6px',
        },
        '&::-webkit-scrollbar-thumb': {
          background: '#c1c1c1',
          borderRadius: '6px',
          '&:hover': {
            background: '#a8a8a8',
          },
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '16px',
          flexShrink: 0,
        }}
      >
        <Typography sx={{ ...theme.typography.titleMedium, fontWeight: 700, color: '#21272A ' }}>
          {t('domains.plots.sections.details')}
        </Typography>
        <IconButton onClick={onClose} size="small">
          <ClearIcon sx={{ color: '#21272A' }} fontSize="medium" />
        </IconButton>
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Element Details Accordion */}
        {properties !== undefined && Object.keys(properties).length > 0 && (
          <Accordion
            defaultExpanded
            sx={{
              ...accordionStyleSx,
              backgroundColor: '#F6F8FA !important',
              padding: '8px',
              flexShrink: 0,
              marginBottom: '8px',
              '&.Mui-expanded': {
                margin: '0 !important',
                minHeight: 24,
              },
            }}
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              sx={{
                paddingLeft: '8px',
                minHeight: 24,
                '&.Mui-expanded': {
                  minHeight: 24,
                  padding: '8px',
                  margin: 0,
                  marginBottom: '8px',
                },
                '& .MuiAccordionSummary-content': {
                  margin: 0,
                  minHeight: 24,
                },
              }}
            >
              <Box
                sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
              >
                <Typography sx={{ ...theme.typography.titleMedium }}>
                  {t(`${TRANSLATION_PREFIX}.mapDetails.title`)}
                </Typography>
              </Box>
            </AccordionSummary>
            <ViewProperties rows={propertyRows} columns={propertyColumns} />
          </Accordion>
        )}
        {/* Plots Details Accordion */}
        {plots.length > 0 && (
          <Accordion
            defaultExpanded
            sx={{
              ...accordionStyleSx,
              backgroundColor: '#F6F8FA !important',
              padding: '8px',
              flexShrink: 0,
              marginBottom: '8px',
              '&.Mui-expanded': {
                margin: '0 !important',
              },
            }}
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              sx={{
                paddingLeft: '8px',
                minHeight: 24,
                '&.Mui-expanded': {
                  minHeight: 24,
                  padding: '8px',
                  margin: 0,
                  marginBottom: '8px',
                },
                '& .MuiAccordionSummary-content': {
                  margin: 0,
                  minHeight: 24,
                },
              }}
            >
              <Typography sx={{ ...theme.typography.titleMedium }}>{t('maps.plots')}</Typography>
            </AccordionSummary>
            <ViewPlots plots={plots} isEditable={isEditable} />
          </Accordion>
        )}
      </Box>
    </Box>
  );
}
export default DetailsPanel;

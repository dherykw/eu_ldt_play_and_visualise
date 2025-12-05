// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import ClearIcon from '@mui/icons-material/Clear';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import InfoOutlineIcon from '@mui/icons-material/InfoOutline';
import {
  Accordion,
  AccordionSummary,
  Box,
  IconButton,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { GridColDef } from '@mui/x-data-grid';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MapPlot } from '../../pages/Plots/utils/shared';
import ViewPlots from '../ViewPlots/ViewPlots';
import ViewProperties from '../ViewProperties/ViewProperties';

interface DetailsPanelProps {
  readonly properties: Record<string, unknown>;
  readonly onClose: () => void;
  readonly plots: MapPlot[];
}

function DetailsPanel({ properties, onClose, plots }: DetailsPanelProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';
  const isMobile = useMediaQuery('(pointer: coarse)');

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
      sx={{
        width: { sm: '250px', md: '350px', lg: '380px' },
        minWidth: '280px',
        maxWidth: '100%',
        backgroundColor: '#f6f8fa',
        height: 'calc(100% - 8px)',
        borderRadius: '10px',
        padding: '16px',
        marginRight: '8px',
        marginLeft: '8px',
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
        maxHeight: 'calc(100vh - 200px)',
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
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '4px', flexShrink: 0 }}>
        <IconButton onClick={onClose} size="small">
          <ClearIcon />
        </IconButton>
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {/* Element Details Accordion */}
        {properties !== undefined && Object.keys(properties).length > 0 && (
          <Accordion
            className="accordion-style"
            defaultExpanded
            sx={{
              backgroundColor: 'white !important',
              padding: '8px',
              flexShrink: 0,
              marginBottom: '8px',
            }}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ paddingLeft: '8px' }}>
              <Box
                sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
              >
                <InfoOutlineIcon />
                <Typography
                  variant="body1"
                  component="h6"
                  sx={{ fontWeight: 'bold', display: 'flex', alignItems: 'center' }}
                >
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
            className="accordion-style"
            defaultExpanded
            sx={{ backgroundColor: 'white !important', padding: '8px', flexShrink: 0 }}
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              sx={{
                padding: '8px',
                '& .MuiAccordionSummary-content': {
                  margin: '0 !important',
                },
              }}
            >
              <Typography
                variant="body1"
                component="h6"
                sx={{ fontWeight: 'bold', display: 'flex', alignItems: 'center' }}
              >
                {t('maps.plots')}
              </Typography>
            </AccordionSummary>
            <ViewPlots plots={plots} />
          </Accordion>
        )}
      </Box>
    </Box>
  );
}
export default DetailsPanel;

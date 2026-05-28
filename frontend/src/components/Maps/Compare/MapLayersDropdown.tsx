// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { getDefaultLayerColor } from '@ldt-pv/shared';
import LayersIcon from '@mui/icons-material/Layers';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityIcon from '@mui/icons-material/VisibilityOutlined';
import { Box, IconButton, Popover, Typography } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toBool } from '../../../utils/mapLayerUtils';
import PVBatchGeneral from '../../PVBatchGeneral/PVBatchGeneral';
import PVButton from '../../PVButton/PVButton';
import type { LayerConfig, MapBatchData } from '../maps.interfaces';

interface MapLayersDropdownProps {
  readonly layers: LayerConfig[];
  readonly setLayers: React.Dispatch<React.SetStateAction<LayerConfig[]>>;
  readonly batchData?: MapBatchData[];
}

function MapLayersDropdown({ layers, setLayers, batchData }: MapLayersDropdownProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);
  const { t } = useTranslation();

  const toggle = (id: string) => {
    setLayers((prev: LayerConfig[]) => {
      const updatedLayers = prev.map((l: LayerConfig) => {
        if (l.configuration.key === id) {
          return {
            ...l,
            configuration: {
              ...l.configuration,
              visibility: toBool(l.configuration.visibility) ? 'false' : 'true',
            },
          };
        }
        return l;
      });
      return updatedLayers;
    });
  };

  return (
    <>
      <PVButton
        variants={{ type: 'primary', scope: 'mapCompare' }}
        modifiers={{ selected: open }}
        onClick={(e) => setAnchorEl(e.currentTarget)}
      >
        <LayersIcon fontSize="small" />
        {t('domains.maps.fields.layers')}
      </PVButton>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        data-testid="map-layers-popover"
      >
        <Box sx={{ padding: '8px', width: '200px' }}>
          {layers.map((l) => {
            const layerBatchData = batchData?.filter((bd) => bd.id === l.configuration.key);
            return (
              <Box
                key={l.configuration.key}
                sx={{
                  marginBottom: '6px',
                  '&:last-child': {
                    marginBottom: 0,
                  },
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <Box
                    data-testid="color-bar"
                    sx={{
                      width: '4px',
                      height: '40px',
                      backgroundColor: getDefaultLayerColor(l.configuration.color),
                    }}
                  />
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography fontWeight={500} variant="body2">
                      {l.configuration.name}
                    </Typography>
                    {l.configuration.type && (
                      <Typography variant="caption" color="text.secondary">
                        [{t(`domains.maps.layers.types.${l.configuration.type}`)}]
                      </Typography>
                    )}
                  </Box>
                  <IconButton
                    size="small"
                    onClick={() => toggle(l.configuration.key)}
                    aria-label={toBool(l.configuration.visibility) ? 'Hide layer' : 'Show layer'}
                    aria-pressed={!toBool(l.configuration.visibility)}
                  >
                    {toBool(l.configuration.visibility) ? (
                      <VisibilityIcon fontSize="small" />
                    ) : (
                      <VisibilityOffIcon fontSize="small" />
                    )}
                  </IconButton>
                </Box>
                {layerBatchData && layerBatchData.length > 0 && (
                  <PVBatchGeneral batchData={layerBatchData} />
                )}
              </Box>
            );
          })}
        </Box>
      </Popover>
    </>
  );
}

export default MapLayersDropdown;

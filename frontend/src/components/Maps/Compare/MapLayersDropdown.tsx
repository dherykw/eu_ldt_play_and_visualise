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
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { Box, IconButton, Popover, Tooltip, Typography } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import slidersIcon from '../../../assets/images/tune-icon.svg';
import { toBool } from '../../../utils/mapLayerUtils';
import { useBatchExecutions } from '../../PVBatchGeneral/BatchExecutionsContext';
import PVBatchGeneral from '../../PVBatchGeneral/PVBatchGeneral';
import PVButton from '../../PVButton/PVButton';
import type { LayerConfig, MapBatchData } from '../maps.interfaces';

interface MapLayersDropdownProps {
  readonly layers: LayerConfig[];
  readonly setLayers: React.Dispatch<React.SetStateAction<LayerConfig[]>>;
  readonly batchData?: MapBatchData[];
  readonly savedBatchExecutionId?: string;
}

function MapLayersDropdown({
  layers,
  setLayers,
  batchData,
  savedBatchExecutionId,
}: MapLayersDropdownProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);
  const { t } = useTranslation();
  const { selectedExecution } = useBatchExecutions();
  const [openBatchLayers, setOpenBatchLayers] = useState<Set<string>>(new Set());
  const batchRestoredRef = useRef(false);

  useEffect(() => {
    if (batchRestoredRef.current) return;
    const executionId = selectedExecution?.executionId ?? savedBatchExecutionId;
    if (!executionId || !batchData || batchData.length === 0) return;

    const targetLayerId = selectedExecution?.layerId;
    if (!targetLayerId) return;

    const matchingLayer = layers.find((l) => l.id === targetLayerId);
    if (!matchingLayer) return;

    batchRestoredRef.current = true;
    setOpenBatchLayers((prev) => new Set(prev).add(matchingLayer.configuration.key));
  }, [selectedExecution, savedBatchExecutionId, batchData, layers]);

  const onOpenBatch = (layerId: string) =>
    setOpenBatchLayers((prev) => {
      const next = new Set(prev);
      if (next.has(layerId)) {
        next.delete(layerId);
      } else {
        next.add(layerId);
      }
      return next;
    });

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
        <Box sx={{ padding: '8px', width: '250px' }}>
          {layers.map((l) => {
            const layerBatchData = batchData?.filter((bd) => bd.id === l.id);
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
                  }}
                >
                  {/* color bar */}
                  <Box
                    data-testid="color-bar"
                    sx={{
                      width: '4px',
                      alignSelf: 'stretch',
                      borderRadius: '4px',
                      marginRight: 1,
                      backgroundColor: getDefaultLayerColor(l.configuration.color),
                    }}
                  />
                  <Box sx={{ flexGrow: 1 }}>
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        width: '100%',
                      }}
                    >
                      {/* Name + type */}
                      <Box
                        sx={{
                          flexGrow: 1,
                        }}
                      >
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
                      </Box>
                      {/* actions */}
                      <Box sx={{ display: 'flex' }}>
                        {layerBatchData && layerBatchData.length > 0 && (
                          <Tooltip
                            title={t('domains.maps.layers.batch')}
                            data-testid="batch-toggle-icon"
                          >
                            <IconButton
                              sx={{
                                backgroundColor: openBatchLayers.has(l.configuration.key)
                                  ? 'rgba(67, 73, 80, 0.08)'
                                  : 'transparent',
                                padding: '8px',
                                color: '#323232',
                              }}
                              size="small"
                              onClick={() => onOpenBatch(l.configuration.key)}
                            >
                              <img src={slidersIcon} width={16} height={16} alt="sliders" />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip
                          title={t('domains.maps.layers.visibility')}
                          data-testid="maps-form-list-item-visibility"
                        >
                          <IconButton
                            size="small"
                            onClick={() => toggle(l.configuration.key)}
                            aria-label={
                              toBool(l.configuration.visibility) ? 'Hide layer' : 'Show layer'
                            }
                            aria-pressed={!toBool(l.configuration.visibility)}
                          >
                            {toBool(l.configuration.visibility) ? (
                              <VisibilityOutlinedIcon fontSize="small" />
                            ) : (
                              <VisibilityOffOutlinedIcon fontSize="small" />
                            )}
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>

                    {layerBatchData &&
                      layerBatchData.length > 0 &&
                      openBatchLayers.has(l.configuration.key) && (
                        <Box sx={{ marginTop: '16px', paddingRight: '16px', paddingLeft: '16px' }}>
                          <PVBatchGeneral
                            batchData={layerBatchData}
                            savedBatchExecutionId={
                              selectedExecution?.layerId === l.id
                                ? selectedExecution.executionId
                                : savedBatchExecutionId
                            }
                          />
                        </Box>
                      )}
                  </Box>
                </Box>
              </Box>
            );
          })}
        </Box>
      </Popover>
    </>
  );
}

export default MapLayersDropdown;

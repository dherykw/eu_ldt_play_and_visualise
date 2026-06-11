// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import ZoomOutMapIcon from '@mui/icons-material/ZoomOutMap';
import { Box, IconButton, Tooltip, Typography } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import slidersIcon from '../../../assets/images/tune-icon.svg';
import { MapBatchData, MapError } from '../../../components/Maps/maps.interfaces';
import PVBatchGeneral from '../../../components/PVBatchGeneral/PVBatchGeneral';
import PVBatchPlot from '../../../components/PVBatchPlot/PVBatchPlot';
import PVActionsMenu, { PVActionsMenuItem } from '../../../components/PVDataGrid/PVActionsMenu';
import { MapLayer, MapPlot } from '../../../models/maps.model';
import { renderTextWithEllipsis } from '../../../utils/ellipsis.utils';

interface ShowErrorProps {
  readonly errors: MapError[];
}

function ShowError({ errors }: ShowErrorProps): React.ReactElement | null {
  const { t } = useTranslation();
  if (!errors || errors.length === 0) {
    return null;
  }

  const errorMessage = errors[0].error.message;

  return (
    <Box
      sx={{
        marginLeft: 2,
        color: 'error.main',
        display: 'flex',
        alignItems: 'center',
      }}
      data-testid="maps-form-item-errors"
    >
      <Typography variant="caption" display="block">
        {t('domains.maps.layers.errors.layerCannotBeDisplayed')}
      </Typography>
      <Tooltip title={errorMessage}>
        <IconButton size="small">
          <InfoOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  );
}

export interface MapsFormItemProps {
  readonly name: string;
  readonly type?: string;
  readonly color?: string;
  readonly onZoom?: () => void;
  readonly onToggleVisibility?: () => void;
  readonly visibility?: boolean;
  readonly errors: MapError[];
  readonly record: MapLayer | MapPlot;
  readonly actions: PVActionsMenuItem<{ id: string }>[];
  readonly isReadOnly: boolean;
  readonly batchData?: MapBatchData[];
  readonly savedBatchExecutionId?: string;
  readonly hasBatchForPlot?: boolean;
  readonly plotBatch?: MapPlot;
}

function MapsFormItem({
  name,
  type,
  color = '#1E88E5',
  onZoom,
  onToggleVisibility,
  visibility,
  errors,
  record,
  actions,
  isReadOnly,
  batchData,
  savedBatchExecutionId,
  hasBatchForPlot,
  plotBatch,
}: MapsFormItemProps): React.ReactElement {
  const { t } = useTranslation();
  const [isBatchOpen, setIsBatchOpen] = useState(false);
  const onOpenBatch = () => setIsBatchOpen((prev) => !prev);
  return (
    <Box data-testid="maps-form-item">
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          paddingY: 1,
          paddingX: 1.5,
          borderBottom: '1px solid #eee',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {/* Color bar */}
          <Box
            data-testid="color-bar"
            sx={{
              width: '4px',
              alignSelf: 'stretch',
              backgroundColor: color,
              borderRadius: '4px',
              marginRight: 1,
            }}
          />
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                width: '100%',
              }}
            >
              {/* Name + type */}
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography
                  fontWeight={500}
                  variant="body2"
                  component="div"
                  sx={{ minWidth: 0, width: '100%' }}
                >
                  {renderTextWithEllipsis(name)}
                </Typography>
                {type && (
                  <Typography variant="caption" color="text.secondary">
                    [{t(`domains.maps.layers.types.${type}`)}]
                  </Typography>
                )}
              </Box>
              {/* Actions */}
              <Box sx={{ display: 'flex', gap: 0.5 }}>
                {onZoom && (
                  <Tooltip
                    title={t('domains.maps.layers.zoom')}
                    data-testid="maps-form-list-item-zoom"
                  >
                    <IconButton size="small" onClick={onZoom}>
                      <ZoomOutMapIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
                {((batchData && batchData.length > 0) ?? hasBatchForPlot) && (
                  <Tooltip title={t('domains.maps.layers.batch')} data-testid="batch-toggle-icon">
                    <IconButton
                      sx={{
                        backgroundColor: isBatchOpen ? 'rgba(67, 73, 80, 0.08)' : 'transparent',
                        padding: '8px',
                        color: '#323232',
                      }}
                      size="small"
                      onClick={onOpenBatch}
                    >
                      <img src={slidersIcon} width={16} height={16} alt="sliders" />
                    </IconButton>
                  </Tooltip>
                )}

                <Tooltip
                  title={t('domains.maps.layers.visibility')}
                  data-testid="maps-form-list-item-visibility"
                >
                  <IconButton size="small" onClick={onToggleVisibility}>
                    {visibility ? (
                      <VisibilityOutlinedIcon fontSize="small" data-testid="visibility-on" />
                    ) : (
                      <VisibilityOffOutlinedIcon fontSize="small" data-testid="visibility-off" />
                    )}
                  </IconButton>
                </Tooltip>
                {!isReadOnly && (
                  <Tooltip title={t('domains.maps.layers.options')}>
                    <PVActionsMenu record={record} actions={actions} />
                  </Tooltip>
                )}
              </Box>
            </Box>

            {batchData && batchData.length > 0 && isBatchOpen && (
              <Box sx={{ marginTop: '16px', paddingRight: '16px', paddingLeft: '16px' }}>
                <PVBatchGeneral
                  batchData={batchData}
                  savedBatchExecutionId={savedBatchExecutionId}
                />
              </Box>
            )}
            {hasBatchForPlot && plotBatch && isBatchOpen && (
              <Box sx={{ marginTop: '16px', paddingRight: '16px', paddingLeft: '16px' }}>
                <PVBatchPlot
                  plotId={plotBatch.id}
                  dataLayerId={plotBatch.configuration.dataLayerId}
                  savedBatchExecutionId={savedBatchExecutionId}
                />
              </Box>
            )}
          </Box>
        </Box>

        <ShowError errors={errors} />
      </Box>
    </Box>
  );
}

MapsFormItem.defaultProps = {
  type: '',
  color: '#1E88E5',
  onZoom: () => {},
  onToggleVisibility: () => {},
  visibility: true,
};

export default MapsFormItem;

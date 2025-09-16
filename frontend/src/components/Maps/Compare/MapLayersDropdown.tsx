/* eslint-disable function-paren-newline */
/* eslint-disable @typescript-eslint/indent */
/* eslint-disable implicit-arrow-linebreak */
// MapLayersDropdown.tsx
import LayersIcon from '@mui/icons-material/Layers';
import { Button, Popover, Box, Divider, Typography, IconButton } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import type { LayerConfig } from '../maps.interfaces';

interface MapLayersDropdownProps {
  readonly layers: LayerConfig[];
  readonly setLayers: React.Dispatch<React.SetStateAction<LayerConfig[]>>;
}

function MapLayersDropdown({ layers, setLayers }: MapLayersDropdownProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);
  const { t } = useTranslation();
  const toBool = (v: unknown): boolean => v === true || v === 'true' || v === 1 || v === '1';

  const toggle = (id: string) => {
    setLayers((prev: LayerConfig[]) =>
      // eslint-disable-next-line implicit-arrow-linebreak, no-confusing-arrow
      prev.map((l: LayerConfig) =>
        l.configuration.key === id
          ? {
              ...l,
              configuration: {
                ...l.configuration,
                visibility: toBool(l.configuration.visibility) ? 'false' : 'true',
              },
            }
          : l,
      ),
    );
  };

  return (
    <>
      <Button
        size="small"
        variant="outlined"
        startIcon={<LayersIcon />}
        onClick={(e) => setAnchorEl(e.currentTarget)}
      >
        {t('domains.maps.fields.layers')}
      </Button>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        data-testid="map-layers-popover"
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 1,
            py: 0.5,
          }}
          data-testid="map-layers-dropdown"
        >
          <Typography sx={{ fontWeight: 600 }}>{t('domains.maps.fields.layers')}</Typography>
        </Box>
        <Divider />
        <Box sx={{ py: 0.5 }}>
          {layers.map((l) => (
            <Box
              key={l.configuration.key}
              sx={{ display: 'flex', alignItems: 'center', px: 1, py: 0.5 }}
            >
              <Box
                data-testid="color-bar"
                sx={{
                  width: '4px',
                  height: '40px',
                  backgroundColor: l.configuration.color,
                  borderRadius: '4px',
                  marginRight: 1.5,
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
          ))}
        </Box>
      </Popover>
    </>
  );
}

export default MapLayersDropdown;

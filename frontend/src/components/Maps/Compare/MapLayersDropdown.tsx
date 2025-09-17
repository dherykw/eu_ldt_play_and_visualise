import LayersIcon from '@mui/icons-material/Layers';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { Box, Button, Divider, IconButton, Popover, Typography } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
      <Button
        size="small"
        variant="text"
        startIcon={<LayersIcon />}
        onClick={(e) => setAnchorEl(e.currentTarget)}
        sx={{
          '& .MuiButton-startIcon': {
            marginRight: '2px',
          },
        }}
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

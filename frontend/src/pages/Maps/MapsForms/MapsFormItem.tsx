import { Box, IconButton, Typography, Tooltip } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import ZoomOutMapIcon from '@mui/icons-material/ZoomOutMap';
import { useTranslation } from 'react-i18next';
import { MapError } from '../../../components/Maps/maps.interfaces';
import PVActionsMenu, { PVActionsMenuItem } from '../../../components/PVDataGrid/PVActionsMenu';
import { MapLayer, MapPlot } from '../../../models/maps.model';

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
}

function MapsFormItem({
  name,
  type,
  color = '#1E88E5',
  onZoom,
  onToggleVisibility,
  visibility = true,
  errors,
  record,
  actions,
}: MapsFormItemProps): React.ReactElement {
  const { t } = useTranslation();
  return (
    <Box data-testid="maps-form-item">
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          paddingY: 1,
          paddingX: 1.5,
          borderBottom: '1px solid #eee',
        }}
      >
        {/* Color bar */}
        <Box
          data-testid="color-bar"
          sx={{
            width: '4px',
            height: '40px',
            backgroundColor: color,
            borderRadius: '4px',
            marginRight: 1.5,
          }}
        />
        {/* Name + type */}
        <Box sx={{ flexGrow: 1 }}>
          <Typography fontWeight={500} variant="body2">
            {name}
          </Typography>
          {type && (
            <Typography variant="caption" color="text.secondary">
              [{t(`domains.maps.layers.types.${type}`)}]
            </Typography>
          )}
        </Box>
        {/* Actions */}
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          <Tooltip title="Zoom to item">
            <IconButton size="small" onClick={onZoom}>
              <ZoomOutMapIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Toggle visibility">
            <IconButton size="small" onClick={onToggleVisibility}>
              {visibility ? (
                <VisibilityIcon fontSize="small" />
              ) : (
                <VisibilityOffIcon fontSize="small" />
              )}
            </IconButton>
          </Tooltip>
          <Tooltip title="Options">
            <PVActionsMenu record={record} actions={actions} />
          </Tooltip>
        </Box>
      </Box>
      {errors && errors.length > 0 && (
        <Box
          sx={{ marginLeft: 2, color: 'error.main', paddingBottom: 1 }}
          data-testid="maps-form-item-errors"
        >
          <Typography key={`${errors[0].type}-${errors[0].id}`} variant="caption" display="block">
            {errors[0].error.message}
          </Typography>
        </Box>
      )}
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

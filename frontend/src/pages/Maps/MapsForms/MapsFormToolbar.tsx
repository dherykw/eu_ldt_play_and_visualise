import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import { Box, Button } from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import FormButtons from '../../../components/Forms/FormButtons';
import MapButtons from '../../../components/Maps/MapButtons';
import { MAP_MODES } from '../../../config/config.const';

interface MapsFormToolbarProps {
  readonly isSidebarOpen: boolean;
  readonly onOpenSidebar: () => void;
  readonly onCancel: () => void;
  readonly onShowCancel: () => void;
  readonly actualIsSubmitting: boolean;
  readonly isSubmitDisabled: boolean;
  readonly isReadOnly: boolean;
  readonly handleSetMapMode: (mode: string) => void;
  readonly currentMapMode: string;
  readonly hasLayers: boolean;
  readonly onSave: () => void;
  readonly handleValidateFields: () => Promise<boolean>;
  readonly enable3D: boolean;
}

function MapsFormToolbar({
  isSidebarOpen,
  onOpenSidebar,
  onCancel,
  onSave,
  onShowCancel,
  actualIsSubmitting,
  isSubmitDisabled,
  isReadOnly,
  handleSetMapMode,
  currentMapMode,
  hasLayers,
  handleValidateFields,
  enable3D,
}: MapsFormToolbarProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '6px 6px',
        backgroundColor: '#ffffffff',
      }}
    >
      {!isSidebarOpen && currentMapMode !== MAP_MODES.COMPARE && (
        <Button onClick={onOpenSidebar} startIcon={<ArrowForwardIosIcon fontSize="small" />}>
          {t(`${TRANSLATION_PREFIX}.buttons.mapSettings`)}
        </Button>
      )}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', flex: 1 }}>
        <MapButtons
          handleSetMapMode={handleSetMapMode}
          currentMapMode={currentMapMode}
          hasLayers={hasLayers}
          enable3D={enable3D}
        />
        <Box
          sx={{
            width: '3px',
            backgroundColor: '#C4C9CF',
            marginRight: '16px',
            marginLeft: '8px',
          }}
        />
        <FormButtons
          onCancel={onCancel}
          onSave={onSave}
          isLoading={actualIsSubmitting}
          isSubmitDisabled={isSubmitDisabled}
          isReadOnly={isReadOnly}
          onShowCancel={onShowCancel}
          onValidate={handleValidateFields}
          buttonSx={{
            minHeight: '40px !important',
            maxHeight: '40px !important',
            padding: '10px 24px !important',
          }}
        />
      </Box>
    </Box>
  );
}

export default MapsFormToolbar;

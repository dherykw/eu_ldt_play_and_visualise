// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { Box } from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import ArrowRightIcon from '../../../assets/icons/ArrowRightIcon';
import FormButtons from '../../../components/Forms/FormButtons';
import MapButtons from '../../../components/Maps/MapButtons';
import PVButton from '../../../components/PVButton/PVButton';
import { MAP_MODES } from '../../../config/config.const';
import { MapTrackingState } from '../../../components/Maps/maps.interfaces';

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
  readonly isEditContext: boolean;
  readonly onTrackingChange: (state: MapTrackingState) => void;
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
  isEditContext,
  onTrackingChange,
}: MapsFormToolbarProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '6px 16px 6px 6px',
        backgroundColor: '#ffffffff',
        height: '54px',
      }}
    >
      {!isSidebarOpen && currentMapMode !== MAP_MODES.COMPARE && (
        <PVButton variants={{ type: 'primary', scope: 'map' }} onClick={onOpenSidebar}>
          <ArrowRightIcon />
          {t(`${TRANSLATION_PREFIX}.buttons.mapSettings`)}
        </PVButton>
      )}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', flex: 1 }}>
        <MapButtons
          handleSetMapMode={handleSetMapMode}
          currentMapMode={currentMapMode}
          hasLayers={hasLayers}
          enable3D={enable3D}
          isEditContext={isEditContext}
          onTrackingChange={onTrackingChange}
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
        />
      </Box>
    </Box>
  );
}

export default MapsFormToolbar;

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 */
import InfoOutlineIcon from '@mui/icons-material/InfoOutline';
import ThreeDRotationIcon from '@mui/icons-material/ThreeDRotation';
import { Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { MAP_MODES } from '../../../config/config.const';
import PVButton from '../../PVButton/PVButton';
import { LayerConfig, MapBatchData } from '../maps.interfaces';
import MapLayersDropdown from './MapLayersDropdown';

interface MapToolbarSideBySideProps {
  readonly layers: LayerConfig[];
  readonly setLayers: React.Dispatch<React.SetStateAction<LayerConfig[]>>;
  readonly currentMode: string;
  readonly onSetMode: (mode: string) => void;
  readonly is3DEnabled: boolean;
  readonly batchData?: MapBatchData[];
  readonly savedBatchExecutionIds?: Record<string, string>;
}

function MapToolbarSideBySide({
  layers,
  setLayers,
  currentMode,
  onSetMode,
  is3DEnabled,
  batchData,
  savedBatchExecutionIds,
}: MapToolbarSideBySideProps) {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps.buttons';

  const is2DActive = currentMode === MAP_MODES.TWO_D_VIEW;
  const is3DActive = currentMode === MAP_MODES.THREE_D_VIEW;

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
        marginLeft: '8px',
        height: '30px',
      }}
      data-testid="map-toolbar-side-by-side"
    >
      <MapLayersDropdown
        layers={layers}
        setLayers={setLayers}
        batchData={batchData}
        savedBatchExecutionIds={savedBatchExecutionIds}
      />
      <PVButton
        variants={{ type: 'primary', scope: 'mapCompare' }}
        modifiers={{
          selected: is2DActive,
          disabled: is2DActive,
        }}
        onClick={() => onSetMode(MAP_MODES.TWO_D_VIEW)}
      >
        <InfoOutlineIcon fontSize="small" />
        {t(`${TRANSLATION_PREFIX}.2Dview`)}
      </PVButton>
      <PVButton
        variants={{ type: 'primary', scope: 'mapCompare' }}
        modifiers={{
          selected: is3DActive,
          disabled: is3DActive || !is3DEnabled,
        }}
        onClick={() => onSetMode(MAP_MODES.THREE_D_VIEW)}
      >
        <ThreeDRotationIcon fontSize="small" />
        {t(`${TRANSLATION_PREFIX}.3Dview`)}
      </PVButton>
    </Box>
  );
}

export default MapToolbarSideBySide;

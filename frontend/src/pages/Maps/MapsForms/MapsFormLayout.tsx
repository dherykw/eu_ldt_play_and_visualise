import React from 'react';
import { Box, Button } from '@mui/material';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import { useTranslation } from 'react-i18next';
import { MapError } from '../../../components/Maps/maps.interfaces';
import type { MapsFormVisualizationProps } from './MapsFormVisualization';

interface MapsFormLayoutProps {
  readonly isSidebarOpen: boolean;
  readonly onCloseSidebar: () => void;
  readonly sidebarContent: React.ReactNode;
  readonly toolbarContent: React.ReactNode;
  readonly VisualizationComponent: React.ComponentType<MapsFormVisualizationProps>;
  readonly visualizationProps: MapsFormVisualizationProps;
  readonly onVisualizationErrors: (errors: MapError[]) => void;
}

function MapsFormLayout({
  isSidebarOpen,
  onCloseSidebar,
  sidebarContent,
  toolbarContent,
  VisualizationComponent,
  visualizationProps,
  onVisualizationErrors,
}: MapsFormLayoutProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';

  return (
    <Box sx={{ display: 'flex', height: '100vh', width: '100%', minWidth: 0 }}>
      {isSidebarOpen && (
        <Box
          sx={{
            width: '320px',
            overflowY: 'auto',
            borderRight: '1px solid #ccc',
            padding: 2,
            position: 'relative',
            backgroundColor: '#ffffffff',
            mt: 1,
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              zIndex: 10,
            }}
          >
            <Button onClick={onCloseSidebar} startIcon={<ArrowBackIosNewIcon fontSize="small" />}>
              {t(`${TRANSLATION_PREFIX}.close`)}
            </Button>
          </Box>
          <Box sx={{ paddingTop: '32px' }}>{sidebarContent}</Box>
        </Box>
      )}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {toolbarContent}
        <Box sx={{ flex: 1, position: 'relative' }}>
          <VisualizationComponent
            id={visualizationProps.id}
            mapStyle={visualizationProps.mapStyle}
            mapRef={visualizationProps.mapRef}
            shouldCapture={visualizationProps.shouldCapture}
            onMapCaptured={visualizationProps.onMapCaptured}
            layers={visualizationProps.layers}
            onMapControllerErrors={onVisualizationErrors}
          />
        </Box>
      </Box>
    </Box>
  );
}

export default MapsFormLayout;

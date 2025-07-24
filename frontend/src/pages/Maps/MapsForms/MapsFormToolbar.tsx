import { Box, Button } from '@mui/material';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import React from 'react';
import { useTranslation } from 'react-i18next';

interface MapsFormToolbarProps {
  isSidebarOpen: boolean;
  onOpenSidebar: () => void;
}

function MapsFormToolbar({
  isSidebarOpen,
  onOpenSidebar,
}: MapsFormToolbarProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 16px',
        borderBottom: '1px solid #ccc',
        backgroundColor: '#ffffffff',
      }}
    >
      {!isSidebarOpen && (
        <Button onClick={onOpenSidebar} startIcon={<ArrowForwardIosIcon fontSize="small" />}>
          {t(`${TRANSLATION_PREFIX}.open`)}
        </Button>
      )}
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Button>Map Summary</Button>
        <Button>Compare</Button>
        <Button>Layers</Button>
        <Button>Language</Button>
        <Button>Map Settings</Button>
      </Box>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button>2D view</Button>
        <Button>3D view</Button>
        <Button>1st person view</Button>
      </Box>
    </Box>
  );
}

export default MapsFormToolbar;

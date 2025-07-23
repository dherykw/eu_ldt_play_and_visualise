import { Box, Button } from '@mui/material';
import React from 'react';

function MapsFormToolbar(): React.ReactElement {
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

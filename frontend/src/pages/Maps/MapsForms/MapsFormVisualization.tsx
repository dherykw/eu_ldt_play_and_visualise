import { Box } from '@mui/material';
import React from 'react';

function MapsFormVisualization(): React.ReactElement {
  return (
    <Box
      sx={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
      }}
    >
      <img
        src="/mnt/data/d33be405-395b-4000-9ab1-60ce605e91c4.png"
        alt="Mapa ejemplo"
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
    </Box>
  );
}

export default MapsFormVisualization;

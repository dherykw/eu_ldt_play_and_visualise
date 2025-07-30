import React from 'react';
import { Box, Button, Typography } from '@mui/material';

interface MapsFormLayerProps {
  onCancel: () => void;
}

function MapsFormLayer({ onCancel }: MapsFormLayerProps): React.ReactElement {
  return (
    <Box sx={{ display: 'flex', height: '100%', width: '100%', minWidth: 0, gap: 2 }}>
      <Typography variant="subtitle1" color="textSecondary" fontStyle="italic">
        Under Construction
      </Typography>
      <Button
        variant="outlined"
        color="secondary"
        onClick={onCancel}
        size="small"
        sx={{ textTransform: 'none' }}
      >
        Cancel
      </Button>
    </Box>
  );
}

export default MapsFormLayer;

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import PVSlider from '../PVSlider/PVSlider';

export default function PVBatch(): React.ReactElement {
  const [value, setValue] = useState(0);

  return (
    <Box>
      <Accordion>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>Batch</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <PVSlider
            value={value}
            onChange={(_event, newValue) => setValue(newValue as number)}
            min={0}
            max={100}
            step={10}
            aria-label="batch-slider"
            data-testid="pv-batch-slider"
          />
        </AccordionDetails>
      </Accordion>
    </Box>
  );
}

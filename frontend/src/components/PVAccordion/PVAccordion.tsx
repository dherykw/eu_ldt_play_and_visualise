import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionDetails, AccordionSummary, Typography } from '@mui/material';
import React from 'react';

interface PVAccordionProps {
  title: string;
  children: React.ReactNode;
  defaultExpanded?: boolean;
  sx?: object;
}

function PVAccordion({ title, children, defaultExpanded = true, sx }: PVAccordionProps) {
  return (
    <Accordion sx={sx} defaultExpanded={defaultExpanded}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography>{title}</Typography>
      </AccordionSummary>
      <AccordionDetails>{children}</AccordionDetails>
    </Accordion>
  );
}

PVAccordion.defaultProps = {
  defaultExpanded: true,
  sx: {},
};

export default PVAccordion;

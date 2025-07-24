import { Accordion, AccordionSummary, Box, Button, IconButton, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import MapsFormItem, { MapsFormItemProps } from './MapsFormItem';
import '../../../assets/styles/components.scss';

interface MapsFormListItemProps {
  title: string;
  titleButton: string;
  items: MapsFormItemProps[];
  expanded: boolean;
  onToggle: () => void;
  onAdd?: () => void;
  onMenuClick?: () => void;
}

function MapsFormListItem({
  title,
  titleButton,
  items,
  expanded,
  onToggle,
  onAdd,
  onMenuClick,
}: MapsFormListItemProps): React.ReactElement {
  return (
    <Accordion
      className="accordion-style"
      defaultExpanded
      expanded={expanded}
      onChange={() => onToggle()}
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <Typography sx={{ alignItems: 'center' }}>{title}</Typography>
          {expanded && (
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', ml: 'auto' }}>
              <Button
                variant="contained"
                disableElevation
                size="small"
                startIcon={<AddIcon sx={{ fontSize: 14 }} />}
                onClick={(e) => {
                  e.stopPropagation();
                  onAdd?.();
                }}
                sx={{
                  padding: '2px 8px !important',
                  minHeight: '28px !important',
                  minWidth: 'fit-content',
                  fontSize: '0.72rem',
                  lineHeight: 1.2,
                  borderRadius: '8px',
                  textTransform: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                {titleButton}
              </Button>
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  onMenuClick?.();
                }}
              >
                <MoreVertIcon />
              </IconButton>
            </Box>
          )}
        </Box>
      </AccordionSummary>
      <Box sx={{ borderRadius: 2, backgroundColor: '#f9f9f9', padding: 1 }}>
        <Box>
          {items.map((item) => (
            <MapsFormItem
              key={item.name}
              name={item.name}
              type={item.type}
              color={item.color}
              onZoom={item.onZoom}
              onToggleVisibility={item.onToggleVisibility}
              onMenuClick={item.onMenuClick}
            />
          ))}
        </Box>
      </Box>
    </Accordion>
  );
}

MapsFormListItem.defaultProps = {
  onAdd: undefined,
  onMenuClick: undefined,
};

export default MapsFormListItem;

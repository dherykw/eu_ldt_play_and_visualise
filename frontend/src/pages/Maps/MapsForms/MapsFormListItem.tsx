import AddIcon from '@mui/icons-material/Add';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { Accordion, AccordionSummary, Box, Typography } from '@mui/material';
import { FieldArrayWithId } from 'react-hook-form';
import '../../../assets/styles/components.scss';
import { MapError } from '../../../components/Maps/maps.interfaces';
import { MapsFormData } from '../../../models/maps.model';
import MapsFormItem from './MapsFormItem';

type ItemsType =
  | FieldArrayWithId<MapsFormData, 'layers', 'rhfId'>[]
  | FieldArrayWithId<MapsFormData, 'plots', 'id'>[];
interface MapsFormListItemProps {
  readonly title: string;
  readonly titleButton: string;
  readonly items: ItemsType;
  readonly expanded: boolean;
  readonly onToggle: () => void;
  readonly onAdd?: () => void;
  readonly onMenuClick?: () => void;
  readonly form?: React.ReactNode;
  readonly errors: MapError[];
  readonly isReadOnly: boolean;
}

function MapsFormListItem({
  title,
  titleButton,
  items,
  expanded,
  onToggle,
  onAdd,
  onMenuClick,
  form,
  errors,
  isReadOnly,
}: MapsFormListItemProps): React.ReactElement {
  return (
    <Box data-testid="maps-form-list-item">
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
                {!isReadOnly && (
                  <>
                    <Box
                      component="div"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAdd?.();
                      }}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        backgroundColor: 'primary.main',
                        color: 'primary.contrastText',
                        padding: '2px 8px !important',
                        minHeight: '28px !important',
                        minWidth: 'fit-content',
                        fontSize: '0.72rem',
                        lineHeight: 1.2,
                        borderRadius: '8px',
                        textTransform: 'none',
                        whiteSpace: 'nowrap',
                        '&:hover': {
                          backgroundColor: 'primary.dark',
                        },
                      }}
                    >
                      <AddIcon sx={{ fontSize: 14, mr: 0.5 }} />
                      {titleButton}
                    </Box>
                    <Box
                      component="div"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMenuClick?.();
                      }}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        borderRadius: '50%',
                        width: 32,
                        height: 32,
                        '&:hover': {
                          backgroundColor: 'action.hover',
                        },
                      }}
                    >
                      <MoreVertIcon sx={{ fontSize: 20 }} />
                    </Box>
                  </>
                )}
              </Box>
            )}
          </Box>
        </AccordionSummary>
        <Box sx={{ borderRadius: 2, backgroundColor: '#f9f9f9', padding: 1 }}>
          {form && <Box sx={{ mb: 2 }}>{form}</Box>}
          <Box>
            {items.map((item) => {
              const key = 'rhfId' in item ? item.rhfId : item.id;
              const itemErrors = errors.filter((error) => error.id === item.id);
              return (
                <MapsFormItem
                  key={key}
                  name={item.configuration.name}
                  type={item.configuration.type}
                  color={item.configuration.color}
                  visibility={item.configuration.visibility}
                  errors={itemErrors}
                />
              );
            })}
          </Box>
        </Box>
      </Accordion>
    </Box>
  );
}

MapsFormListItem.defaultProps = {
  onAdd: undefined,
  onMenuClick: undefined,
  form: undefined,
};

export default MapsFormListItem;

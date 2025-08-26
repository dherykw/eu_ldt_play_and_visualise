import AddIcon from '@mui/icons-material/Add';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { Accordion, AccordionSummary, Box, Typography } from '@mui/material';
import { FieldArrayWithId } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import '../../../assets/styles/components.scss';
import { MapError } from '../../../components/Maps/maps.interfaces';
import { createDefaultPVActions } from '../../../components/PVDataGrid/PVActionsMenu';
import { MapsFormData } from '../../../models/maps.model';
import MapsFormItem from './MapsFormItem';

type ItemsType =
  | FieldArrayWithId<MapsFormData, 'layers', 'rhfId'>[]
  | FieldArrayWithId<MapsFormData, 'plots', 'id'>[];
type ItemType =
  | FieldArrayWithId<MapsFormData, 'layers', 'rhfId'>
  | FieldArrayWithId<MapsFormData, 'plots', 'id'>;
interface MapsFormListItemProps {
  readonly title: string;
  readonly titleButton: string;
  readonly items: ItemsType;
  readonly expanded: boolean;
  readonly onToggle: () => void;
  readonly onAdd?: () => void;
  readonly form?: React.ReactNode;
  readonly errors: MapError[];
  readonly onEditItem?: (item: ItemType) => void;
  readonly onDeleteItem?: (item: ItemType) => void;
  readonly onToggleVisibility?: (item: ItemType) => void;
  readonly showAddButton?: boolean;
  readonly isReadOnly: boolean;
}

export type { ItemType, MapsFormListItemProps };

function MapsFormListItem({
  title,
  titleButton,
  items,
  expanded,
  onToggle,
  onAdd,
  form,
  errors,
  onEditItem,
  onDeleteItem,
  onToggleVisibility,
  showAddButton,
  isReadOnly,
}: MapsFormListItemProps): React.ReactElement {
  const { t } = useTranslation();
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
            <Typography fontWeight={600} sx={{ alignItems: 'center', color: '#000000be' }}>
              {title}
            </Typography>
            {expanded && (
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', ml: 'auto' }}>
                {!isReadOnly && (
                  <>
                    {showAddButton && (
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
                    )}
                    <Box
                      component="div"
                      onClick={(e) => {
                        e.stopPropagation();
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
              const actions = createDefaultPVActions(
                t,
                onEditItem ? () => onEditItem(item) : undefined,
                onDeleteItem ? () => onDeleteItem(item) : undefined,
              );
              return (
                <MapsFormItem
                  key={key}
                  name={item.configuration.name}
                  type={item.configuration.type}
                  color={item.configuration.color}
                  visibility={item.configuration.visibility}
                  onToggleVisibility={() => onToggleVisibility?.(item)}
                  errors={itemErrors}
                  record={item}
                  actions={actions}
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
  form: undefined,
  onEditItem: undefined,
  onDeleteItem: undefined,
  onToggleVisibility: undefined,
  showAddButton: undefined,
};

export default MapsFormListItem;

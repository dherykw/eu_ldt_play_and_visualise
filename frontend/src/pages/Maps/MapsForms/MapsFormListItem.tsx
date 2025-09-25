import {
  closestCenter,
  DndContext,
  DragEndEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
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
import MapsSortableFormItem from './MapsSortableFormItem';

type ItemsType = ItemType[];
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
  readonly onReorder?: (activeId: string, overId?: string) => void;
}

export type { ItemType, MapsFormListItemProps };
export const onDragEndHandler = (
  event: DragEndEvent,
  onReorder?: (activeId: string, overId?: string) => void,
) => {
  const { active, over } = event;
  if (active?.id && over?.id && active.id !== over.id) {
    onReorder?.(String(active.id), String(over.id));
  }
};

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
  onReorder,
}: MapsFormListItemProps): React.ReactElement {
  const { t } = useTranslation();

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 3 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
  );

  const itemIds = items.map((it) => it.configuration.key);

  return (
    <Box data-testid={`maps-form-list-${title}`} minWidth="225px" width="100%">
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
              <Box
                sx={{
                  display: 'flex',
                  gap: 1,
                  alignItems: 'center',
                  ml: { xs: '5px', sm: '15px', md: '20px' },
                }}
              >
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
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragEnd={(event) => onDragEndHandler(event, onReorder)}
          >
            <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
              <Box>
                {items.map((item) => {
                  const itemErrors = errors.filter((error) => error.id === item.id);
                  const actions = createDefaultPVActions(
                    t,
                    onEditItem ? () => onEditItem(item) : undefined,
                    onDeleteItem ? () => onDeleteItem(item) : undefined,
                  );

                  return (
                    <MapsSortableFormItem
                      key={item.configuration.key}
                      id={item.configuration.key}
                      name={item.configuration.name}
                      type={item.configuration.type}
                      color={item.configuration.color}
                      visibility={item.configuration.visibility}
                      onToggleVisibility={() => onToggleVisibility?.(item)}
                      errors={itemErrors}
                      record={item}
                      actions={actions}
                      isReadOnly={isReadOnly}
                    />
                  );
                })}
              </Box>
            </SortableContext>
          </DndContext>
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
  onReorder: undefined,
};

export default MapsFormListItem;

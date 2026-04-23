// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Pablo Bruixola
 */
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
import { getDefaultLayerColor } from '@ldt-pv/shared';
import AddIcon from '@mui/icons-material/Add';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, Typography } from '@mui/material';
import { FieldArrayWithId } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { accordionStyleSx } from '../../../assets/styles/ComponentStyles';
import { MapError } from '../../../components/Maps/maps.interfaces';
import PVButton from '../../../components/PVButton/PVButton';
import { createDefaultPVActions } from '../../../components/PVDataGrid/PVActionsMenu';
import { MapsFormData } from '../../../models/maps.model';
import theme from '../../../theme/theme';
import MapsSortableFormItem from './MapsSortableFormItem';

type ItemsType = ItemType[];
type ItemType =
  | FieldArrayWithId<MapsFormData, 'layers', 'rhfId'>
  | FieldArrayWithId<MapsFormData, 'plots', 'id'>;

// guard to check if item is a MapLayer
function isMapLayer(item: ItemType): item is FieldArrayWithId<MapsFormData, 'layers', 'rhfId'> {
  return 'type' in item.configuration;
}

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
        sx={accordionStyleSx}
        defaultExpanded
        expanded={expanded}
        onChange={() => onToggle()}
      >
        <AccordionSummary
          sx={{ height: '40px', minHeight: '50px !important' }}
          expandIcon={<ExpandMoreIcon />}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
            }}
          >
            <Typography fontWeight={600} sx={{ alignItems: 'center', color: '#000000be' }}>
              {title} ({items.length})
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
                {!isReadOnly && showAddButton && (
                  <PVButton
                    variants={{ type: 'primary', scope: 'mapAddLayersPlots' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAdd?.();
                    }}
                  >
                    <AddIcon sx={{ fontSize: 14, color: '#004494' }} />
                    <Typography sx={{ ...theme.typography.buttonBold }}>{titleButton}</Typography>
                  </PVButton>
                  // <Box
                  //   data-testid="maps-form-list-actions"
                  //   component="div"
                  //   sx={{
                  //     padding: '5px 14px 5px 14px !important',
                  //     backgroundColor: '#004494',
                  //     height: '30px !important',
                  //     minHeight: '20px !important',
                  //     fontSize: '12px !important',
                  //     lineHeight: '10px !important',
                  //     width: 'fit-content !important',
                  //     borderRadius: '6px !important',
                  //     marginRight: '8px !important',
                  //     fontWeight: '600 !important',
                  //     color: '#fff',
                  //     display: 'flex',
                  //     alignItems: 'center',
                  //     justifyContent: 'center',
                  //     cursor: 'pointer',
                  //     '&:hover': {
                  //       backgroundColor: '#003366',
                  //     },
                  //   }}
                  //   onClick={(e) => {
                  //     e.stopPropagation();
                  //     onAdd?.();
                  //   }}
                  // >
                  //   <AddIcon sx={{ fontSize: 14, mr: 0.5 }} />
                  //   {titleButton}
                  // </Box>
                )}
              </Box>
            )}
          </Box>
        </AccordionSummary>
        <Box
          sx={{
            borderRadius: 2,
            backgroundColor: '#F2F4F5',
            padding: items.length > 0 || form ? 1 : 0,
          }}
        >
          {form && <Box sx={{ mb: 2 }}>{form}</Box>}
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragEnd={(event) => onDragEndHandler(event, onReorder)}
          >
            <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
              <Box
                sx={{
                  backgroundColor: '#FFFFFF',
                  border: items.length > 0 ? '1px solid #C4C9CF' : 'none',
                  borderRadius: '4px',
                }}
              >
                {items.map((item) => {
                  const itemErrors = errors.filter((error) => error.id === item.id);
                  const actions = createDefaultPVActions(
                    t,
                    onEditItem ? () => onEditItem(item) : undefined,
                    onDeleteItem ? () => onDeleteItem(item) : undefined,
                  );

                  const isLayer = isMapLayer(item);

                  return (
                    <MapsSortableFormItem
                      key={item.configuration.key}
                      id={item.configuration.key}
                      name={item.configuration.name}
                      type={isLayer ? item.configuration.type : undefined}
                      color={isLayer ? getDefaultLayerColor(item.configuration.color) : undefined}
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

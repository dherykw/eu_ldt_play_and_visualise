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
import { MapBatchData, MapError } from '../../../components/Maps/maps.interfaces';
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
  readonly batchData?: MapBatchData[];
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
  batchData,
  onEditItem,
  onDeleteItem,
  onToggleVisibility,
  showAddButton,
  isReadOnly,
  onReorder,
}: MapsFormListItemProps): React.ReactElement {
  // const batchDataMock = {
  //   parameters: [
  //     {
  //       id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b',
  //       name: 'Budget Valencia',
  //       type: 'numeric',
  //       unit: '€',
  //       values: ['5000000', '15000000', '25000000', '35000000', '45000000'],
  //     },
  //     {
  //       id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619',
  //       name: 'Target Valencia',
  //       type: 'numeric',
  //       unit: 'm',
  //       values: ['0', '1', '2'],
  //     },
  //   ],
  //   executions: [
  //     {
  //       id: '7cc23004-9770-4d42-a88d-639a4b0442fb',
  //       parameters: [
  //         { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '5000000' },
  //         { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '0' },
  //       ],
  //     },
  //     {
  //       id: '51fa27ea-98ad-4433-a7ca-0deb638ade62',
  //       parameters: [
  //         { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '5000000' },
  //         { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '1' },
  //       ],
  //     },
  //     {
  //       id: 'aaf8e3ed-507c-4b08-ab4d-e608eed1d243',
  //       parameters: [
  //         { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '5000000' },
  //         { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '2' },
  //       ],
  //     },
  //     {
  //       id: '75e7aafd-071c-4ade-ade1-686df5f4063d',
  //       parameters: [
  //         { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '15000000' },
  //         { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '0' },
  //       ],
  //     },
  //     {
  //       id: '12e6df2e-a9e4-4c3d-9d0a-b67afb6855bd',
  //       parameters: [
  //         { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '15000000' },
  //         { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '1' },
  //       ],
  //     },
  //     {
  //       id: '304775c7-3a92-4d98-a1ee-591a6e02dc05',
  //       parameters: [
  //         { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '15000000' },
  //         { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '2' },
  //       ],
  //     },
  //     {
  //       id: '774f8344-2d62-41cc-b84c-76b8ade50d1e',
  //       parameters: [
  //         { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '25000000' },
  //         { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '0' },
  //       ],
  //     },
  //     {
  //       id: 'd885182c-fbe0-4fb2-a679-245b99b7f8ef',
  //       parameters: [
  //         { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '25000000' },
  //         { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '1' },
  //       ],
  //     },
  //     {
  //       id: '1804d61a-2970-4dcd-b5e5-12d2b5a991c3',
  //       parameters: [
  //         { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '25000000' },
  //         { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '2' },
  //       ],
  //     },
  //     {
  //       id: '6f42b8b6-4768-458f-aade-aa1d9862593b',
  //       parameters: [
  //         { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '35000000' },
  //         { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '0' },
  //       ],
  //     },
  //     {
  //       id: 'e7f23b5b-9b04-46d0-aeff-d2de1abf3c16',
  //       parameters: [
  //         { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '35000000' },
  //         { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '1' },
  //       ],
  //     },
  //     {
  //       id: '0d32354f-74d1-4225-8404-f302efb72c45',
  //       parameters: [
  //         { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '35000000' },
  //         { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '2' },
  //       ],
  //     },
  //     {
  //       id: '0df6abd8-8018-4440-a5ae-bdaf32aef81b',
  //       parameters: [
  //         { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '45000000' },
  //         { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '0' },
  //       ],
  //     },
  //     {
  //       id: '5e3bc988-3575-44cd-b48f-7be73a151e86',
  //       parameters: [
  //         { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '45000000' },
  //         { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '1' },
  //       ],
  //     },
  //     {
  //       id: '8142aad0-6ca3-4656-bd79-c76dcab6c154',
  //       parameters: [
  //         { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '45000000' },
  //         { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '2' },
  //       ],
  //     },
  //   ],
  // };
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
                    component="div"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAdd?.();
                    }}
                  >
                    <AddIcon sx={{ fontSize: 14, color: '#004494' }} />
                    <Typography sx={{ ...theme.typography.buttonBold }}>{titleButton}</Typography>
                  </PVButton>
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
                  const itemBatchData = batchData?.filter((bd) => bd.id === item.id);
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
                      batchData={itemBatchData}
                      // batchData={[{ id: item.id, batch: batchDataMock }]}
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
  batchData: undefined,
  onEditItem: undefined,
  onDeleteItem: undefined,
  onToggleVisibility: undefined,
  showAddButton: undefined,
  onReorder: undefined,
};

export default MapsFormListItem;

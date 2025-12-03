// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import React from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Box } from '@mui/material';
import { MapError } from '../../../../components/Maps/maps.interfaces';
import { LayerItem } from '../../../../models/reports.model';
import ReportsSortableItem from './ReportsSortableItem';

interface ReportsFormListProps {
  readonly layers: LayerItem[];
  readonly errors: MapError[];
  readonly onReorder: (activeId: string, overId: string) => void;
  readonly onRemove: (id: string) => void;
  readonly type?: 'layers' | 'plots';
}

function ReportsFormList({
  layers,
  errors,
  onReorder,
  onRemove,
  type = 'layers',
}: ReportsFormListProps): React.ReactElement {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (active?.id && over?.id && active.id !== over.id) {
      onReorder(String(active.id), String(over.id));
    }
  };

  const itemIds = layers.map((it) => it.id);

  return (
    <Box data-testid={`reports-form-${type}-list`} width="100%">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
          <Box sx={{ mt: 2 }}>
            {layers.map((layer) => {
              const itemErrors = errors.filter((error) => error.id === layer.id);

              return (
                <ReportsSortableItem
                  key={layer.id}
                  id={layer.id}
                  name={layer.name}
                  onRemove={() => onRemove(layer.id)}
                  errors={itemErrors}
                  type={type}
                />
              );
            })}
          </Box>
        </SortableContext>
      </DndContext>
    </Box>
  );
}

ReportsFormList.defaultProps = {
  type: 'layers',
};

export default ReportsFormList;

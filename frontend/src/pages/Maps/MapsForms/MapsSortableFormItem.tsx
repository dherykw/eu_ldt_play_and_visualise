// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Box } from '@mui/material';
import type * as Css from 'csstype';
import React from 'react';
import { MapBatchData } from '../../../components/Maps/maps.interfaces';
import { toBool } from '../../../utils/mapLayerUtils';
import MapsFormItem, { MapsFormItemProps } from './MapsFormItem';

interface SortableMapsFormItemProps extends MapsFormItemProps {
  readonly id: string;
  readonly batchData?: MapBatchData[];
  readonly savedBatchExecutionId?: string;
  readonly hasBatchForPlot?: boolean;
}

function MapsSortableFormItem({ id, ...props }: SortableMapsFormItemProps): React.ReactElement {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : 'auto',
    cursor: 'grab',
    backgroundColor: isDragging ? '#e0e0e0' : 'transparent',
    touchAction: 'none' as Css.Property.TouchAction,
    userSelect: 'none' as Css.Property.UserSelect,
  };

  return (
    <Box
      ref={setNodeRef}
      style={style}
      // eslint-disable-next-line react/jsx-props-no-spreading
      {...(() => {
        // Destructure to remove 'role' from attributes to prevent nested interactive controls,
        // while retaining other attributes necessary for sortable functionality.
        const { role, ...restAttributes } = attributes;
        return restAttributes;
      })()}
      // eslint-disable-next-line react/jsx-props-no-spreading
      {...listeners}
    >
      <MapsFormItem
        name={props.name}
        type={props.type}
        color={props.color}
        onZoom={props.onZoom}
        onToggleVisibility={props.onToggleVisibility}
        visibility={toBool(props.visibility)}
        errors={props.errors}
        record={props.record}
        actions={props.actions}
        isReadOnly={props.isReadOnly}
        batchData={props.batchData}
        savedBatchExecutionId={props.savedBatchExecutionId}
        hasBatchForPlot={props.hasBatchForPlot}
        plotBatch={props.plotBatch}
      />
    </Box>
  );
}

export default MapsSortableFormItem;

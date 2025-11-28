// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
/* eslint-disable react/jsx-props-no-spreading */
import React from 'react';
import { Box } from '@mui/material';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type * as Css from 'csstype';
import ReportsFormItem, { ReportsFormItemProps } from './ReportsFormItem';

interface SortableReportsFormItemProps extends ReportsFormItemProps {
  readonly id: string;
  readonly type?: 'layers' | 'plots';
}

function ReportsSortableItem({
  id,
  type = 'layers',
  ...props
}: SortableReportsFormItemProps): React.ReactElement {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : 'auto',
    cursor: isDragging ? 'grabbing' : 'grab',
    backgroundColor: isDragging ? '#e0e0e0' : 'transparent',
    touchAction: 'none' as Css.Property.TouchAction,
    userSelect: 'none' as Css.Property.UserSelect,
  };

  return (
    <Box ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <ReportsFormItem
        name={props.name}
        onRemove={props.onRemove}
        errors={props.errors}
        type={type}
      />
    </Box>
  );
}

ReportsSortableItem.defaultProps = {
  type: 'layers',
};

export default ReportsSortableItem;

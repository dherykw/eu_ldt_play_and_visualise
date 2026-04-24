// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { TFunction } from 'i18next';
import { PVActionsMenuItem } from './PVActionsMenu';

interface BaseModel {
  id: string | number;
}

interface MapsActions<T extends BaseModel> {
  onOpen?: (record: T) => void;
  onEdit?: (record: T) => void;
  onReports?: (record: T) => void;
  onRemove?: (record: T) => void;
}

export function createMapsPVActions<T extends BaseModel>(
  t: TFunction,
  actions: MapsActions<T>,
): PVActionsMenuItem<T>[] {
  const actionsArray: PVActionsMenuItem<T>[] = [];

  if (actions.onOpen) {
    actionsArray.push({
      label: t('common.open', 'Open'),
      icon: VisibilityOutlinedIcon,
      onClick: actions.onOpen,
    });
  }

  if (actions.onEdit) {
    actionsArray.push({
      label: t('common.edit', 'Edit'),
      icon: EditOutlinedIcon,
      onClick: actions.onEdit,
    });
  }

  if (actions.onReports) {
    actionsArray.push({
      label: t('common.reports', 'Reports'),
      icon: AssignmentOutlinedIcon,
      onClick: actions.onReports,
    });
  }

  if (actions.onRemove) {
    actionsArray.push({
      label: t('common.remove', 'Remove'),
      icon: DeleteOutlinedIcon,
      onClick: actions.onRemove,
    });
  }

  return actionsArray;
}

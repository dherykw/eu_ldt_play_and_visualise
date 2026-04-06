// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import React from 'react';
import { useTranslation } from 'react-i18next';
import PVConfirmDeleteWrapper from '../../../components/Forms/PVConfirmDeleteWrapper';
import { getDeleteConfirmationContent } from '../../../crud/crudDelete.utils';
import { IMapLayerDependencies, IMapPlotDependencies } from '../../../types/dependencies.types';

interface MapsFormDeleteDialogProps {
  readonly itemToDelete: {
    type: 'layer' | 'plot';
    dependencies?: IMapLayerDependencies | IMapPlotDependencies | null;
  } | null;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export function MapsFormDeleteDialog({
  itemToDelete,
  onCancel,
  onConfirm,
}: Readonly<MapsFormDeleteDialogProps>): React.ReactElement | null {
  const { t } = useTranslation();

  if (!itemToDelete) return null;

  return (
    <PVConfirmDeleteWrapper
      open={!!itemToDelete}
      title={t(
        itemToDelete.type === 'layer'
          ? 'domains.maps.delete_title_layer'
          : 'domains.maps.delete_title_plot',
      )}
      content={getDeleteConfirmationContent(
        t,
        'domains.maps',
        itemToDelete.type === 'layer' ? '_layer' : '_plot',
      )}
      onCancel={onCancel}
      onConfirm={onConfirm}
      dependencies={itemToDelete.dependencies}
      domain={
        itemToDelete.type === 'layer'
          ? t('delete.dependenciesTable.types.layer')
          : t('delete.dependenciesTable.types.plot')
      }
    />
  );
}

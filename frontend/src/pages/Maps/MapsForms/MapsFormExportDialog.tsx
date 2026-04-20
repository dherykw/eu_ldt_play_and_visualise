// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import PVDialog, { ButtonConfig } from '../../../components/PVDialog/PVDialog';
import { CustomError } from '../../../services/api/IApiService';
import { MapsExportFormData } from '../../../utils/mapsExportConst';
import MapsExport from '../MapsExport/MapsExport';

interface MapsFormExportDialogProps {
  readonly isOpen: boolean;
  readonly isExporting: boolean;
  readonly exportError: CustomError | null;
  readonly onSubmit: (data: MapsExportFormData) => void;
  readonly onClose: () => void;
}

export function MapsFormExportDialog({
  isOpen,
  isExporting,
  exportError,
  onSubmit,
  onClose,
}: Readonly<MapsFormExportDialogProps>): React.ReactElement {
  const { t } = useTranslation();

  const exportDialogButtons: ButtonConfig[] = useMemo(
    () => [
      {
        text: t('common.cancel'),
        variants: { type: 'tertiary', scope: 'export' },
        onClick: onClose,
      },
      {
        text: isExporting ? t('domains.maps.export.exporting') : t('domains.maps.export.name'),
        variants: { type: 'primary', scope: 'export' },
        type: 'submit',
        form: 'map-export-form',
        modifiers: { disabled: isExporting },
      },
    ],
    [t, isExporting, onClose],
  );

  return (
    <PVDialog
      open={isOpen}
      title={t('domains.maps.export.titleMap')}
      content={<MapsExport onSubmit={onSubmit} error={exportError} />}
      buttons={exportDialogButtons}
      onClose={onClose}
      variants={{ scope: 'exportMap' }}
    />
  );
}

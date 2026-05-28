// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import PVDialog, { ButtonConfig } from '../PVDialog/PVDialog';
import { CustomError } from '../../services/api/IApiService';
import { PublishFormData, Category } from '../../hooks/usePublish';
import PublishForm from './PublishForm';

export interface PublishDialogProps {
  readonly resourceType: 'maps' | 'plots' | 'instances';
  readonly isOpen: boolean;
  readonly isPublishing: boolean;
  readonly publishError: CustomError | null;
  readonly onSubmit: (data: PublishFormData) => void;
  readonly onClose: () => void;
  readonly initialName?: string;
  readonly initialDescription?: string;
  readonly categories?: Category[];
  readonly loadingCategories?: boolean;
}

export function PublishDialog({
  resourceType,
  isOpen,
  isPublishing,
  publishError,
  onSubmit,
  onClose,
  initialName,
  initialDescription,
  categories,
  loadingCategories,
}: Readonly<PublishDialogProps>): React.ReactElement {
  const { t } = useTranslation();

  const publishDialogButtons: ButtonConfig[] = useMemo(
    () => [
      {
        text: t('common.cancel'),
        variants: { type: 'tertiary', scope: 'export' },
        onClick: onClose,
      },
      {
        text: isPublishing ? t('common.publish.publishing') : t('common.publish.button'),
        variants: { type: 'primary', scope: 'export' },
        type: 'submit',
        form: 'publish-form',
        modifiers: { disabled: isPublishing || !categories || categories.length === 0 },
      },
    ],
    [t, isPublishing, onClose, categories],
  );

  return (
    <PVDialog
      open={isOpen}
      title={t(`domains.${resourceType}.publish`)}
      content={
        <PublishForm
          onSubmit={onSubmit}
          error={publishError}
          initialName={initialName}
          initialDescription={initialDescription}
          categories={categories}
          loadingCategories={loadingCategories}
        />
      }
      buttons={publishDialogButtons}
      onClose={onClose}
      variants={{ scope: 'export' }}
      data-testid="publish-dialog"
    />
  );
}

export default PublishDialog;

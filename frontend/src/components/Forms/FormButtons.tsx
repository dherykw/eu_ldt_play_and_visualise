// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 *   Pablo Bruixola
 */
import WarningIcon from '@mui/icons-material/Warning';
import { Box } from '@mui/material';
import { yellow } from '@mui/material/colors';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import PVButton from '../PVButton/PVButton';
import PVDialog from '../PVDialog/PVDialog';

export interface FormButtonsProps {
  readonly onCancel: () => void;
  readonly onSave: () => void;
  readonly onShowCancel?: () => void;
  readonly isLoading: boolean;
  readonly isSubmitDisabled: boolean;
  readonly isReadOnly?: boolean;
  readonly isEmbedded?: boolean;
  readonly onValidate?: () => Promise<boolean>;
}

function FormButtons({
  onCancel,
  onSave,
  isLoading,
  isSubmitDisabled,
  isReadOnly,
  isEmbedded = false,
  onShowCancel,
  onValidate,
}: FormButtonsProps): React.ReactElement {
  const { t } = useTranslation();

  const [isSaveConfirmOpen, setIsSaveConfirmOpen] = useState(false);
  const [isDiscardConfirmOpen, setIsDiscardConfirmOpen] = useState(false);

  const handleOpenSaveConfirm = async () => {
    if (onValidate) {
      const isValid = await onValidate();
      if (!isValid) {
        return;
      }
    }
    setIsSaveConfirmOpen(true);
  };

  const handleCloseSaveConfirm = () => setIsSaveConfirmOpen(false);
  const handleConfirmSave = () => {
    onSave();
    handleCloseSaveConfirm();
  };

  const handleOpenDiscardConfirm = () => setIsDiscardConfirmOpen(true);
  const handleCloseDiscardConfirm = () => setIsDiscardConfirmOpen(false);
  const handleConfirmDiscard = () => {
    onCancel();
    handleCloseDiscardConfirm();
  };

  const contentSaveDialog = (
    <>
      {t('save.saveBody1')}
      <br />
      {t('save.saveBody2')}
    </>
  );

  const contentCancelDialog = (
    <>
      {t('cancel.cancelBody1')}
      <br />
      {t('cancel.cancelBody2')}
    </>
  );

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 1 }}>
        {isReadOnly ? (
          !isEmbedded && (
            <PVButton
              onClick={onShowCancel}
              variants={{ type: 'secondary', scope: 'crud' }}
              modifiers={{ disabled: isLoading }}
            >
              {t('common.close')}
            </PVButton>
          )
        ) : (
          <>
            <PVButton
              onClick={handleOpenDiscardConfirm}
              variants={{ type: 'secondary', scope: 'crud' }}
              modifiers={{ disabled: isLoading }}
            >
              {t('common.cancel')}
            </PVButton>
            <PVButton
              onClick={handleOpenSaveConfirm}
              variants={{ type: 'primary', scope: 'crud' }}
              modifiers={{ disabled: isSubmitDisabled }}
              aria-label={isLoading ? t('common.saving') : t('common.save')}
            >
              {isLoading ? t('common.saving') : t('common.save')}
            </PVButton>
          </>
        )}
      </Box>

      <PVDialog
        open={isSaveConfirmOpen}
        title={t('save.saveTitle')}
        content={contentSaveDialog}
        buttons={[
          {
            text: t('common.cancel'),
            onClick: handleCloseSaveConfirm,
            variants: { type: 'secondary', scope: 'dialog' },
          },
          {
            text: t('common.save'),
            onClick: handleConfirmSave,
            variants: { type: 'primary', scope: 'dialog' },
          },
        ]}
        variants={{ scope: 'confirm' }}
        onClose={handleCloseSaveConfirm}
      />

      <PVDialog
        open={isDiscardConfirmOpen}
        title={t('cancel.cancelTitle')}
        dialogIcon={<WarningIcon sx={{ color: yellow[800] }} />}
        content={contentCancelDialog}
        buttons={[
          {
            text: t('common.keep_editing'),
            onClick: handleCloseDiscardConfirm,
            variants: { type: 'secondary', scope: 'dialog' },
          },
          {
            text: t('common.discard'),
            onClick: handleConfirmDiscard,
            variants: { type: 'primary', scope: 'dialog' },
          },
        ]}
        variants={{ scope: 'confirm' }}
        onClose={handleCloseDiscardConfirm}
      />
    </>
  );
}

FormButtons.defaultProps = {
  isReadOnly: false,
  onShowCancel: () => {},
  onValidate: undefined,
};

export default FormButtons;

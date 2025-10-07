import WarningIcon from '@mui/icons-material/Warning';
import {
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import { yellow } from '@mui/material/colors';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import PVButton from '../PVButton/PVButton';

interface FormButtonsProps {
  readonly onCancel: () => void;
  readonly onSave: () => void;
  readonly onShowCancel?: () => void;
  readonly isLoading: boolean;
  readonly isSubmitDisabled: boolean;
  readonly isReadOnly?: boolean;
  readonly onValidate?: () => Promise<boolean>;
}

function FormButtons({
  onCancel,
  onSave,
  isLoading,
  isSubmitDisabled,
  isReadOnly,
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

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 1 }}>
        {!isReadOnly ? (
          <>
            <PVButton
              onClick={handleOpenDiscardConfirm}
              variants={{ type: 'secondary', scope: 'crud' }}
              modifiers={{ disabled: isLoading }}
              disabled={isLoading}
            >
              {t('common.cancel')}
            </PVButton>
            <PVButton
              onClick={handleOpenSaveConfirm}
              variants={{ type: 'primary', scope: 'crud' }}
              modifiers={{ disabled: isSubmitDisabled }}
              disabled={isSubmitDisabled}
            >
              {isLoading ? t('common.saving') : t('common.save')}
            </PVButton>
          </>
        ) : (
          <PVButton
            onClick={onShowCancel}
            variants={{ type: 'secondary', scope: 'crud' }}
            modifiers={{ disabled: isLoading }}
            disabled={isLoading}
          >
            {t('common.close')}
          </PVButton>
        )}
      </Box>

      <Dialog
        open={isSaveConfirmOpen}
        onClose={handleCloseSaveConfirm}
        sx={{ '& .MuiDialog-paper': { width: '400px', maxWidth: '400px' } }}
      >
        <DialogTitle>{t('save.saveTitle')}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {t('save.saveBody1')}
            <br />
            {t('save.saveBody2')}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ padding: '16px 24px' }}>
          <PVButton
            onClick={handleCloseSaveConfirm}
            variants={{ type: 'secondary', scope: 'crud' }}
          >
            {t('common.cancel')}
          </PVButton>
          <PVButton onClick={handleConfirmSave} variants={{ type: 'primary', scope: 'crud' }}>
            {t('common.save')}
          </PVButton>
        </DialogActions>
      </Dialog>

      <Dialog
        open={isDiscardConfirmOpen}
        onClose={handleCloseDiscardConfirm}
        sx={{ '& .MuiDialog-paper': { width: '400px', maxWidth: '400px' } }}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <WarningIcon sx={{ color: yellow[800] }} />
          {t('cancel.cancelTitle')}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            {t('cancel.cancelBody1')}
            <br />
            {t('cancel.cancelBody2')}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ padding: '16px 24px' }}>
          <PVButton
            onClick={handleCloseDiscardConfirm}
            variants={{ type: 'secondary', scope: 'crud' }}
          >
            {t('common.keep_editing')}
          </PVButton>
          <PVButton onClick={handleConfirmDiscard} variants={{ type: 'primary', scope: 'crud' }}>
            {t('common.discard')}
          </PVButton>
        </DialogActions>
      </Dialog>
    </>
  );
}

FormButtons.defaultProps = {
  isReadOnly: false,
  onShowCancel: () => {},
  onValidate: undefined,
};

export default FormButtons;

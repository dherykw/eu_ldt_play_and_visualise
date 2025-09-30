import WarningIcon from '@mui/icons-material/Warning';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  SxProps,
  Theme,
} from '@mui/material';
import { yellow } from '@mui/material/colors';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

interface FormButtonsProps {
  readonly onCancel: () => void;
  readonly onSave: () => void;
  readonly onShowCancel?: () => void;
  readonly isLoading: boolean;
  readonly isSubmitDisabled: boolean;
  readonly isReadOnly?: boolean;
  readonly buttonSx?: SxProps<Theme>;
  readonly onValidate?: () => Promise<boolean>;
}

function FormButtons({
  onCancel,
  onSave,
  isLoading,
  isSubmitDisabled,
  isReadOnly,
  onShowCancel,
  buttonSx,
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

  const submitButtonStyles: SxProps<Theme> = {
    opacity: isSubmitDisabled ? 0.5 : 1,
    ...buttonSx,
  };

  const closeButtonStyles: SxProps<Theme> = {
    ...buttonSx,
  };

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 1 }}>
        {!isReadOnly ? (
          <>
            <Button
              onClick={handleOpenDiscardConfirm}
              disabled={isLoading}
              variant="outlined"
              size="small"
              sx={buttonSx}
            >
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleOpenSaveConfirm}
              variant="contained"
              color="primary"
              disabled={isSubmitDisabled}
              sx={submitButtonStyles}
              aria-label={isLoading ? t('common.saving') : t('common.save')}
            >
              {isLoading ? t('common.saving') : t('common.save')}
            </Button>
          </>
        ) : (
          <Button
            onClick={onShowCancel}
            disabled={isLoading}
            variant="outlined"
            sx={closeButtonStyles}
          >
            {t('common.close')}
          </Button>
        )}
      </Box>

      <Dialog open={isSaveConfirmOpen} onClose={handleCloseSaveConfirm}>
        <DialogTitle>{t('save.saveTitle')}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {t('save.saveBody1')}
            <br />
            {t('save.saveBody2')}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ padding: '16px 24px' }}>
          <Button onClick={handleCloseSaveConfirm} variant="outlined">
            {t('common.cancel')}
          </Button>
          <Button onClick={handleConfirmSave} variant="contained" autoFocus>
            {t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={isDiscardConfirmOpen} onClose={handleCloseDiscardConfirm}>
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
          <Button onClick={handleCloseDiscardConfirm} variant="outlined">
            {t('common.keep_editing')}
          </Button>
          <Button onClick={handleConfirmDiscard} variant="contained" color="primary">
            {t('common.discard')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

FormButtons.defaultProps = {
  isReadOnly: false,
  onShowCancel: () => {},
  buttonSx: {},
  onValidate: undefined,
};

export default FormButtons;

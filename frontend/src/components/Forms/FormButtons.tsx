import { Box, Button, SxProps, Theme } from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';

interface FormButtonsProps {
  readonly onCancel: () => void;
  readonly onShowCancel?: () => void;
  readonly isLoading: boolean;
  readonly isSubmitDisabled: boolean;
  readonly isReadOnly?: boolean;
  readonly buttonSx?: SxProps<Theme>;
}

function FormButtons({
  onCancel,
  isLoading,
  isSubmitDisabled,
  isReadOnly,
  onShowCancel,
  buttonSx,
}: FormButtonsProps): React.ReactElement {
  const { t } = useTranslation();

  const submitButtonStyles: SxProps<Theme> = {
    opacity: isSubmitDisabled ? 0.5 : 1,
    ...buttonSx,
  };

  const closeButtonStyles: SxProps<Theme> = {
    ...buttonSx,
  };

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 1 }}>
      {!isReadOnly ? (
        <>
          <Button
            onClick={onCancel}
            disabled={isLoading}
            variant="outlined"
            size="small"
            sx={buttonSx}
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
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
  );
}

FormButtons.defaultProps = {
  isReadOnly: false,
  onShowCancel: () => {},
  buttonSx: {},
};

export default FormButtons;

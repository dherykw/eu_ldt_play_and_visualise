import { Box, Button } from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';

interface FormButtonsProps {
  readonly onCancel: () => void;
  readonly onShowCancel?: () => void;
  readonly isLoading: boolean;
  readonly isSubmitDisabled: boolean;
  readonly isReadOnly?: boolean;
}

function FormButtons({
  onCancel,
  isLoading,
  isSubmitDisabled,
  isReadOnly,
  onShowCancel,
}: FormButtonsProps): React.ReactElement {
  const { t } = useTranslation();

  return (
    <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
      {!isReadOnly ? (
        <>
          <Button onClick={onCancel} disabled={isLoading} variant="outlined" size="small">
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={isSubmitDisabled}
            sx={{ opacity: isSubmitDisabled ? 0.5 : 1 }}
            aria-label={isLoading ? t('common.saving') : t('common.save')}
          >
            {isLoading ? t('common.saving') : t('common.save')}
          </Button>
        </>
      ) : (
        <Button onClick={onShowCancel} disabled={isLoading} variant="outlined">
          {t('common.close')}
        </Button>
      )}
    </Box>
  );
}

FormButtons.defaultProps = {
  isReadOnly: false,
  onShowCancel: () => {},
};

export default FormButtons;

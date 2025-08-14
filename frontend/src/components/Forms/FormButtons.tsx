import React from 'react';
import { Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';

interface FormButtonsProps {
  readonly onCancel: () => void;
  readonly isLoading: boolean;
  readonly isSubmitDisabled: boolean;
}

function FormButtons({
  onCancel,
  isLoading,
  isSubmitDisabled,
}: FormButtonsProps): React.ReactElement {
  const { t } = useTranslation();

  return (
    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3, gap: 1 }}>
      <Button onClick={onCancel} disabled={isLoading} variant="outlined">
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
    </Box>
  );
}

export default FormButtons;

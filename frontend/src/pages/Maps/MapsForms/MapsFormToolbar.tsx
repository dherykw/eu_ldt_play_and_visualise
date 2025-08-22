import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import { Box, Button } from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import FormButtons from '../../../components/Forms/FormButtons';

interface MapsFormToolbarProps {
  readonly isSidebarOpen: boolean;
  readonly onOpenSidebar: () => void;
  readonly onCancel: () => void;
  readonly onShowCancel: () => void;
  readonly actualIsSubmitting: boolean;
  readonly isSubmitDisabled: boolean;
  readonly isReadOnly: boolean;
}

function MapsFormToolbar({
  isSidebarOpen,
  onOpenSidebar,
  onCancel,
  onShowCancel,
  actualIsSubmitting,
  isSubmitDisabled,
  isReadOnly,
}: MapsFormToolbarProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 16px',
        borderBottom: '1px solid #ccc',
        backgroundColor: '#ffffffff',
      }}
    >
      {!isSidebarOpen && (
        <Button onClick={onOpenSidebar} startIcon={<ArrowForwardIosIcon fontSize="small" />}>
          {t(`${TRANSLATION_PREFIX}.open`)}
        </Button>
      )}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', flex: 1 }}>
        <FormButtons
          onCancel={onCancel}
          isLoading={actualIsSubmitting}
          isSubmitDisabled={isSubmitDisabled}
          isReadOnly={isReadOnly}
          onShowCancel={onShowCancel}
        />
      </Box>
    </Box>
  );
}

export default MapsFormToolbar;

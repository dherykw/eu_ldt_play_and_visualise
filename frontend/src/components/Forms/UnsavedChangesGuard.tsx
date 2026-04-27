import WarningIcon from '@mui/icons-material/Warning';
import { yellow } from '@mui/material/colors';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useBlocker } from 'react-router-dom';
import PVDialog from '../PVDialog/PVDialog';

interface UnsavedChangesGuardProps {
  readonly isDirty: boolean;
}

function UnsavedChangesGuard({ isDirty }: UnsavedChangesGuardProps) {
  const { t } = useTranslation();

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  return (
    <PVDialog
      open={blocker.state === 'blocked'}
      title={t('cancel.cancelTitle')}
      dialogIcon={<WarningIcon sx={{ color: yellow[800] }} />}
      content={
        <>
          {t('cancel.cancelBody1')}
          <br />
          {t('cancel.cancelBody2')}
        </>
      }
      buttons={[
        {
          text: t('common.keep_editing'),
          onClick: () => blocker.reset?.(),
          variants: { type: 'secondary', scope: 'dialog' },
        },
        {
          text: t('common.discard'),
          onClick: () => blocker.proceed?.(),
          variants: { type: 'primary', scope: 'dialog' },
        },
      ]}
      variants={{ scope: 'confirm' }}
      onClose={() => blocker.reset?.()}
    />
  );
}

export default UnsavedChangesGuard;

import WarningIcon from '@mui/icons-material/Warning';
import { useTranslation } from 'react-i18next';
import PVDialog, { ButtonConfig } from '../PVDialog/PVDialog';

interface PVConfirmDeleteProps {
  readonly open: boolean;
  readonly title: string;
  readonly content: string;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

const PVConfirmDelete = function PVConfirmDelete({
  open,
  title,
  content,
  onCancel,
  onConfirm,
}: PVConfirmDeleteProps) {
  const { t } = useTranslation();

  const buttons: ButtonConfig[] = [
    {
      text: t('common.cancel'),
      onClick: onCancel,
      variants: { type: 'secondary', scope: 'dialog' },
    },
    {
      text: t('delete.buttons.confirm'),
      onClick: onConfirm,
      variants: { type: 'primary', scope: 'dialog' },
    },
  ];
  return (
    <PVDialog
      open={open}
      title={title}
      content={content}
      buttons={buttons}
      dialogIcon={<WarningIcon color="error" />}
      variants={{ scope: 'confirm' }}
    />
  );
};

export default PVConfirmDelete;

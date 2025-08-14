import { useTranslation } from 'react-i18next';
import WarningIcon from '@mui/icons-material/Warning';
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
      variant: 'outlined',
    },
    {
      text: t('delete.buttons.confirm'),
      onClick: onConfirm,
      variant: 'contained',
    },
  ];
  return (
    <PVDialog
      open={open}
      title={title}
      content={content}
      buttons={buttons}
      dialogIcon={<WarningIcon color="error" />}
    />
  );
};

export default PVConfirmDelete;

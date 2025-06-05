import { useTranslation } from 'react-i18next';
import PVDialog, { ButtonConfig } from '../PVDialog/PVDialog';

interface PVConfirmDeleteProps {
  open: boolean;
  title: string;
  content: string;
  onCancel: () => void;
  onConfirm: () => void;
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
  return <PVDialog open={open} title={title} content={t(content)} buttons={buttons} />;
};

export default PVConfirmDelete;

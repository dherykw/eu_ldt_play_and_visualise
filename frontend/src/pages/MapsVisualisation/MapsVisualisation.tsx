import { useTranslation } from 'react-i18next';

function MapsVisualisation() {
  const { t } = useTranslation();
  return <div>{t('sidebar.maps')}</div>;
}

export default MapsVisualisation;

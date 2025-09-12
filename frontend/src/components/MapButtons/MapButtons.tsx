import CompareIcon from '@mui/icons-material/Compare';
import InfoOutlineIcon from '@mui/icons-material/InfoOutline';
import LanguageOutlinedIcon from '@mui/icons-material/LanguageOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import ThreeDRotationIcon from '@mui/icons-material/ThreeDRotation';
import TuneIcon from '@mui/icons-material/Tune';
import { Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';

function MapButtons() {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps.buttons';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'row', gap: 1 }} data-testid="map-actions-buttons">
      <Button variant="text" sx={{ opacity: 0.6 }} startIcon={<TuneIcon />} disabled>
        {t(`${TRANSLATION_PREFIX}.summary`)}
      </Button>
      <Button variant="text" sx={{ opacity: 0.6 }} startIcon={<CompareIcon />} disabled>
        {t(`${TRANSLATION_PREFIX}.compare`)}
      </Button>
      <Button variant="text" sx={{ opacity: 0.6 }} startIcon={<LayersOutlinedIcon />} disabled>
        {t(`${TRANSLATION_PREFIX}.layers`)}
      </Button>
      <Button variant="text" sx={{ opacity: 0.6 }} startIcon={<LanguageOutlinedIcon />} disabled>
        {t(`${TRANSLATION_PREFIX}.language`)}
      </Button>
      <Button variant="text" sx={{ opacity: 0.6 }} startIcon={<InfoOutlineIcon />} disabled>
        {t(`${TRANSLATION_PREFIX}.mapSettings`)}
      </Button>
      <Box
        sx={{ width: '3px', backgroundColor: '#C4C9CF', marginRight: '8px', marginLeft: '8px' }}
      />
      <Button variant="text" startIcon={<InfoOutlineIcon />} disabled>
        {t(`${TRANSLATION_PREFIX}.2Dview`)}
      </Button>
      <Button variant="text" sx={{ opacity: 0.6 }} startIcon={<ThreeDRotationIcon />} disabled>
        {t(`${TRANSLATION_PREFIX}.3Dview`)}
      </Button>
      <Button variant="text" sx={{ opacity: 0.6 }} startIcon={<InfoOutlineIcon />} disabled>
        {t(`${TRANSLATION_PREFIX}.1stPersonView`)}
      </Button>
    </Box>
  );
}

export default MapButtons;

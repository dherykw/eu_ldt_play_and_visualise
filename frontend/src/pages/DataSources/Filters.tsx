import { Box, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

function Filters() {
  const { t } = useTranslation();

  return (
    <Box sx={{ p: 2, mb: 2 }}>
      <Typography component="h2" variant="h6">
        {t('dataSources.filters.title', 'Filters')}
      </Typography>
      <Typography>
        {t('dataSources.filters.placeholder', 'Search and filter controls will go here...')}
      </Typography>
    </Box>
  );
}

export default Filters;

import { Button, Box, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import logo from '../../assets/images/eu-ldt-toolbox.svg';

function ErrorBoundaryFallback() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleReload = () => {
    window.location.reload();
  };

  const handleGoHome = () => {
    navigate('/dashboard');
  };

  return (
    <Box
      sx={{
        width: '100%',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
      }}
    >
      <Box
        sx={{
          height: '436px',
          width: '779px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
        }}
      >
        <img
          src={logo}
          alt="Logo"
          style={{ width: '205px', height: '56px', marginBottom: '30px' }}
        />
        <Typography variant="h5" component="h3" gutterBottom>
          {t('errorBoundary.title')}
        </Typography>
        <Typography variant="h4" component="h2" gutterBottom>
          {t('errorBoundary.message')}
        </Typography>
        <Typography
          variant="body1"
          sx={{
            textAlign: 'center',
            paddingLeft: '80px',
            paddingRight: '80px',
            marginBottom: '36px',
          }}
        >
          {t('errorBoundary.message')}
        </Typography>
        <Box sx={{ mt: 3 }}>
          <Button variant="contained" color="primary" onClick={handleReload} sx={{ mr: 2 }}>
            {t('errorBoundary.retryButton')}
          </Button>
          <Button variant="outlined" color="secondary" onClick={handleGoHome}>
            {t('errorBoundary.homeButton')}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}

export default ErrorBoundaryFallback;

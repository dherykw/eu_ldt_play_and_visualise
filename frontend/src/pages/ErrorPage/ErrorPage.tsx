import { Button } from '@mui/material';
import logo from '../../assets/images/eu-ldt-toolbox.svg';
import { redirectToLogin } from '../../services/auth.service';
import './ErrorPage.scss';

interface Props {
  code: number;
  apiBaseUrl: string;
}

const ErrorPage = function errorPage({ code, apiBaseUrl }: Props) {
  const handleClick = async () => {
    redirectToLogin(apiBaseUrl);
  };

  return (
    <div className="error-page-container">
      <div className="content">
        <img src={logo} alt="Logo" className="logo" />
        <h3>Error Code: {code}</h3>
        <h2>Oops! It seems there was a server issue</h2>
        <p>
          Our site is currently down for maintenance or experiencing high traffic. We apologize for
          the inconvenience and thank you for your patience.
        </p>
        <Button variant="contained" onClick={handleClick}>
          Return to Login Page
        </Button>
      </div>
    </div>
  );
};

export default ErrorPage;

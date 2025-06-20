import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';
import Button from '@mui/material/Button';
import { useEffect, useState } from 'react';
import { useActiveSession } from '../../context/ActiveSessionContext';
import { Cookie } from '../../models/cookie.model';
import { CookiePolicy } from '../../models/cookiePolicy.model';
import { logout, redirectToLogin } from '../../services/auth.service';
import { IApiService } from '../../services/api/IApiService';
import { useAppConfigContext } from '../../context/AppConfigContext';
import {
  createCookiesPolicy,
  getCookies,
  getCookiesPolicybyUserId,
} from '../../services/cookies.service';
import CustomSwitch from '../CustomSwitch';
import './CookieBanner.scss';

interface CookieBannerProps {
  apiService: IApiService;
}

export default function CookieBanner({ apiService }: CookieBannerProps) {
  const [cookies, setCookies] = useState<Cookie[]>([]);
  const [acceptedCookies, setAcceptedCookies] = useState<string[]>([]);
  const { user } = useActiveSession();
  const [showBanner, setShowBanner] = useState(false);
  const { config } = useAppConfigContext();

  useEffect(() => {
    const fetchCookies = async () => {
      try {
        const data = await getCookies(apiService);
        setCookies(data);

        const defaultAcceptedCookies = data.map((cookie: Cookie) => cookie.id);
        setAcceptedCookies(defaultAcceptedCookies);
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error('Error fetching cookies:', error);
      }
    };

    fetchCookies();
  }, [apiService]);

  useEffect(() => {
    const checkCookiesPolicy = async () => {
      if (!user) {
        setShowBanner(false);
        return;
      }
      try {
        const hasAcceptedCookies = await getCookiesPolicybyUserId(apiService, user.sub);
        setShowBanner(!hasAcceptedCookies);
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error('Error checking cookies policy:', error);
      }
    };
    checkCookiesPolicy();
  }, [user, apiService]);

  const handleSwitchChange = (cookieId: string, event: React.ChangeEvent<HTMLInputElement>) => {
    event.stopPropagation();

    setAcceptedCookies((prevAcceptedCookies) => {
      if (prevAcceptedCookies.includes(cookieId)) {
        return prevAcceptedCookies.filter((id) => id !== cookieId);
      }
      return [...prevAcceptedCookies, cookieId];
    });
  };

  const handleAcceptCookies = async () => {
    const cookiesPolicy: CookiePolicy[] = acceptedCookies.map((cookieId) => ({
      user_id: user!.sub,
      acceptance_datetime: new Date(),
      cookie_id: cookieId,
    }));

    try {
      await createCookiesPolicy(apiService, cookiesPolicy);
      setShowBanner(false);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error creating cookies policy:', error);
    }
  };

  const handleLogout = async () => {
    if (config && apiService) {
      await logout(apiService);
      redirectToLogin(config.apiBaseUrl);
    }
  };

  return (
    <Dialog open={showBanner} scroll="paper" className="cookie-banner-dialog">
      <DialogTitle>Manage Cookie Preferences</DialogTitle>
      <DialogContent>
        <p className="cookie-banner-text">
          We use cookies to enhance your experience, analyze site traffic, and serve tailored
          content. You can manage your cookie preferences below. For more details, see our [Privacy
          Policy document].
        </p>
        {cookies.map((cookie, index) => (
          <Accordion key={cookie.id}>
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              aria-controls={`panel${index}-content`}
              id={`panel${index}-header`}
            >
              <div className="cookie-banner-accordion">
                <Typography className="cookie-name" component="span">
                  {cookie.name} Cookies
                </Typography>
                <CustomSwitch
                  defaultChecked
                  disabled={cookie.name.toLowerCase() === 'essential'}
                  className="cookie-banner-switch"
                  onClick={(e) => e.stopPropagation()}
                  onChange={(event) => handleSwitchChange(cookie.id, event)}
                />
              </div>
            </AccordionSummary>
            <AccordionDetails>{cookie.content}</AccordionDetails>
          </Accordion>
        ))}
      </DialogContent>
      <DialogActions>
        <Button variant="text" onClick={handleLogout}>
          Exit Application
        </Button>
        <Button variant="contained" onClick={handleAcceptCookies}>
          Accept and continue
        </Button>
      </DialogActions>
    </Dialog>
  );
}

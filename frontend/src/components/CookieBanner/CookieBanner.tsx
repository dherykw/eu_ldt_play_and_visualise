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
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useActiveSession } from '../../context/ActiveSessionContext';
import { useAppConfigContext } from '../../context/AppConfigContext';
import { Cookie } from '../../models/cookie.model';
import { CookiePolicy } from '../../models/cookiePolicy.model';
import { IApiService } from '../../services/api/IApiService';
import { logout, redirectToLogin } from '../../services/auth.service';
import {
  createCookiesPolicy,
  getCookies,
  getCookiesPolicybyUserId,
} from '../../services/cookies.service';
import CustomSwitch from '../CustomSwitch';
import PVButton from '../PVButton/PVButton';
import './CookieBanner.scss';

interface CookieBannerProps {
  readonly apiService: IApiService;
}

export default function CookieBanner({ apiService }: CookieBannerProps) {
  const [cookies, setCookies] = useState<Cookie[]>([]);
  const [acceptedCookies, setAcceptedCookies] = useState<string[]>([]);
  const { user } = useActiveSession();
  const [showBanner, setShowBanner] = useState(false);
  const { config } = useAppConfigContext();
  const { t } = useTranslation();

  const TRANSLATION_PREFIX = 'domains.cookies';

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
      <DialogTitle>{t(`${TRANSLATION_PREFIX}.banner.title`)}</DialogTitle>
      <DialogContent>
        <p className="cookie-banner-text">{t(`${TRANSLATION_PREFIX}.banner.content`)}</p>
        {cookies.map((cookie, index) => (
          <Accordion key={cookie.id}>
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              aria-controls={`panel${index}-content`}
              id={`panel${index}-header`}
            >
              <div className="cookie-banner-accordion">
                <Typography className="cookie-name" component="span">
                  {t(`${TRANSLATION_PREFIX}.${cookie.name.toLowerCase()}.name`)}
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
            <AccordionDetails>
              {t(`${TRANSLATION_PREFIX}.${cookie.name.toLowerCase()}.description`)}
            </AccordionDetails>
          </Accordion>
        ))}
      </DialogContent>
      <DialogActions>
        <PVButton onClick={handleLogout} variants={{ type: 'secondary', scope: 'crud' }}>
          {t(`${TRANSLATION_PREFIX}.buttons.reject`)}
        </PVButton>
        <PVButton onClick={handleAcceptCookies} variants={{ type: 'primary', scope: 'crud' }}>
          {t(`${TRANSLATION_PREFIX}.buttons.accept`)}
        </PVButton>
      </DialogActions>
    </Dialog>
  );
}

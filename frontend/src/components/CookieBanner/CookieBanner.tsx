// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionDetails, AccordionSummary, Box, Typography } from '@mui/material';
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
import PVDialog, { ButtonConfig } from '../PVDialog/PVDialog';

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

  const handleAcceptCookies = () => {
    const cookiesPolicy: CookiePolicy[] = acceptedCookies.map((cookieId) => ({
      acceptance_datetime: new Date(),
      cookie_id: cookieId,
    }));

    createCookiesPolicy(apiService, cookiesPolicy)
      .then(() => {
        setShowBanner(false);
      })
      .catch((error) => {
        // eslint-disable-next-line no-console
        console.error('Error creating cookies policy:', error);
      });
  };

  const handleLogout = () => {
    if (config && apiService) {
      logout(apiService)
        .then(() => {
          redirectToLogin(config.apiBaseUrl);
        })
        .catch((error) => {
          // eslint-disable-next-line no-console
          console.error('Error during logout:', error);
        });
    }
  };

  const cookieContent = (
    <>
      <Typography
        sx={{
          marginBottom: '16px',
        }}
      >
        {t(`${TRANSLATION_PREFIX}.banner.content`)}
      </Typography>
      {cookies.map((cookie, index) => (
        <Accordion
          key={cookie.id}
          sx={{
            borderRadius: '8px',
            boxShadow: 'none',
            backgroundColor: '#f2f4f5',
            marginBottom: '8px',
            marginTop: '0px',
            '&::before': {
              display: 'none',
            },
          }}
        >
          <AccordionSummary
            expandIcon={<ExpandMoreIcon />}
            aria-controls={`panel${index}-content`}
            id={`panel${index}-header`}
          >
            <Box
              className="cookie-banner-accordion"
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                width: '100%',
              }}
            >
              <Typography variant="h5" sx={{ fontSize: '16px' }} component="span">
                {t(`${TRANSLATION_PREFIX}.${cookie.name.toLowerCase()}.name`)}
              </Typography>
              <Box sx={{ marginRight: '16px' }}>
                <CustomSwitch
                  defaultChecked
                  disabled={cookie.name.toLowerCase() === 'essential'}
                  className="cookie-banner-switch"
                  onClick={(e) => e.stopPropagation()}
                  onChange={(event) => handleSwitchChange(cookie.id, event)}
                />
              </Box>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            {t(`${TRANSLATION_PREFIX}.${cookie.name.toLowerCase()}.description`)}
          </AccordionDetails>
        </Accordion>
      ))}
    </>
  );

  const buttons: ButtonConfig[] = [
    {
      text: t(`${TRANSLATION_PREFIX}.buttons.reject`),
      onClick: handleLogout,
      variants: { type: 'secondary', scope: 'dialog' },
    },
    {
      text: t(`${TRANSLATION_PREFIX}.buttons.accept`),
      onClick: handleAcceptCookies,
      variants: { type: 'primary', scope: 'dialog' },
    },
  ];

  return (
    <PVDialog
      open={showBanner}
      title={t(`${TRANSLATION_PREFIX}.banner.title`)}
      content={cookieContent}
      buttons={buttons}
      onClose={handleLogout}
      variants={{ scope: 'cookies' }}
    />
  );
}

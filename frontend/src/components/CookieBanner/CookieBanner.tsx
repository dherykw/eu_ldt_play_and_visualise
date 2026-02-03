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
  getUserAcceptedCookies,
  updateCookiesPolicy,
} from '../../services/cookies.service';
import CustomSwitch from '../CustomSwitch';
import PVDialog, { ButtonConfig } from '../PVDialog/PVDialog';

interface CookieBannerProps {
  readonly apiService: IApiService;
  readonly open?: boolean;
  readonly onManualClose?: () => void;
}

export default function CookieBanner({ apiService, open, onManualClose }: CookieBannerProps) {
  const [cookies, setCookies] = useState<Cookie[]>([]);
  const [acceptedCookies, setAcceptedCookies] = useState<string[]>([]);
  const { user } = useActiveSession();
  const [showBanner, setShowBanner] = useState(false);
  const [hasExistingPolicy, setHasExistingPolicy] = useState(false);
  const { config } = useAppConfigContext();
  const { t } = useTranslation();

  const TRANSLATION_PREFIX = 'domains.cookies';

  useEffect(() => {
    const fetchCookies = async () => {
      try {
        const data = await getCookies(apiService);
        setCookies(data);

        if (user) {
          const hasPolicy = await getCookiesPolicybyUserId(apiService, user.sub);
          if (hasPolicy) {
            const userAcceptedCookies = await getUserAcceptedCookies(apiService, user.sub);
            setAcceptedCookies(userAcceptedCookies);
          } else {
            const defaultAcceptedCookies = data.map((cookie: Cookie) => cookie.id);
            setAcceptedCookies(defaultAcceptedCookies);
          }
        } else {
          const defaultAcceptedCookies = data.map((cookie: Cookie) => cookie.id);
          setAcceptedCookies(defaultAcceptedCookies);
        }
      } catch {
        const defaultAcceptedCookies: string[] = [];
        setAcceptedCookies(defaultAcceptedCookies);
      }
    };

    fetchCookies();
  }, [apiService, user]);

  useEffect(() => {
    const checkCookiesPolicy = async () => {
      if (!user) {
        setShowBanner(false);
        return;
      }
      try {
        const hasAcceptedCookies = await getCookiesPolicybyUserId(apiService, user.sub);
        setHasExistingPolicy(hasAcceptedCookies);
        setShowBanner(!hasAcceptedCookies);
      } catch {
        setShowBanner(true);
      }
    };
    checkCookiesPolicy();
  }, [user, apiService]);

  useEffect(() => {
    const loadAcceptedCookies = async () => {
      if (open && user && cookies.length > 0) {
        const userAcceptedCookies = await getUserAcceptedCookies(apiService, user.sub);
        if (userAcceptedCookies.length > 0) {
          setAcceptedCookies(userAcceptedCookies);
        }
      }
    };
    loadAcceptedCookies();
  }, [open, user, apiService, cookies]);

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

    const apiCall =
      hasExistingPolicy || open
        ? updateCookiesPolicy(apiService, cookiesPolicy)
        : createCookiesPolicy(apiService, cookiesPolicy);

    apiCall.then(() => {
      setShowBanner(false);
      if (onManualClose) {
        onManualClose();
      }
    });
  };

  const handleLogout = () => {
    if (config && apiService) {
      logout(apiService).then(() => {
        redirectToLogin(config.apiBaseUrl);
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
        {t(`${TRANSLATION_PREFIX}.banner.content`)}{' '}
        <a
          href="https://ldttoolbox.eu"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            color: '#1976d2',
            textDecoration: 'none',
          }}
        >
          {t(`${TRANSLATION_PREFIX}.links.cookiesPolicy`)}
        </a>
        {'. '}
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
                  checked={acceptedCookies.includes(cookie.id)}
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
      open={open ?? showBanner}
      title={t(`${TRANSLATION_PREFIX}.banner.title`)}
      content={cookieContent}
      buttons={buttons}
      onClose={onManualClose ?? handleLogout}
      variants={{ scope: 'cookies' }}
    />
  );
}

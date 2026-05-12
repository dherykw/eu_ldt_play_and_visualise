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
import { buildErrorMessage } from '../../crud/crud.utils';
import { Cookie } from '../../models/cookie.model';
import { CookiePolicy } from '../../models/cookiePolicy.model';
import { IApiService } from '../../services/api/IApiService';
import { logout, redirectToLogin } from '../../services/auth.service';
import {
  createCookiesPolicy,
  getCookies,
  getUserAcceptedCookies,
  updateCookiesPolicy,
} from '../../services/cookies.service';
import CustomSwitch from '../CustomSwitch';
import PVDialog, { ButtonConfig } from '../PVDialog/PVDialog';
import PVSnackbar from '../PVSnackbar/PVSnackbar';

interface CookieBannerProps {
  readonly apiService: IApiService;
  readonly open?: boolean | null;
  readonly onManualClose?: () => void;
}

const TRANSLATION_PREFIX = 'domains.cookies';

const STYLES = {
  cookieItemBox: {
    position: 'relative',
    borderRadius: '8px',
    boxShadow: 'none',
    backgroundColor: '#f2f4f5',
    marginBottom: '8px',
    marginTop: '0px',
  },
  accordion: {
    borderRadius: '8px',
    boxShadow: 'none',
    backgroundColor: 'transparent',
    '&::before': {
      display: 'none',
    },
  },
  typography: {
    fontSize: '16px',
  },
  switchContainer: {
    position: 'absolute',
    top: '0',
    right: '0',
    height: '48px',
    display: 'flex',
    alignItems: 'center',
    paddingRight: '48px',
    pointerEvents: 'none',
  },
  switchWrapper: {
    pointerEvents: 'auto',
  },
  label: {
    position: 'absolute' as const,
    width: '1px',
    height: '1px',
    padding: '0',
    margin: '-1px',
    overflow: 'hidden',
    clip: 'rect(0, 0, 0, 0)',
    whiteSpace: 'nowrap' as const,
    border: '0',
  },
  contentTypography: {
    marginBottom: '16px',
  },
  link: {
    color: '#004494',
    textDecoration: 'none',
  },
};

export const handleSwitchChange = (
  cookieId: string,
  event: React.ChangeEvent<HTMLInputElement>,
  setAcceptedCookies: React.Dispatch<React.SetStateAction<string[]>>,
) => {
  event.stopPropagation();
  setAcceptedCookies((prev) =>
    prev.includes(cookieId) ? prev.filter((id) => id !== cookieId) : [...prev, cookieId],
  );
};

export default function CookieBanner({ apiService, open, onManualClose }: CookieBannerProps) {
  const [cookies, setCookies] = useState<Cookie[]>([]);
  const [acceptedCookies, setAcceptedCookies] = useState<string[]>([]);
  const [initialAcceptedCookies, setInitialAcceptedCookies] = useState<string[]>([]);
  const [showBanner, setShowBanner] = useState(false);
  const [hasExistingPolicy, setHasExistingPolicy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useActiveSession();
  const { config } = useAppConfigContext();
  const { t } = useTranslation();

  const getDefaultCookieIds = (cookieList: Cookie[]) => cookieList.map((cookie) => cookie.id);

  const updateCookieStates = (cookieIds: string[]) => {
    setAcceptedCookies(cookieIds);
    setInitialAcceptedCookies(cookieIds);
  };

  useEffect(() => {
    const fetchCookies = async () => {
      try {
        const data = await getCookies(apiService);
        setCookies(data);

        if (user) {
          const userAcceptedCookies = await getUserAcceptedCookies(apiService, user.sub);
          const hasPolicy = userAcceptedCookies.length > 0;
          setHasExistingPolicy(hasPolicy);
          setShowBanner(!hasPolicy);

          const cookieIds = hasPolicy ? userAcceptedCookies : getDefaultCookieIds(data);
          updateCookieStates(cookieIds);
        } else {
          setShowBanner(false);
          updateCookieStates(getDefaultCookieIds(data));
        }
      } catch {
        updateCookieStates([]);
        if (user) {
          setShowBanner(true);
          setHasExistingPolicy(false);
        }
      }
    };

    if (apiService && user) {
      fetchCookies();
    }
  }, [apiService, user]);

  useEffect(() => {
    const loadAcceptedCookies = async () => {
      if (open && user && apiService) {
        const userAcceptedCookies = await getUserAcceptedCookies(apiService, user.sub);
        const cookieIds =
          userAcceptedCookies.length > 0 ? userAcceptedCookies : getDefaultCookieIds(cookies);
        updateCookieStates(cookieIds);
      }
    };
    loadAcceptedCookies();
  }, [open, user, apiService, cookies]);

  const handleAcceptCookies = () => {
    const cookiesPolicy: CookiePolicy[] = acceptedCookies.map((cookieId) => ({
      cookie_id: cookieId,
    }));

    const apiCall =
      hasExistingPolicy || open
        ? updateCookiesPolicy(apiService, cookiesPolicy)
        : createCookiesPolicy(apiService, cookiesPolicy);

    setError(null);

    apiCall
      .then(() => {
        setShowBanner(false);
        onManualClose?.();
      })
      .catch((error) => {
        const baseMessage = t(`${TRANSLATION_PREFIX}.errors.saveFailed`);
        setError(buildErrorMessage(error, baseMessage, t));
      });
  };

  const handleLogout = () => {
    if (config && apiService) {
      logout(apiService).then(() => {
        redirectToLogin(config.apiBaseUrl);
      });
    }
  };

  const handleClose = () => {
    setAcceptedCookies(initialAcceptedCookies);
    onManualClose?.();
  };

  const renderCookieItem = (cookie: Cookie, index: number) => {
    const cookieNameKey = cookie.name.toLowerCase();
    const isEssential = cookieNameKey === 'essential';

    return (
      <Box key={cookie.id} sx={STYLES.cookieItemBox}>
        <Accordion sx={STYLES.accordion}>
          <AccordionSummary
            expandIcon={<ExpandMoreIcon />}
            aria-controls={`panel${index}-content`}
            id={`panel${index}-header`}
          >
            <Typography variant="h5" sx={STYLES.typography} component="span">
              {t(`${TRANSLATION_PREFIX}.${cookieNameKey}.name`)}
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            {t(`${TRANSLATION_PREFIX}.${cookieNameKey}.description`)}
          </AccordionDetails>
        </Accordion>
        <Box sx={STYLES.switchContainer}>
          <label htmlFor={`cookie-switch-${cookie.id}`} style={STYLES.label}>
            {t(`${TRANSLATION_PREFIX}.${cookieNameKey}.name`)}
          </label>
          <Box sx={STYLES.switchWrapper}>
            <CustomSwitch
              id={`cookie-switch-${cookie.id}`}
              checked={acceptedCookies.includes(cookie.id)}
              disabled={isEssential}
              onChange={(event) => handleSwitchChange(cookie.id, event, setAcceptedCookies)}
            />
          </Box>
        </Box>
      </Box>
    );
  };

  const cookieContent = (
    <>
      <Typography sx={STYLES.contentTypography}>
        {t(`${TRANSLATION_PREFIX}.banner.content`)}{' '}
        <a
          href="https://ldttoolbox.eu"
          target="_blank"
          rel="noopener noreferrer"
          style={STYLES.link}
        >
          {t(`${TRANSLATION_PREFIX}.links.cookiesPolicy`)}
        </a>
        {'. '}
      </Typography>
      {cookies.map(renderCookieItem)}
      {error && (
        <Box sx={{ mt: 2 }} data-testid="cookie-banner-error-message">
          <PVSnackbar severity="error" message={error} />
        </Box>
      )}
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

  const isOpen = open === true || showBanner;
  const onCloseHandler = open === true ? handleClose : handleLogout;

  return (
    <PVDialog
      open={isOpen}
      title={t(`${TRANSLATION_PREFIX}.banner.title`)}
      content={cookieContent}
      buttons={buttons}
      onClose={onCloseHandler}
      variants={{ scope: 'cookies' }}
    />
  );
}

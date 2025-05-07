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
import { createCookiesPolicy, getCookies } from '../../services/cookies.service';
import CustomSwitch from '../CustomSwitch';
import './CookieBanner.scss';

interface Cookie {
  name: string;
  content: string;
  id: string;
  // createdAt: string;
  // deletedAt: string;
}

export const CookieBanner = () => {
  const [cookies, setCookies] = useState<Cookie[]>([]);
  const [acceptedCookies, setAcceptedCookies] = useState<string[]>([]);
  const open: boolean = true;
  const { user } = useActiveSession();

  useEffect(() => {
    const fetchCookies = async () => {
      try {
        const data = await getCookies();
        setCookies(data);

        const defaultAcceptedCookies = data.map((cookie: Cookie) => cookie.id);
        setAcceptedCookies(defaultAcceptedCookies);
      } catch (error) {
        console.error('Error fetching cookies:', error);
      }
    };

    fetchCookies();
  }, []);

  const handleSwitchChange = (cookieId: string, event: React.ChangeEvent<HTMLInputElement>) => {
    event.stopPropagation();

    setAcceptedCookies((prevAcceptedCookies) => {
      if (prevAcceptedCookies.includes(cookieId)) {
        return prevAcceptedCookies.filter((id) => id !== cookieId);
      } else {
        return [...prevAcceptedCookies, cookieId];
      }
    });
  };

  const handleAcceptCookies = async () => {
    const cookiesPolicy = {
      user_id: user?.sub,
      acceptance_datetime: new Date(),
      cookie_id: acceptedCookies,
    };

    try {
      await createCookiesPolicy(cookiesPolicy);
      console.log('Cookies policy created:', cookiesPolicy);
    } catch (error) {
      console.error('Error creating cookies policy:', error);
    }
    console.log('Accepted cookies:', cookiesPolicy);
  }

  return (
    <Dialog open={open} scroll="paper">
      <DialogTitle>Manage Cookie Preferences</DialogTitle>
      <DialogContent>
        <p className="cookie-banner-text">
          We use cookies to enhance your experience, analyze site traffic, and serve tailored
          content. You can manage your cookie preferences below. For more details, see our [Privacy
          Policy document].
        </p>
        {cookies.map((cookie, index) => (
          <Accordion key={index}>
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              aria-controls={`panel${index}-content`}
              id={`panel${index}-header`}
            >
              <div className="cookie-banner-accordion">
                <Typography component="span">{cookie.name} Cookies</Typography>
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
        <Button variant="text">Exit Application</Button>
        <Button variant="contained" onClick={handleAcceptCookies}>Accept and continue</Button>
      </DialogActions>
    </Dialog>
  );
};

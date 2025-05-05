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
import CustomSwitch from '../CustomSwitch';
import './CookieBanner.scss';

export const CookieBanner = () => {
  const open: boolean = true;

  return (
    <Dialog open={open} scroll="paper">
      <DialogTitle>Manage Cookie Preferences</DialogTitle>
      <DialogContent>
        <p className="cookie-banner-text">
          We use cookies to enhance your experience, analyze site traffic, and serve tailored
          content. You can manage your cookie preferences below. For more details, see our [Privacy
          Policy document].
        </p>
        <Accordion>
          <AccordionSummary
            expandIcon={<ExpandMoreIcon />}
            aria-controls="panel1-content"
            id="panel1-header"
          >
            <div className="cookie-banner-accordion">
              <Typography component="span">Essential Cookies</Typography>
              <CustomSwitch defaultChecked disabled={true} className="cookie-banner-switch" />
            </div>
          </AccordionSummary>
          <AccordionDetails>
            These cookies are necessary for the webapp to function and cannot be disabled. They
            enable security, accesibility, and essential features.
          </AccordionDetails>
        </Accordion>
        <Accordion>
          <AccordionSummary
            expandIcon={<ExpandMoreIcon />}
            aria-controls="panel2-content"
            id="panel2-header"
          >
            <div className="cookie-banner-accordion">
              <Typography component="span">Functional Cookies</Typography>
              <CustomSwitch defaultChecked className="cookie-banner-switch" />
            </div>
          </AccordionSummary>
          <AccordionDetails>
            These cookies enable enhanced functionality and personalization, such as remembering
            your settings and preferences.
          </AccordionDetails>
        </Accordion>
      </DialogContent>

      <DialogActions>
        <Button variant="text">Exit Application</Button>
        <Button variant="contained">Accept and continue</Button>
      </DialogActions>
    </Dialog>
  );
};

import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import './CookieBanner.scss';

const style = {
  '& .MuiDialog-paper': {
    width: '560px',
    height: '264px',
    backgroundColor: '#000000',
    borderRadius: '16px',
  },
};

const acceptCookiesButtonStyle = {
  textTransform: 'none',
  borderRadius: '8px',
  width: '180px',
  height: '40px',
  backgroundColor: '#004494',
  fontSize: '14px',
  fontWeight: '700',
  letterSpacing: '0.1px',
};

const denniedCookiesButtonStyle = {
  textTransform: 'none',
  fontSize: '14px',
  fontWeight: '700',
  letterSpacing: '0.1px',
  color: '#004494'
};

export const CookieBanner = () => {
  const open: boolean = true; // This should be a state variable to control the dialog visibility
  return (
    <Dialog
      // className="custom-dialog"
      open={open}
      // sx={style}
      // sx={{
      //   '& .MuiDialog-paper': {
      //     // width: '560px',
      //     // height: '264px',
      //     // borderRadius: '16px',
      //     // backgroundColor: '#FCFCFC',
      //   },
      // }}
    >
      <DialogTitle>Manage Cookie Preferences</DialogTitle>
      <DialogContent>
        The LDT Toolbox uses only essential cookies necessary for its proper functioning. These
        cookies cannot be disabled, as they ensure security, accessibility, and core features.
        <br />
        By continuing to use the application, you accept the use of essential cookies.
      </DialogContent>
      <DialogActions>
        <Button variant="text" sx={denniedCookiesButtonStyle}>Exit Application</Button>
        <Button variant="contained" sx={acceptCookiesButtonStyle}>
          Accept and continue
        </Button>
      </DialogActions>
    </Dialog>
  );
};

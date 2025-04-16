import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { getLoginUrl } from '../services/auth.service';

interface SessionExpiredDialogProps {
    open: boolean;
}

export const SessionExpiredDialog: React.FC<SessionExpiredDialogProps> = ({ open }) => {
    
    const handleLoginRedirect = async () => {
        window.location.href = await getLoginUrl();
    }

    return (
        <Dialog open={open} sx={style}>
            <DialogTitle sx={dialogTitleStyle}>Your session expired</DialogTitle>
            <DialogContent sx={dialogContentStyle}>
                Your session has expired due to inactivity. <br/>
                Please login again to continue using the app.
            </DialogContent>
            <DialogActions sx={dialogActionsStyle}>
                <Button sx={actionButtonStyle} onClick={handleLoginRedirect}>Login again</Button>
            </DialogActions>
        </Dialog>

    )
}

const style = {
    '& .MuiDialog-paper': {
      width: '400px',
      height: '204px',
      backgroundColor: '##FCFCFC',
      borderRadius: '16px',
      padding: '0px',
      margin: '0px',
    },
};

const dialogActionsStyle = {
    height: '88px',
    padding: '0px 24px',
}

const dialogContentStyle = {
    height: '40px',
    padding: '0px',
    paddingRight: '24px',
    paddingLeft: '24px',
    fontSize:'14px',
    fontWeight: '400',
    lineHeight: '20px',
    letterSpacing: '0.25px',
}

const dialogTitleStyle = {
    padding: '0px',
    marginBottom: '16px',
    paddingTop: '24px',
    paddingRight: '24px',
    paddingLeft: '24px',
    fontSize: '20px',
    fontWeight: '700',
    lineHeight: '28px',
    letterSpacing: '0.55px',
}

const actionButtonStyle = {
    textTransform: 'none',
  borderRadius: '8px',
  width: '129px',
  height: '40px',
  backgroundColor: '#004494',
  fontSize: '14px',
  fontWeight: '700',
  lineHeight: '20px',
  letterSpacing: '0.1px',
  color: '#FFFFFF',
}
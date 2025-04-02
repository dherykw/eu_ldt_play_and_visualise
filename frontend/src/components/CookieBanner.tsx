import { Dialog, DialogTitle } from '@mui/material';

export const CookieBanner = () => {
  const open: boolean = true; // This should be a state variable to control the dialog visibility
  return (
    <Dialog
      open={open}
      sx={{
        '& .MuiDialog-paper': {
          width: '560px', 
          height: '432px', 
          borderRadius: '16px',
          backgroundColor: '#FCFCFC', 
        },
      }}
    >
      <DialogTitle>Manage Cookie Preferences</DialogTitle>
    </Dialog>
  );
};

import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import Button from '@mui/material/Button';
import { ReactNode } from 'react';
import './PVDialog.scss';

export interface ButtonConfig {
  text: string;
  onClick: () => void;
  variant?: 'text' | 'outlined' | 'contained';
  autoFocus?: boolean;
}

interface Props {
  open: boolean;
  title: string;
  content: ReactNode;
  buttons: ButtonConfig[];
  width?: string | number;
  height?: string | number;
}

const PVDialog = function pvDialog({ open, title, content, buttons, width, height }: Props) {
  const allButtons = [...buttons];

  return (
    <Dialog
      open={open}
      aria-labelledby="responsive-dialog-title"
      sx={{
        '& .MuiDialog-paper': {
          width,
          height,
        },
      }}
    >
      <DialogTitle id="responsive-dialog-title">{title}</DialogTitle>
      <DialogContent>
        <DialogContentText>{content}</DialogContentText>
      </DialogContent>
      <DialogActions>
        {allButtons.map((button) => (
          <Button
            key={button.text}
            onClick={button.onClick}
            variant={
              (button.variant ? button.variant : 'text') as 'text' | 'outlined' | 'contained'
            }
            autoFocus={button.autoFocus}
          >
            {button.text}
          </Button>
        ))}
      </DialogActions>
    </Dialog>
  );
};

PVDialog.defaultProps = {
  width: 'auto',
  height: 'auto',
};

export default PVDialog;

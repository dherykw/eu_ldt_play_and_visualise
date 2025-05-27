import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import Button from '@mui/material/Button';

interface ButtonConfig {
  text: string;
  onClick: () => void;
  variant?: 'text' | 'outlined' | 'contained';
  autoFocus?: boolean;
}

interface Props {
  open: boolean;
  title: string;
  content: string;
  buttons: ButtonConfig[];
}

const PVDialog = function pvDialog({ open, title, content, buttons }: Props) {
  const allButtons = [...buttons];

  return (
    <Dialog open={open} aria-labelledby="responsive-dialog-title">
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

PVDialog.defaultProps = {};

export default PVDialog;

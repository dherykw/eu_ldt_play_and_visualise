import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Box,
} from '@mui/material';
import Button from '@mui/material/Button';
import { ReactNode } from 'react';
import './PVDialog.scss';

export interface ButtonConfig {
  text: string;
  onClick?: () => void;
  variant?: 'text' | 'outlined' | 'contained';
  autoFocus?: boolean;
  type?: 'submit' | 'button' | 'reset';
  form?: string;
}

interface Props {
  readonly open: boolean;
  readonly title: string;
  readonly content: ReactNode;
  readonly buttons: ButtonConfig[];
  readonly width?: string | number;
  readonly height?: string | number;
  readonly dialogIcon?: ReactNode;
}

const PVDialog = function pvDialog({
  open,
  title,
  content,
  buttons,
  width,
  height,
  dialogIcon,
}: Props) {
  // eslint-disable-next-line operator-linebreak
  const contentNode =
    typeof content === 'string' ? <DialogContentText>{content}</DialogContentText> : content;

  return (
    <Dialog
      open={open}
      aria-labelledby="responsive-dialog-title"
      sx={{ '& .MuiDialog-paper': { width, height } }}
    >
      <DialogTitle id="responsive-dialog-title">
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {dialogIcon}
          {title}
        </Box>
      </DialogTitle>
      <DialogContent>{contentNode}</DialogContent>
      <DialogActions>
        {buttons.map((button) => (
          <Button
            key={button.text}
            onClick={button.onClick}
            variant={button.variant ?? 'text'}
            autoFocus={button.autoFocus}
            type={button.type ?? 'button'}
            form={button.form}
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
  dialogIcon: null,
};

export default PVDialog;

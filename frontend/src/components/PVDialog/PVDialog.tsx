import {
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import { ReactNode } from 'react';
import PVButton, { PVButtonProps } from '../PVButton/PVButton';
import './PVDialog.scss';

export interface ButtonConfig {
  text: string;
  onClick: () => void;
  variants: PVButtonProps['variants'];
  autoFocus?: boolean;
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
      <DialogTitle id="responsive-dialog-title">
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {dialogIcon}
          {title}
        </Box>
      </DialogTitle>
      <DialogContent>
        <DialogContentText>{content}</DialogContentText>
      </DialogContent>
      <DialogActions>
        {allButtons.map((button) => (
          <PVButton
            key={button.text}
            onClick={button.onClick}
            data-testid="no-records-action"
            variants={button.variants}
          >
            {button.text}
          </PVButton>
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

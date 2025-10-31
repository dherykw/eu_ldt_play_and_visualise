// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { ReactNode } from 'react';
import getComponentStyles from '../../theme/getComponentStyles';
import PVButton, { PVButtonProps } from '../PVButton/PVButton';

export interface ButtonConfig {
  text: string;
  onClick?: () => void;
  variants: PVButtonProps['variants'];
  autoFocus?: boolean;
  type?: 'submit' | 'button' | 'reset';
  form?: string;
  modifiers?: PVButtonProps['modifiers'];
}

export interface PVDialogProps {
  variants: {
    scope?: 'cookies' | 'logout' | 'sessionExpired' | 'confirm' | 'export';
  };
}

interface Props {
  readonly open: boolean;
  readonly title: string;
  readonly content: ReactNode;
  readonly buttons: ButtonConfig[];
  readonly dialogIcon?: ReactNode;
  readonly variants: PVDialogProps['variants'];
}

function PVDialog({ open, title, content, buttons, dialogIcon, variants }: Props) {
  const allButtons = [...buttons];

  const theme = useTheme();

  const dialogStyles = getComponentStyles(theme, 'PVDialog', {
    ...variants,
  });

  return (
    <Dialog open={open} sx={dialogStyles} aria-labelledby="responsive-dialog-title">
      <DialogTitle id="responsive-dialog-title">
        {dialogIcon}
        {title}
      </DialogTitle>
      <DialogContent>
        <DialogContentText component="div">{content}</DialogContentText>
      </DialogContent>
      <DialogActions>
        {allButtons.map((button) => (
          <PVButton
            key={button.text}
            onClick={button.onClick}
            data-testid="no-records-action"
            variants={button.variants}
            type={button.type}
            form={button.form}
            modifiers={button.modifiers}
          >
            {button.text}
          </PVButton>
        ))}
      </DialogActions>
    </Dialog>
  );
}

PVDialog.defaultProps = {
  dialogIcon: null,
};

export default PVDialog;

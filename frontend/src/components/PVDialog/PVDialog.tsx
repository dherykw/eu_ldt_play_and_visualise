// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import CloseIcon from '@mui/icons-material/Close';
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  SxProps,
  Theme,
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
    scope?:
      | 'cookies'
      | 'logout'
      | 'sessionExpired'
      | 'confirm'
      | 'export'
      | 'exportMapPlot'
      | 'exportMap'
      | 'summary'
      | 'compactSummary'
      | 'confirmExpanded';
  };
}

interface Props {
  readonly open: boolean;
  readonly title: string;
  readonly content: ReactNode;
  readonly buttons: ButtonConfig[];
  readonly dialogIcon?: ReactNode;
  readonly variants: PVDialogProps['variants'];
  readonly onClose: () => void;
  readonly 'data-testid'?: string;
  readonly sx?: SxProps<Theme>;
}

function PVDialog({
  open,
  title,
  content,
  buttons,
  dialogIcon,
  variants,
  onClose,
  'data-testid': dataTestId,
  sx,
}: Props) {
  const allButtons = [...buttons];

  const theme = useTheme();

  const dialogStyles = getComponentStyles(theme, 'PVDialog', {
    ...variants,
  });

  return (
    <Dialog
      open={open}
      sx={{ ...dialogStyles, ...sx }}
      aria-labelledby="responsive-dialog-title"
      data-testid={dataTestId}
      disableRestoreFocus
      keepMounted={false}
    >
      <DialogTitle id="responsive-dialog-title">
        {dialogIcon}
        {title}
        {onClose && (
          <IconButton
            aria-label="close"
            onClick={onClose}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
              color: (theme) => theme.palette.grey[500],
            }}
          >
            <CloseIcon />
          </IconButton>
        )}
      </DialogTitle>
      <DialogContent>
        <DialogContentText component="div">{content}</DialogContentText>
      </DialogContent>
      {allButtons.length > 0 && (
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
      )}
    </Dialog>
  );
}

PVDialog.defaultProps = {
  dialogIcon: null,
};

export default PVDialog;

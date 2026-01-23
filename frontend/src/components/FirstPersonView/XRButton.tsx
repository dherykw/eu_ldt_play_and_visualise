// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Button } from '@mui/material';

export interface XRButtonProps {
  readonly onClick: () => void;
  readonly sessionMode: 'immersive-vr' | 'immersive-ar';
}

const XR_MODE_ICON: Record<XRButtonProps['sessionMode'], string> = {
  'immersive-vr': '👓',
  'immersive-ar': '📱',
};

export function XRButton({ onClick, sessionMode }: XRButtonProps): React.ReactElement {
  return (
    <Button
      type="button"
      onClick={onClick}
      disableRipple
      sx={{
        position: 'absolute',
        bottom: 20,
        right: 20,
        zIndex: 1000,
        minWidth: 'auto',
        padding: '12px 16px',
        fontSize: '56px',
        backgroundColor: 'transparent',
        '&:hover': {
          backgroundColor: 'transparent',
        },
        '&:active': {
          backgroundColor: 'transparent',
        },
        '&:focus': {
          backgroundColor: 'transparent',
          outline: 'none',
        },
      }}
    >
      {XR_MODE_ICON[sessionMode]}
    </Button>
  );
}

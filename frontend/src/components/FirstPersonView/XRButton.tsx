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

const XR_MODE_ICON: Record<XRButtonProps['sessionMode'], { src: string; alt: string }> = {
  'immersive-vr': {
    src: `${import.meta.env.BASE_URL}xr/icons/vr-icon.svg`,
    alt: 'VR',
  },
  'immersive-ar': {
    src: `${import.meta.env.BASE_URL}xr/icons/ar-icon.svg`,
    alt: 'AR',
  },
};

export function XRButton({ onClick, sessionMode }: XRButtonProps): React.ReactElement {
  const icon = XR_MODE_ICON[sessionMode];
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
        padding: '10px',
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
      <img src={icon.src} alt={icon.alt} width={56} height={56} />
    </Button>
  );
}

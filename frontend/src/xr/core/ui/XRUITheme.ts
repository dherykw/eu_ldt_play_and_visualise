// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import { Color3 } from '@babylonjs/core';

export interface ColorState {
  diffuse: Color3;
  emissive: Color3;
}

export interface ButtonTheme {
  normal: ColorState;
  hover: ColorState;
  active: ColorState;
}

export interface XRUIThemeConfig {
  colors: {
    button: ButtonTheme;
  };
  sizes: {
    button: number;
    spacing: number;
    thickness: number;
  };
  timing: {
    clickFeedback: number;
  };
}

export const XRUITheme: XRUIThemeConfig = {
  colors: {
    button: {
      normal: {
        diffuse: new Color3(0, 0.8, 0),
        emissive: new Color3(0, 0.5, 0),
      },
      hover: {
        diffuse: new Color3(0.2, 1, 0.2),
        emissive: new Color3(0, 1, 0),
      },
      active: {
        diffuse: new Color3(1, 1, 0),
        emissive: new Color3(1, 1, 0),
      },
    },
  },
  sizes: {
    button: 0.06,
    spacing: 0.04,
    thickness: 0.02,
  },
  timing: {
    clickFeedback: 150,
  },
};

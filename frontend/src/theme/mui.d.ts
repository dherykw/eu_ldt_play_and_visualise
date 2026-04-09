// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import '@mui/material/Button';
import '@mui/material/styles';
import '@mui/material/Typography';

interface AppTheme {
  app?: Record<string, unknown>;
}

declare module '@mui/material/styles' {
  interface TypographyVariants {
    // Headlines
    h1: React.CSSProperties;
    h2: React.CSSProperties;
    h3: React.CSSProperties;
    h4: React.CSSProperties;
    h5: React.CSSProperties;

    // Titles
    title1: React.CSSProperties;
    title2: React.CSSProperties;
    titleMedium: React.CSSProperties;
    title4: React.CSSProperties;
    title5: React.CSSProperties;

    // Bodies
    bodyMedium: React.CSSProperties;
    bodyMediumBold: React.CSSProperties;
    bodySmall: React.CSSProperties;

    // Labels
    labelMedium: React.CSSProperties;
    labelLarge: React.CSSProperties;

    // Buttons
    buttonBold: React.CSSProperties;
  }

  interface TypeBackground {
    body: string;
  }

  interface TypePrimary {
    hola: string;
  }

  interface PaletteColorOptions {
    light?: string;
  }

  interface Palette {
    grey: {
      light: string;
    };
  }

  interface PaletteOptions {
    grey?: {
      light?: string;
    };
  }

  interface Theme extends AppTheme {}
  interface ThemeOptions extends AppTheme {}

  interface TypographyVariantsOptions extends Partial<TypographyVariants> {}
}

declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides {
    // Headlines
    h1: true;
    h2: true;
    h3: true;
    h4: true;
    h5: true;

    // Titles
    title1: true;
    title2: true;
    title3: true;
    title4: true;
    title5: true;

    // Bodies
    body1: true;
    body2: true;
    body3: true;
    body4: true;
    body5: true;

    // Labels
    label1: true;
    label2: true;
    label3: true;
    label4: true;
    label5: true;

    // Buttons
    button1: true;
    button2: true;
    button3: true;
    button4: true;
    button5: true;
  }
}

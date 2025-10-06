import '@mui/material/Button';
import '@mui/material/styles';
import '@mui/material/Typography';

interface AppTheme {
  app?: {
    // PVButton?: {
    //   base?: React.CSSProperties;
    //   variants?: Record<'tools', React.CSSProperties>;
    //   modifiers?: Record<'highlighted' | 'small', React.CSSProperties>;
    // };
  };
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
    title3: React.CSSProperties;
    title4: React.CSSProperties;
    title5: React.CSSProperties;

    // Bodies
    body1: React.CSSProperties;
    body2: React.CSSProperties;
    body3: React.CSSProperties;
    body4: React.CSSProperties;
    body5: React.CSSProperties;

    // Labels
    label1: React.CSSProperties;
    label2: React.CSSProperties;
    label3: React.CSSProperties;
    label4: React.CSSProperties;
    label5: React.CSSProperties;

    // Buttons
    button1: React.CSSProperties;
    button2: React.CSSProperties;
    button3: React.CSSProperties;
    button4: React.CSSProperties;
    button5: React.CSSProperties;
  }

  interface TypeBackground {
    body: string;
  }

  interface TypePrimary {
    hola: string;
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

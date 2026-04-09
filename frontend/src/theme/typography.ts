// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
const headlineVariants = {
  h1: {
    // X-Large
    fontSize: '40px',
    fontWeight: 700,
    lineHeight: '48px',
    letterSpacing: '-0.05px',
  },
  h2: {
    // Large
    fontSize: '32px',
    fontWeight: 700,
    lineHeight: '40px',
    letterSpacing: '0',
  },
  h3: {
    // Medium
    fontSize: '28px',
    fontWeight: 700,
    lineHeight: '36px',
    letterSpacing: '0',
  },
  h4: {
    // Small
    fontSize: '24px',
    fontWeight: 700,
    lineHeight: '32px',
    letterSpacing: '0',
    color: '#2C3235',
  },
  h5: {
    // X-Small
    fontSize: '20px',
    fontWeight: 700,
    lineHeight: '28px',
    letterSpacing: '0',
  },
};

const titleVariants = {
  title1: {
    // X-Large
    fontSize: '26px',
    fontWeight: 600,
    lineHeight: '34px',
    letterSpacing: '0',
  },
  title2: {
    // Large
    fontSize: '22px',
    fontWeight: 600,
    lineHeight: '28px',
    letterSpacing: '0.05px',
  },
  titleMedium: {
    // Medium
    fontSize: '16px',
    fontWeight: 600,
    lineHeight: '24px',
    letterSpacing: '0.15px',
  },
  title4: {
    // Small
    fontSize: '14px',
    fontWeight: 600,
    lineHeight: '20px',
    letterSpacing: '0.1px',
    color: '#3C4245',
  },
  title5: {
    // X-Small
    fontSize: '12px',
    fontWeight: 600,
    lineHeight: '16px',
    letterSpacing: '0.2px',
  },
};

const bodyVariants = {
  bodyMedium: {
    fontSize: '14px',
    fontWeight: 400,
    lineHeight: '20px',
    letterSpacing: '0.25px',
  },
  bodyMediumBold: {
    fontSize: '14px',
    fontWeight: 700,
    lineHeight: '20px',
    letterSpacing: '0.25px',
  },
  bodySmall: {
    fontSize: '12px',
    fontWeight: 400,
    lineHeight: '16px',
    letterSpacing: '0.4px',
  },
};

const labelVariants = {
  labelMedium: {
    fontSize: '12px',
    fontWeight: 600,
    lineHeight: '16px',
    letterSpacing: '0.5px',
  },
  labelLarge: {
    fontSize: '14px',
    fontWeight: 600,
    lineHeight: '20px',
    letterSpacing: '0.1px',
    color: '#1D1B20',
  },
};

const buttonVariants = {
  buttonBold: {
    fontSize: '14px',
    fontWeight: 700,
    lineHeight: '20px',
    letterSpacing: '0.1px',
    textTransform: 'none' as const,
  },
};

const typography = {
  fontFamily: "'Open Sans', sans-serif",
  ...headlineVariants,
  ...titleVariants,
  ...bodyVariants,
  ...labelVariants,
  ...buttonVariants,
};

export default typography;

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
  title3: {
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
  body1: {
    // X-Large
    fontSize: '18px',
    fontWeight: 400,
    lineHeight: '26px',
    letterSpacing: '0.5px',
  },
  body2: {
    // Large
    fontSize: '16px',
    fontWeight: 400,
    lineHeight: '24px',
    letterSpacing: '0.5px',
  },
  body3: {
    // Medium
    fontSize: '14px',
    fontWeight: 400,
    lineHeight: '20px',
    letterSpacing: '0.25px',
  },
  body4: {
    // Small
    fontSize: '12px',
    fontWeight: 400,
    lineHeight: '16px',
    letterSpacing: '0.4px',
  },
  body5: {
    // X-Small
    fontSize: '10px',
    fontWeight: 400,
    lineHeight: '14px',
    letterSpacing: '0.4px',
  },
};

const labelVariants = {
  label1: {
    // X-Large
    fontSize: '16px',
    fontWeight: 500,
    lineHeight: '24px',
    letterSpacing: '0.15px',
  },
  label2: {
    // Large
    fontSize: '14px',
    fontWeight: 500,
    lineHeight: '20px',
    letterSpacing: '0.1px',
  },
  label3: {
    // Medium
    fontSize: '12px',
    fontWeight: 500,
    lineHeight: '16px',
    letterSpacing: '0.5px',
  },
  label4: {
    // Small
    fontSize: '11px',
    fontWeight: 500,
    lineHeight: '16px',
    letterSpacing: '0.5px',
  },
  label5: {
    // X-Small
    fontSize: '10px',
    fontWeight: 500,
    lineHeight: '14px',
    letterSpacing: '0.4px',
  },
};

const buttonVariants = {
  button1: {
    // X-Large
    fontSize: '16px',
    fontWeight: 500,
    lineHeight: '24px',
    letterSpacing: '0.15px',
  },
  button2: {
    // Large
    fontSize: '14px',
    fontWeight: 700,
    lineHeight: '20px',
    letterSpacing: '0.1px',
    textTransform: 'capitalize' as const,
  },
  button3: {
    // Medium
    fontSize: '12px',
    fontWeight: 500,
    lineHeight: '16px',
    letterSpacing: '0.5px',
  },
  button4: {
    // Small
    fontSize: '11px',
    fontWeight: 500,
    lineHeight: '16px',
    letterSpacing: '0.5px',
  },
  button5: {
    // X-Small
    fontSize: '10px',
    fontWeight: 500,
    lineHeight: '14px',
    letterSpacing: '0.4px',
  },
};

const typography = {
  fontFamily: "'Roboto', sans-serif",
  ...headlineVariants,
  ...titleVariants,
  ...bodyVariants,
  ...labelVariants,
  ...buttonVariants,
};

export default typography;

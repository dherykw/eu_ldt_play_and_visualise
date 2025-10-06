import { createTheme } from '@mui/material/styles';
import getComponentStyles from '../../../src/theme/getComponentStyles';

describe('getComponentStyles', () => {
  const mockTestComponentTheme = {
    base: {
      display: 'inline-flex',
      alignItems: 'center',
      padding: '8px 16px',
      borderRadius: '4px',
      fontWeight: 'normal',
      fontSize: '14px',
    },
    variants: {
      primary: {
        backgroundColor: '#1976d2',
        color: '#ffffff',
      },
      secondary: {
        backgroundColor: '#dc004e',
        color: '#ffffff',
      },
      small: {
        padding: '4px 8px',
        fontSize: '12px',
      },
      large: {
        padding: '12px 24px',
        fontSize: '16px',
      },
    },
    modifiers: {
      highlighted: {
        textTransform: 'uppercase',
        boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
      },
      disabled: {
        opacity: 0.5,
        cursor: 'not-allowed',
      },
    },
  };

  const mockTheme = createTheme({
    app: {
      TestComponent: mockTestComponentTheme,
    },
  });

  it('should return an empty object if componentTheme is not found', () => {
    const result = getComponentStyles(mockTheme, 'NonExistentComponent', {});
    expect(result).toEqual({});
  });

  it('should ignore irrelevant props and return only base styles', () => {
    const expectedStyles = {
      alignItems: 'center',
      borderRadius: '4px',
      display: 'inline-flex',
      fontSize: '14px',
      fontWeight: 'normal',
      padding: '8px 16px',
    };

    const result = getComponentStyles(mockTheme, 'TestComponent', {
      irrelevant: 'prop',
      another: 123,
    });
    expect(result).toEqual(expectedStyles);
  });

  it('should handle componentTheme with empty base, variants, and modifiers', () => {
    const emptyComponentTheme = {
      base: {},
      variants: {
        primary: {},
        secondary: {},
        small: {},
        large: {},
      },
      modifiers: {
        highlighted: {},
        disabled: {},
      },
    };
    const themeWithEmptyComponent = createTheme({
      app: {
        TestComponent: emptyComponentTheme,
      },
    });
    const result = getComponentStyles(themeWithEmptyComponent, 'TestComponent', {});
    expect(result).toEqual({});
  });

  it('should handle componentTheme with only base styles defined', () => {
    const baseOnlyComponentTheme = {
      base: {
        color: 'blue',
      },
      variants: {
        primary: {},
        secondary: {},
        small: {},
        large: {},
      },
      modifiers: {
        highlighted: {},
        disabled: {},
      },
    };
    const themeWithBaseOnlyComponent = createTheme({
      app: {
        TestComponent: baseOnlyComponentTheme,
      },
    });
    const result = getComponentStyles(themeWithBaseOnlyComponent, 'TestComponent', {});
    expect(result).toEqual({ color: 'blue' });
  });

  it('should handle componentTheme with only variants defined', () => {
    const variantsOnlyComponentTheme = {
      base: {},
      variants: {
        primary: { color: 'blue' },
        secondary: {},
        small: {},
        large: {},
      },
      modifiers: {
        highlighted: {},
        disabled: {},
      },
    };
    const themeWithVariantsOnlyComponent = createTheme({
      app: {
        TestComponent: variantsOnlyComponentTheme,
      },
    });
    const result = getComponentStyles(themeWithVariantsOnlyComponent, 'TestComponent', {
      type: 'primary',
    });
    expect(result).toEqual({ color: 'blue' });
  });

  it('should handle componentTheme with only modifiers defined', () => {
    const modifiersOnlyComponentTheme = {
      base: {},
      variants: {
        primary: {},
        secondary: {},
        small: {},
        large: {},
      },
      modifiers: {
        highlighted: { fontWeight: 'bold' },
        disabled: {},
      },
    };
    const themeWithModifiersOnlyComponent = createTheme({
      app: {
        TestComponent: modifiersOnlyComponentTheme,
      },
    });
    const result = getComponentStyles(themeWithModifiersOnlyComponent, 'TestComponent', {
      highlighted: true,
    });
    expect(result).toEqual({ fontWeight: 'bold' });
  });

  it('should combine base styles with variant styles', () => {
    const result = getComponentStyles(mockTheme, 'TestComponent', {
      type: 'primary',
    });

    const expectedStyles = {
      // Base styles
      alignItems: 'center',
      borderRadius: '4px',
      display: 'inline-flex',
      fontSize: '14px',
      fontWeight: 'normal',
      padding: '8px 16px',
      // Variant styles
      backgroundColor: '#1976d2',
      color: '#ffffff',
    };

    expect(result).toEqual(expectedStyles);
  });

  it('should combine base, variant, and modifier styles', () => {
    const result = getComponentStyles(mockTheme, 'TestComponent', {
      type: 'secondary',
      highlighted: true,
    });

    const expectedStyles = {
      // Base styles
      alignItems: 'center',
      borderRadius: '4px',
      display: 'inline-flex',
      fontSize: '14px',
      fontWeight: 'normal',
      padding: '8px 16px',
      // Variant styles
      backgroundColor: '#dc004e',
      color: '#ffffff',
      // Modifier styles
      textTransform: 'uppercase',
      boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
    };

    expect(result).toEqual(expectedStyles);
  });

  it('should handle multiple variants and modifiers', () => {
    const result = getComponentStyles(mockTheme, 'TestComponent', {
      type: 'primary',
      size: 'small',
      disabled: true,
    });

    const expectedStyles = {
      // Base styles
      alignItems: 'center',
      borderRadius: '4px',
      display: 'inline-flex',
      fontSize: '12px', // overridden by small variant
      fontWeight: 'normal',
      padding: '4px 8px', // overridden by small variant
      // Primary variant styles
      backgroundColor: '#1976d2',
      color: '#ffffff',
      // Disabled modifier styles
      opacity: 0.5,
      cursor: 'not-allowed',
    };

    expect(result).toEqual(expectedStyles);
  });
});

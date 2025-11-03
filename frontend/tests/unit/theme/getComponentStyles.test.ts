// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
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

  describe('Deep merge for pseudo-selectors', () => {
    const pseudoSelectorTheme = {
      base: {
        color: 'blue',
        '&:hover': {
          backgroundColor: 'lightblue',
          opacity: 0.8,
        },
        '&.Mui-disabled': {
          opacity: 0.3,
        },
      },
      variants: {
        primary: {
          backgroundColor: 'red',
          '&:hover': {
            backgroundColor: 'darkred',
            transform: 'scale(1.05)',
          },
        },
      },
      modifiers: {
        selected: {
          backgroundColor: 'yellow',
          '&:hover': {
            backgroundColor: 'orange',
            border: '2px solid black',
          },
        },
      },
    };

    const themeWithPseudoSelectors = createTheme({
      app: {
        TestComponent: pseudoSelectorTheme,
      },
    });

    it('should merge pseudo-selectors from base and variants', () => {
      const result = getComponentStyles(themeWithPseudoSelectors, 'TestComponent', {
        type: 'primary',
      });

      expect(result).toEqual({
        color: 'blue',
        backgroundColor: 'red',
        '&:hover': {
          backgroundColor: 'darkred', // from variant
          opacity: 0.8, // from base (merged)
          transform: 'scale(1.05)', // from variant
        },
        '&.Mui-disabled': {
          opacity: 0.3, // from base (preserved)
        },
      });
    });

    it('should merge pseudo-selectors from base, variants, and modifiers', () => {
      const result = getComponentStyles(themeWithPseudoSelectors, 'TestComponent', {
        type: 'primary',
        selected: true,
      });

      expect(result).toEqual({
        color: 'blue',
        backgroundColor: 'yellow', // from modifier
        '&:hover': {
          backgroundColor: 'orange', // from modifier
          opacity: 0.8, // from base (merged)
          transform: 'scale(1.05)', // from variant (merged)
          border: '2px solid black', // from modifier
        },
        '&.Mui-disabled': {
          opacity: 0.3, // from base (preserved)
        },
      });
    });

    it('should handle pseudo-selectors when only base styles exist', () => {
      const result = getComponentStyles(themeWithPseudoSelectors, 'TestComponent', {});

      expect(result).toEqual({
        color: 'blue',
        '&:hover': {
          backgroundColor: 'lightblue',
          opacity: 0.8,
        },
        '&.Mui-disabled': {
          opacity: 0.3,
        },
      });
    });

    it('should not merge non-pseudo-selector objects', () => {
      const complexTheme = {
        base: {
          color: 'blue',
          someObject: { a: 1, b: 2 },
        },
        variants: {
          primary: {
            someObject: { c: 3, d: 4 },
          },
        },
        modifiers: {},
      };

      const themeWithComplexObjects = createTheme({
        app: {
          TestComponent: complexTheme,
        },
      });

      const result = getComponentStyles(themeWithComplexObjects, 'TestComponent', {
        type: 'primary',
      });

      expect(result).toEqual({
        color: 'blue',
        someObject: { c: 3, d: 4 }, // Completely replaced, not merged
      });
    });
  });
});

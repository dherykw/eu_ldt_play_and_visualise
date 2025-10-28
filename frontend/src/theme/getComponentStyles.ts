import { CSSProperties, Theme } from '@mui/material/styles';

type ComponentProps = Record<string, unknown>;

type ComponentTheme = {
  base: CSSProperties;
  variants: Record<string, CSSProperties>;
  modifiers: Record<string, CSSProperties>;
};

const deepMergeStyles = (target: CSSProperties, source: CSSProperties): CSSProperties => {
  const result = { ...target };

  // eslint-disable-next-line prettier/prettier
  Object.keys(source).forEach((key) => { // NOSONARQ
    const sourceValue = source[key as keyof CSSProperties];
    const targetValue = result[key as keyof CSSProperties];

    const isPseudoSelector = key.startsWith('&');
    // eslint-disable-next-line prettier/prettier
    const isSourceObject = typeof sourceValue === 'object' && sourceValue !== null && !Array.isArray(sourceValue);
    // eslint-disable-next-line prettier/prettier
    const isTargetObject = typeof targetValue === 'object' && targetValue !== null && !Array.isArray(targetValue);

    if (isPseudoSelector && isSourceObject && isTargetObject) {
      result[key as keyof CSSProperties] = {
        ...targetValue,
        ...sourceValue,
      } as CSSProperties;
    } else {
      result[key as keyof CSSProperties] = sourceValue;
    }
  });

  return result;
};

const getComponentStyles = (
  theme: Theme,
  themeKey: string,
  props: ComponentProps,
): CSSProperties => {
  const componentTheme = (theme.app as Record<string, ComponentTheme>)?.[themeKey];

  if (!componentTheme) {
    return {};
  }

  let combinedStyles: CSSProperties = { ...componentTheme.base };

  const variantKeys = Object.keys(componentTheme.variants);

  // eslint-disable-next-line prettier/prettier
  Object.keys(props).forEach((key) => { // NOSONARQ
    const propValue = props[key];
    if (typeof propValue === 'string' && variantKeys.includes(propValue)) {
      const variantStyle = componentTheme.variants[propValue];
      combinedStyles = deepMergeStyles(combinedStyles, variantStyle);
    }
  });

  const modifierKeys = Object.keys(componentTheme.modifiers);
  // eslint-disable-next-line prettier/prettier
  modifierKeys.forEach((modifierKey) => { // NOSONARQ
    if (props[modifierKey]) {
      const modifierStyle = componentTheme.modifiers[modifierKey];
      combinedStyles = deepMergeStyles(combinedStyles, modifierStyle);
    }
  });

  return combinedStyles;
};

export default getComponentStyles;

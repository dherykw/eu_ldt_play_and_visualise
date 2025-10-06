import { CSSProperties, Theme } from '@mui/material/styles';

type ComponentProps = Record<string, unknown>;

type ComponentTheme = {
  base: CSSProperties;
  variants: Record<string, CSSProperties>;
  modifiers: Record<string, CSSProperties>;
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

  const combinedStyles: CSSProperties = { ...componentTheme.base };

  const variantKeys = Object.keys(componentTheme.variants);

  Object.keys(props).forEach((key) => {
    const propValue = props[key];
    if (typeof propValue === 'string' && variantKeys.includes(propValue)) {
      const variantStyle = componentTheme.variants[propValue];
      Object.assign(combinedStyles, variantStyle);
    }
  });

  const modifierKeys = Object.keys(componentTheme.modifiers);
  modifierKeys.forEach((modifierKey) => {
    if (props[modifierKey]) {
      const modifierStyle = componentTheme.modifiers[modifierKey];
      Object.assign(combinedStyles, modifierStyle);
    }
  });

  return combinedStyles;
};

export default getComponentStyles;

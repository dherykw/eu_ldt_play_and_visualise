// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Pablo Bruixola
 */
/* eslint-disable prettier/prettier */
import { Button, ButtonProps } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import getComponentStyles from '../../theme/getComponentStyles';

export interface PVButtonProps {
  variants: {
    type?: 'primary' | 'secondary' | 'tertiary';
    scope?:
    | 'tools'
    | 'crud'
    | 'openMap'
    | 'map'
    | 'mapCompare'
    | 'error'
    | 'dialog'
    | 'filter'
    | 'add'
    | 'export'
    | 'exportPlot'
    | 'mapAddLayersPlots'
    | 'summary';
  };
  modifiers?: {
    disabled?: boolean;
    selected?: boolean;
    exportPlotSelected?: boolean;
  };
}

interface PVButtonComponentProps {
  readonly children: React.ReactNode;
  readonly variants: PVButtonProps['variants'];
  readonly modifiers?: PVButtonProps['modifiers'];
  readonly onClick?: ButtonProps['onClick'];
  readonly ['data-testid']?: string;
  readonly ['aria-label']?: string;
  readonly type?: ButtonProps['type'];
  readonly form?: string;
  readonly startIcon?: React.ReactNode;
  readonly component?: React.ElementType;
}

const variantsMapper = (variants: PVButtonProps['variants']) => {
  const combinations: Record<string, 'contained' | 'outlined' | 'text'> = {
    'primary-tools': 'outlined',
    'primary-crud': 'contained',
    'secondary-crud': 'outlined',
    'primary-openMap': 'text',
    'primary-map': 'text',
    'primary-mapAddLayersPlots': 'text',
    'primary-mapCompare': 'text',
    'primary-filter': 'text',
    'primary-dialog': 'contained',
    'secondary-dialog': 'outlined',
    'primary-add': 'text',
    'primary-export': 'contained',
    'secondary-export': 'outlined',
    'tertiary-export': 'text',
    'primary-exportPlot': 'text',
    'primary-summary': 'contained',
  };

  const combinationKey = `${variants.type}-${variants.scope}`;
  const finalVariantType = combinations[combinationKey] || 'contained';

  return {
    ...variants,
    type: finalVariantType,
  };
};
function PVButton({
  children,
  variants,
  modifiers,
  onClick,
  'data-testid': dataTestId,
  'aria-label': ariaLabel,
  type,
  form,
  startIcon,
  component,
}: PVButtonComponentProps) {
  const theme = useTheme();

  const finalVariants = variantsMapper(variants);

  const styles = getComponentStyles(theme, 'PVButton', {
    ...finalVariants,
    ...modifiers,
  });

  const finalStyles = startIcon
    ? {
        ...styles,
        '& .MuiButton-startIcon': {
          marginRight: 0,
        },
        '& .MuiButton-startIcon > *': {
          width: '18px',
          height: '18px',
        },
      }
    : styles;

  return (
    <Button
      sx={finalStyles}
      onClick={onClick}
      disabled={modifiers?.disabled}
      data-testid={dataTestId}
      aria-label={ariaLabel}
      type={type}
      form={form}
      startIcon={startIcon}
      // eslint-disable-next-line react/jsx-props-no-spreading
      {...(component ? { component } : {})}
    >
      {children}
    </Button>
  );
}

PVButton.defaultProps = {
  modifiers: {},
  onClick: undefined,
  'data-testid': undefined,
  'aria-label': undefined,
  type: undefined,
  startIcon: undefined,
  form: undefined,
  component: undefined,
};

export default PVButton;

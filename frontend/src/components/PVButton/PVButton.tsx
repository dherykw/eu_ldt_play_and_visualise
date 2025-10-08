import { Button, ButtonProps } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import getComponentStyles from '../../theme/getComponentStyles';

export interface PVButtonProps {
  variants: {
    type?: 'primary' | 'secondary' | 'tertiary';
    scope?: 'tools' | 'crud' | 'openMap' | 'map' | 'mapCompare' | 'error' | 'dialog';
  };
  modifiers?: {
    disabled?: boolean;
    selected?: boolean;
  };
}

// TO DO: remove disabled prop, and use modifiers.disabled to control disabled state
interface PVButtonComponentProps {
  readonly children: React.ReactNode;
  readonly variants: PVButtonProps['variants'];
  readonly modifiers?: PVButtonProps['modifiers'];
  readonly onClick?: ButtonProps['onClick'];
  readonly disabled?: boolean;
}

const variantsMapper = (variants: PVButtonProps['variants']) => {
  const combinations: Record<string, 'contained' | 'outlined' | 'text'> = {
    'primary-tools': 'outlined',
    'primary-crud': 'contained',
    'secondary-crud': 'outlined',
    'primary-openMap': 'text',
    'primary-map': 'text',
    'primary-mapCompare': 'text',
  };

  const combinationKey = `${variants.type}-${variants.scope}`;
  const finalVariantType = combinations[combinationKey] || 'contained';

  return {
    ...variants,
    type: finalVariantType,
  };
};
function PVButton({ children, variants, modifiers, onClick, disabled }: PVButtonComponentProps) {
  const theme = useTheme();

  const finalVariants = variantsMapper(variants);

  const styles = getComponentStyles(theme, 'PVButton', {
    ...finalVariants,
    ...modifiers,
  });

  return (
    <Button style={styles} onClick={onClick} disabled={disabled}>
      {children}
    </Button>
  );
}

PVButton.defaultProps = {
  modifiers: {},
  onClick: undefined,
  disabled: false,
};

export default PVButton;

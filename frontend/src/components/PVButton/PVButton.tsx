import { Button, ButtonProps } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import getComponentStyles from '../../theme/getComponentStyles';

export interface PVButtonProps {
  variants: {
    type?: 'primary' | 'secondary' | 'tertiary';
    scope?: 'tools' | 'crud' | 'openMap' | 'map' | 'mapCompare';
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

function PVButton({ children, variants, modifiers, onClick, disabled }: PVButtonComponentProps) {
  const theme = useTheme();
  const styles = getComponentStyles(theme, 'PVButton', { ...variants, ...modifiers });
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

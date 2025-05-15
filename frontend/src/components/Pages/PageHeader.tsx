// src/components/PageHeader.tsx
import type { ReactNode } from 'react';
import { Box, Typography, Button, IconButton, Stack, Tooltip } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import FilterListIcon from '@mui/icons-material/FilterList';

interface ActionButtonProps {
  label: string;
  onClick: () => void;
  variant?: 'text' | 'outlined' | 'contained';
  color?: 'inherit' | 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning';
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  disabled?: boolean;
}

interface PageHeaderProps {
  title: string;
  onToggleFilters?: () => void; // The filter button will be displayed if this prop is present
  actions?: ActionButtonProps[];
  sx?: SxProps<Theme>;
}

/**
 * PageHeader component. Displays a title on the left,
 * and an optional filter toggle button followed by action buttons on the right.
 */
export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  onToggleFilters,
  actions = [],
  sx,
}) => {
  return (
    <Box
      sx={{
       display: 'flex',
       alignItems: 'center',
       justifyContent: 'space-between', // Keeps the title on the left and the control group on the right
       py: 2, // Padding vertical
       mb: 3,  // Margen inferior
       ...sx,
      }}
    >
      {/* Left section: Title ONLY */}
      <Typography
        variant="h5"
        component="h1"
        sx={{ fontWeight: 'bold' }}
      >
        {title}
      </Typography>

      {/* Right section: Filter Button (if any) AND Action Buttons (if any) */}
      {(onToggleFilters || actions.length > 0) && (
        <Stack direction="row" spacing={1.5} alignItems="center">
          {/* Filter Toggle Button - Renders if onToggleFilters is provided */}
          {onToggleFilters && (
           <Tooltip title="Toggle Filters">
             <IconButton
               onClick={onToggleFilters}
               aria-label="toggle filters"
               size="medium"
               // If you need fine vertical adjustment for the icon, you can add sx here:
               // sx={{ mt: '1px' }}
             >
               <FilterListIcon />
             </IconButton>
           </Tooltip>
          )}

          {/* Action Buttons - Renders if actions array has items */}
          {actions.map((action, index) => (
           <Tooltip key={index} title={action.label}>
             <Button
               variant={action.variant || 'contained'}
               color={action.color || 'primary'}
               onClick={action.onClick}
               startIcon={action.startIcon}
               endIcon={action.endIcon}
               disabled={action.disabled || false}
             >
               {action.label}
             </Button>
           </Tooltip>
          ))}
        </Stack>
      )}
    </Box>
  );
};

export default PageHeader;
export type { ActionButtonProps, PageHeaderProps };
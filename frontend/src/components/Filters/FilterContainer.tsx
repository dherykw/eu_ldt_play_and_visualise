import React, { useEffect } from 'react';
import { Button, Stack } from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';

interface FilterContainerProps<TFilters extends object> {
  children: React.ReactNode;
  onRemoveAllFilters: () => void;
  currentFilterValues: TFilters; // Usa el tipo genérico
  onFiltersChange: (filters: TFilters) => void;
}

function FilterContainer<TFilters extends object>(props: FilterContainerProps<TFilters>) {
  const { children, onRemoveAllFilters, currentFilterValues, onFiltersChange } = props;

  useEffect(() => {
    onFiltersChange(currentFilterValues);
  }, [currentFilterValues]);

  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      alignItems={{ sm: 'center' }}
      width="100%"
      data-testid="filter-container"
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        alignItems={{ sm: 'center' }}
        sx={{ flexGrow: 1 }}
        data-testid="filter-container-children"
      >
        {children}
      </Stack>

      {onRemoveAllFilters && (
        <Button
          startIcon={<DeleteOutlineIcon />}
          color="primary"
          variant="text"
          onClick={onRemoveAllFilters}
          sx={{
            alignSelf: { xs: 'flex-start', sm: 'center' },
            textTransform: 'none',
            fontWeight: 'bold',
          }}
          data-testid="filter-container-remove-button"
        >
          Remove filter
        </Button>
      )}
    </Stack>
  );
}
export default FilterContainer;

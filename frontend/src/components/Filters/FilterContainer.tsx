// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { Stack } from '@mui/material';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { IFilter } from '../../config/interfaces';
import PVButton from '../PVButton/PVButton';

interface FilterContainerProps {
  readonly children: React.ReactNode;
  readonly onRemoveAllFilters: () => void;
  readonly currentFilterValues: IFilter[];
  readonly onFiltersChange: (filters: IFilter[]) => void;
}

function FilterContainer(props: FilterContainerProps) {
  const { children, onRemoveAllFilters, currentFilterValues, onFiltersChange } = props;

  const { t } = useTranslation();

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
        data-testid="filter-container-children"
      >
        {children}
      </Stack>

      {onRemoveAllFilters && (
        <PVButton
          onClick={onRemoveAllFilters}
          variants={{ type: 'primary', scope: 'filter' }}
          data-testid="filter-container-remove-button"
        >
          <DeleteOutlineIcon />
          {t('common.removeFilter')}
        </PVButton>
      )}
    </Stack>
  );
}
export default FilterContainer;

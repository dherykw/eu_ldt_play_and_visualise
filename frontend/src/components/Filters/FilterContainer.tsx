// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { Stack } from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { IFilter } from '../../config/interfaces';
import PVButton from '../PVButton/PVButton';

interface FilterContainerProps {
  readonly children: React.ReactNode;
  readonly onRemoveAllFilters: () => void;
  readonly currentFilterValues: IFilter[];
  readonly showClearButton?: boolean;
}

function FilterContainer(props: FilterContainerProps) {
  const { children, onRemoveAllFilters, currentFilterValues, showClearButton } = props;

  const { t } = useTranslation();

  const hasPanelFilters =
    showClearButton ?? currentFilterValues.some((filter) => filter.field !== 'name');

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

      {onRemoveAllFilters && hasPanelFilters && (
        <PVButton
          onClick={onRemoveAllFilters}
          variants={{ type: 'primary', scope: 'filter' }}
          data-testid="filter-container-remove-button"
        >
          {t('common.removeFilter')}
        </PVButton>
      )}
    </Stack>
  );
}
export default FilterContainer;

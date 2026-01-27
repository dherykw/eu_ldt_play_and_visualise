// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useCallback, useState } from 'react';
import { IFilter, IFilterOperator } from '../../config/interfaces';

interface FilterField {
  name: string;
  value: string;
  operator?: IFilterOperator;
}

interface UseFilterPanelOptions {
  currentFilters: IFilter[];
  onFiltersChange: (filters: IFilter[]) => void;
  searchFieldName?: string;
}

interface UseFilterPanelReturn {
  showFiltersPanel: boolean;
  handleToggleFiltersPanel: () => void;
  handleCloseFiltersPanel: () => void;

  handleSearchChange: (value: string) => void;

  handleApplyFilters: (fields: FilterField[]) => void;
  handleRemoveAllFilters: () => void;
  handleRemoveFilter: (fieldName: string) => void;

  getFilterValue: (fieldName: string) => string;
}

export function useFilterPanel({
  currentFilters,
  onFiltersChange,
  searchFieldName = 'name',
}: UseFilterPanelOptions): UseFilterPanelReturn {
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);

  const handleSearchChange = useCallback(
    (value: string): void => {
      const newFilters = currentFilters.filter((filter) => filter.field !== searchFieldName);
      if (value) {
        newFilters.push({ field: searchFieldName, op: IFilterOperator.LK, value });
      }
      onFiltersChange(newFilters);
    },
    [currentFilters, onFiltersChange, searchFieldName],
  );

  const handleToggleFiltersPanel = useCallback(() => {
    setShowFiltersPanel((prev) => !prev);
  }, []);

  const handleCloseFiltersPanel = useCallback(() => {
    setShowFiltersPanel(false);
  }, []);

  const handleApplyFilters = useCallback(
    (fields: FilterField[]) => {
      const fieldNames = new Set(fields.map((f) => f.name));
      const newFilters = currentFilters.filter((filter) => !fieldNames.has(filter.field));

      fields.forEach((field) => {
        if (field.value) {
          newFilters.push({
            field: field.name,
            op: field.operator ?? IFilterOperator.EQ,
            value: field.value,
          });
        }
      });

      onFiltersChange(newFilters);
      setShowFiltersPanel(false);
    },
    [currentFilters, onFiltersChange],
  );

  const handleRemoveAllFilters = useCallback((): void => {
    const nameFilterOnly = currentFilters.filter((filter) => filter.field === searchFieldName);
    onFiltersChange(nameFilterOnly);
  }, [onFiltersChange, currentFilters, searchFieldName]);

  const handleRemoveFilter = useCallback(
    (fieldName: string) => {
      const newFilters = currentFilters.filter((filter) => filter.field !== fieldName);
      onFiltersChange(newFilters);
    },
    [currentFilters, onFiltersChange],
  );

  const getFilterValue = useCallback(
    (fieldName: string): string => {
      const filter = currentFilters.find((f) => f.field === fieldName);
      return (filter?.value as string) || '';
    },
    [currentFilters],
  );

  return {
    showFiltersPanel,
    handleToggleFiltersPanel,
    handleCloseFiltersPanel,
    handleSearchChange,
    handleApplyFilters,
    handleRemoveAllFilters,
    handleRemoveFilter,
    getFilterValue,
  };
}

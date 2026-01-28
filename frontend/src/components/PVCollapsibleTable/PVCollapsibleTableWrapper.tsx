// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import React, { useMemo } from 'react';
import { DependencyResponse } from '../../types/dependencies.types';
import { formatDate } from '../../utils/dateUtils';
import { formatStringtoCamelCaseSingular } from '../../utils/formatString';
import { PVCollapsibleTable, type TableRow } from './PVCollapsibleTable';

interface PVCollapsibleTableWrapperProps {
  readonly dependencies: DependencyResponse | null;
}

const convertDependenciesToTableRows = (dependencies: DependencyResponse | null): TableRow[] => {
  const items: TableRow[] = [];

  const allowedChildren: Record<string, string[]> = {
    DataSource: ['DataLayers'],
    DataLayer: ['Maps', 'Plots'],
    DataLayers: ['Maps', 'Plots'],
    Maps: ['Reports'],
    Map: ['Reports', 'Municipalities', 'Plots', 'DataLayers'],
    Municipality: ['Maps'],
    Plot: ['DataLayer', 'Maps', 'Reports', 'Map'],
    Layer: ['Map'],
  };

  const processItem = (key: string, value: unknown, index?: number): TableRow | null => {
    if (typeof value !== 'object' || value === null) {
      return null;
    }

    const item = value as Record<string, unknown>;
    const id = (item.id as string) || `${key}-${index ?? 0}`;
    const name = (item.name as string) || key;
    const creationDate = formatDate((item.created_at as string) || '');
    const lastUpdated = formatDate((item.updated_at as string) || '');
    const actions = (item.actions as string) || '';
    const type = formatStringtoCamelCaseSingular(key);

    const children: TableRow[] = [];

    const allowedForThisKey = allowedChildren[key] || [];
    Object.entries(item).forEach(([nestedKey, nestedValue]) => {
      if (allowedForThisKey.includes(nestedKey)) {
        if (Array.isArray(nestedValue)) {
          nestedValue.forEach((nestedItem, index) => {
            if (typeof nestedItem === 'object' && nestedItem !== null) {
              const child = processItem(nestedKey, nestedItem, index);
              if (child) {
                children.push(child);
              }
            }
          });
        } else if (typeof nestedValue === 'object' && nestedValue !== null) {
          const child = processItem(nestedKey, nestedValue, 0);
          if (child) {
            children.push(child);
          }
        }
      }
    });

    return {
      id,
      name,
      type,
      creationDate,
      lastUpdated,
      actions,
      children: children.length > 0 ? children : undefined,
    };
  };

  if (dependencies) {
    Object.entries(dependencies).forEach(([key, value], index) => {
      if (typeof value === 'object' && value !== null) {
        const item = processItem(key, value, index);
        if (item) {
          items.push(item);
        }
      }
    });
  }

  return items;
};

export const PVCollapsibleTableWrapper = ({
  dependencies,
}: PVCollapsibleTableWrapperProps): React.ReactElement => {
  const tableData = useMemo(() => {
    return convertDependenciesToTableRows(dependencies);
  }, [dependencies]);

  return <PVCollapsibleTable data={tableData} />;
};

export default PVCollapsibleTableWrapper;

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Box } from '@mui/material';
import { Control } from 'react-hook-form';
import { PlotsFormData } from '../../../../models/plots.model';
import { getDateProperties, getNumericProperties } from '../../../../utils/filterNumericProperties';
import PropertyFieldPair from '../PropertyFieldPair';
import { DataItem } from '../shared';

interface Props {
  readonly control: Control<PlotsFormData>;
  readonly t: (key: string) => string;
  readonly properties: string[];
  readonly data?: DataItem[] | null;
}

export default function TimeSeriesDiagramForm({ control, t, properties, data }: Props) {
  const TRANSLATION_PREFIX = 'domains.plots';

  const dateProperties = getDateProperties(properties, data);
  const numericProperties = getNumericProperties(properties, data);

  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
      data-testid="time-series-diagram-form"
    >
      <PropertyFieldPair
        data-testid="property-field-pair"
        control={control}
        t={t}
        categoryOptions={dateProperties}
        valueOptions={numericProperties}
        translationPrefix={TRANSLATION_PREFIX}
        categoriesFieldName="configuration.categories"
        valuesFieldName="configuration.values"
      />
    </Box>
  );
}

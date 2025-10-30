// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Box } from '@mui/material';
import { Control } from 'react-hook-form';
import { PlotsFormData } from '../../../../models/plots.model';
import PropertyFieldPair from '../PropertyFieldPair';

interface Props {
  readonly control: Control<PlotsFormData>;
  readonly t: (key: string) => string;
  readonly properties: string[];
}

export default function TimeSeriesDiagramForm({ control, t, properties }: Props) {
  const TRANSLATION_PREFIX = 'domains.plots';

  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
      data-testid="time-series-diagram-form"
    >
      <PropertyFieldPair
        data-testid="property-field-pair"
        control={control}
        t={t}
        properties={properties}
        translationPrefix={TRANSLATION_PREFIX}
        categoriesFieldName="configuration.categories"
        valuesFieldName="configuration.values"
      />
    </Box>
  );
}

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, Typography } from '@mui/material';
import React from 'react';
import { Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import PVDataSelectLayers from '../../../../components/PVDataSelectLayers/PVDataSelectLayers';
import ReportsFormList from '../shared/ReportsFormList';
import { MapError } from '../../../../components/Maps/maps.interfaces';
import { ReportsFormData, LayerItem } from '../../../../models/reports.model';
import ReportsFormDetailsPlots from './ReportsFormDetailsPlots';

type PlotOption = LayerItem & { [key: string]: unknown };

interface ReportsFormPlotsProps {
  readonly control: Control<ReportsFormData>;
  readonly initialPlots: string[];
  readonly watchedPlots: string[];
  readonly availablePlots: LayerItem[];
  readonly selectedPlotItems: LayerItem[];
  readonly mapErrors: MapError[];
  readonly onSelectionChange: (selectedIds: (string | number)[]) => void;
  readonly onReorderPlots: (activeId: string, overId: string) => void;
  readonly onRemovePlot: (id: string) => void;
  readonly isReadOnly?: boolean;
}

function ReportsFormPlots({
  control,
  initialPlots,
  watchedPlots,
  availablePlots,
  selectedPlotItems,
  mapErrors,
  onSelectionChange,
  onReorderPlots,
  onRemovePlot,
  isReadOnly = false,
}: ReportsFormPlotsProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.reports';

  if (isReadOnly) {
    return <ReportsFormDetailsPlots selectedPlotItems={selectedPlotItems} />;
  }

  return (
    <Accordion className="accordion-style" defaultExpanded>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography>{t(`${TRANSLATION_PREFIX}.sections.plots`)}</Typography>
      </AccordionSummary>
      <Box sx={{ padding: '16px' }}>
        <PVDataSelectLayers
          name="plots"
          control={control}
          label={t(`${TRANSLATION_PREFIX}.fields.plots`)}
          placeholder={t(`${TRANSLATION_PREFIX}.placeholders.plots`)}
          DOMAIN="dataLayers"
          width="100%"
          defaultValue={initialPlots}
          onSelectionChange={onSelectionChange}
          selectedLayerIds={watchedPlots}
          options={availablePlots as PlotOption[]}
          rules={{
            required: t('common.required_field'),
            validate: (val) => (Array.isArray(val) && val.length > 0) || t('common.required_field'),
          }}
          disabled={isReadOnly}
        />
        {selectedPlotItems.length > 0 && (
          <ReportsFormList
            layers={selectedPlotItems}
            errors={mapErrors}
            onReorder={onReorderPlots}
            onRemove={onRemovePlot}
            type="plots"
          />
        )}
      </Box>
    </Accordion>
  );
}

export default ReportsFormPlots;

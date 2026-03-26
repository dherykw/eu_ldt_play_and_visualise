// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Box } from '@mui/material';
import { Control } from 'react-hook-form';
import { PlotsFormData } from '../../../models/plots.model';
import BarDiagramForm from './barDiagram/BarDiagramForm';
import HistogramForm from './histogram/HistogramForm';
import PieDiagramForm from './pieChart/PieDiagramForm';
import ScatterDiagramForm from './scatterPlot/ScatterDiagramForm';
import { DataItem, PlotType } from './shared';
import TimeSeriesDiagramForm from './timeSeries/TimesSeriesDiagramForm';

export default function renderPlotForm(
  plotTypeSelected: string,
  formControl: Control<PlotsFormData>,
  translate: (key: string) => string,
  availableProperties: string[],
  data: DataItem[] | null = null,
) {
  switch (plotTypeSelected) {
    case PlotType.BAR_DIAGRAM:
      return (
        <BarDiagramForm
          control={formControl}
          t={translate}
          properties={availableProperties}
          data={data}
        />
      );
    case PlotType.HISTOGRAM:
      return (
        <HistogramForm
          control={formControl}
          t={translate}
          properties={availableProperties}
          data={data}
        />
      );
    case PlotType.PIE_CHART:
      return (
        <PieDiagramForm
          control={formControl}
          t={translate}
          properties={availableProperties}
          data={data}
        />
      );
    case PlotType.SCATTERPLOT:
      return (
        <ScatterDiagramForm
          control={formControl}
          t={translate}
          properties={availableProperties}
          data={data}
        />
      );
    case PlotType.TIME_SERIES_PLOT:
      return (
        <TimeSeriesDiagramForm
          control={formControl}
          t={translate}
          properties={availableProperties}
          data={data}
        />
      );
    default:
      return <Box />;
  }
}

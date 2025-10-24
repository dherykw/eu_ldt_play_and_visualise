import { Box, Typography } from '@mui/material';
import { Control } from 'react-hook-form';
import { PlotsFormData } from '../../../models/plots.model';
import BarDiagramForm from './barDiagram/BarDiagramForm';
import HistogramForm from './histogram/HistogramForm';
import PieDiagramForm from './pieChart/PieDiagramForm';
import ScatterDiagramForm from './scatterPlot/ScatterDiagramForm';
import { PlotType } from './shared';
import TimeSeriesDiagramForm from './timeSeries/TimesSeriesDiagramForm';

export default function renderPlotForm(
  plotTypeSelected: string,
  formControl: Control<PlotsFormData>,
  translate: (key: string) => string,
  availableProperties: string[],
) {
  switch (plotTypeSelected) {
    case PlotType.BAR_DIAGRAM:
      return (
        <BarDiagramForm
          {...{ control: formControl, t: translate, properties: availableProperties }}
        />
      );
    case PlotType.HISTOGRAM:
      return (
        <HistogramForm
          {...{ control: formControl, t: translate, properties: availableProperties }}
        />
      );
    case PlotType.PIE_CHART:
      return (
        <PieDiagramForm
          {...{ control: formControl, t: translate, properties: availableProperties }}
        />
      );
    case PlotType.SCATTERPLOT:
      return (
        <ScatterDiagramForm
          {...{ control: formControl, t: translate, properties: availableProperties }}
        />
      );
    case PlotType.TIME_SERIES_PLOT:
      return (
        <TimeSeriesDiagramForm
          {...{ control: formControl, t: translate, properties: availableProperties }}
        />
      );
    default:
      return (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <Typography variant="body2" color="text.secondary">
            {translate('common.select_plot_type')}
          </Typography>
        </Box>
      );
  }
}

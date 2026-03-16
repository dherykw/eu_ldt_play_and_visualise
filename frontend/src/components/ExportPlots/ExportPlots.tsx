// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { CircularProgress, Typography } from '@mui/material';
import Box from '@mui/material/Box';
import { useContext, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { MapPlot } from '../../pages/Plots/utils/shared';
import { IApiService } from '../../services/api';
import {
  PLOT_EXPORT_DATA_FORMAT,
  PLOT_EXPORT_IMAGE_FORMAT,
  PlotExportFormData,
} from '../../utils/exportPlots';
import PVDialog from '../PVDialog/PVDialog';
import PVSnackbar from '../PVSnackbar/PVSnackbar';
import ExportDataForm from './ExportDataForm';
import ExportImageForm from './ExportImageForm';
import ExportTypeTabs from './ExportTypeTaps';

interface ExportPlotsProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly plot: MapPlot | null;
}

function sanitizeFileName(name: string): string {
  return name.replaceAll(/[^a-zA-Z0-9\s_-]/g, '_').trim();
}

function ExportPlots({ open, onClose, plot }: ExportPlotsProps) {
  const apiService: IApiService = useContext(ApiServiceContext)!;
  const { t } = useTranslation();
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportPlotType, setExportPlotType] = useState(true);

  const {
    control,
    setValue,
    watch,
    getValues,
    trigger,
    formState: { errors },
  } = useForm<PlotExportFormData>({
    defaultValues: {
      format: PLOT_EXPORT_DATA_FORMAT.JSON || PLOT_EXPORT_IMAGE_FORMAT.PNG,
      width: 800,
      height: 600,
    },
  });

  const watchWidth = watch('width');
  const watchHeight = watch('height');

  const validateRatio = (value: number, fieldName: 'width' | 'height') => {
    const formValues = getValues();
    const width = fieldName === 'width' ? value : formValues.width;
    const height = fieldName === 'height' ? value : formValues.height;

    if (!width || !height) return true;

    const ratio = width / height;
    const minRatio = 0.2;
    const maxRatio = 5;

    if (ratio < minRatio || ratio > maxRatio) {
      return t('domains.plots.export.invalidRatio');
    }
    return true;
  };

  useEffect(() => {
    if (exportPlotType) {
      trigger(['width', 'height']);
    }
  }, [watchWidth, watchHeight, exportPlotType, trigger]);

  useEffect(() => {
    if (exportPlotType) {
      setValue('format', PLOT_EXPORT_IMAGE_FORMAT.PNG);
    } else {
      setValue('format', PLOT_EXPORT_DATA_FORMAT.JSON);
    }
  }, [exportPlotType, setValue]);

  // 4:3 aspect ratio
  const handleWidthChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const newWidth = Number(event.target.value);
    if (newWidth > 0) {
      const defaultRatio = 4 / 3;
      const calculatedHeight = Math.round(newWidth / defaultRatio);
      setValue('height', calculatedHeight);
    }
  };

  const handleHeightChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const newHeight = Number(event.target.value);
    if (newHeight > 0) {
      const defaultRatio = 4 / 3;
      const calculatedWidth = Math.round(newHeight * defaultRatio);
      setValue('width', calculatedWidth);
    }
  };

  const exportAsDataFile = async () => {
    if (!plot) return;

    setIsExporting(true);
    setError(null);

    try {
      const { format } = getValues();

      const url = `dataLayers/${plot.configuration.dataLayerId}/plots/${plot.id}/export?format=${format}`;

      const blob = await apiService.request<Blob>(url, 'GET', { responseFormat: 'blob' });

      const safePlotName = sanitizeFileName(plot.configuration.name);
      const fileName = `${safePlotName}-export.${format}`;

      const downloadUrl = globalThis.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.setAttribute('href', downloadUrl);
      link.setAttribute('download', fileName);
      link.style.display = 'none';

      document.body.appendChild(link);
      link.click();
      link.remove();

      globalThis.URL.revokeObjectURL(downloadUrl);

      onClose();
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error exporting plot as data file:', err);
      setError(t('domains.plots.export.error'));
    } finally {
      setIsExporting(false);
    }
  };

  const exportAsImage = async () => {
    if (!plot) return;

    setIsExporting(true);
    setError(null);

    try {
      const { format, width, height } = getValues();

      const url = `dataLayers/${plot.configuration.dataLayerId}/plots/${plot.id}/export/image?format=${format}&width=${width}&height=${height}`;

      const blob = await apiService.request<Blob>(url, 'GET', { responseFormat: 'blob' });

      const safePlotName = sanitizeFileName(plot.configuration.name);
      const fileName = `${safePlotName}-export.${format}`;

      const downloadUrl = globalThis.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.setAttribute('href', downloadUrl);
      link.setAttribute('download', fileName);
      link.style.display = 'none';

      document.body.appendChild(link);
      link.click();
      link.remove();

      globalThis.URL.revokeObjectURL(downloadUrl);

      onClose();
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error exporting plot as image:', err);
      setError(t('domains.plots.export.error'));
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPlots = async () => {
    if (exportPlotType) {
      await exportAsImage();
    } else {
      await exportAsDataFile();
    }
  };

  const handleExportPlotType = () => {
    setExportPlotType(!exportPlotType);
  };

  const dialogContent = (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        paddingTop: 1,
        width: '100%',
      }}
    >
      <ExportTypeTabs value={exportPlotType} onChange={handleExportPlotType} />
      <form id="plot-export-form" data-testid="plot-export-form">
        {exportPlotType ? (
          <ExportImageForm
            control={control}
            validateRatio={validateRatio}
            handleWidthChange={handleWidthChange}
            handleHeightChange={handleHeightChange}
          />
        ) : (
          <ExportDataForm control={control} />
        )}
      </form>
      {error && (
        <Box sx={{ mt: 2 }} data-testid="export-error-message">
          <PVSnackbar severity="error" message={error} />
        </Box>
      )}

      {isExporting && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CircularProgress size={20} />
          <Typography variant="body2">{t('domains.plots.export.exporting')}</Typography>
        </Box>
      )}
    </Box>
  );

  return (
    <PVDialog
      open={open}
      title={t('domains.plots.export.title', { plotName: plot?.configuration.name })}
      content={dialogContent}
      onClose={onClose}
      buttons={[
        {
          text: t('common.cancel'),
          onClick: onClose,
          variants: { type: 'secondary', scope: 'export' },
        },
        {
          text: t('common.export'),
          onClick: () => {
            handleExportPlots().catch((err) => {
              // eslint-disable-next-line no-console
              console.error('Error in export handler:', err);
            });
          },
          variants: { type: 'primary', scope: 'export' },
          modifiers: { disabled: exportPlotType && (!!errors.width || !!errors.height) },
        },
      ]}
      variants={{ scope: 'export' }}
    />
  );
}

ExportPlots.defaultProps = {};

export default ExportPlots;

import {
  Alert,
  CircularProgress,
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  Typography,
} from '@mui/material';
import Box from '@mui/material/Box';
import { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { MapPlot } from '../../pages/Plots/utils/shared';
import { IApiService } from '../../services/api';
import PVDialog from '../PVDialog/PVDialog';

export const PLOT_EXPORT_FORMAT = {
  CSV: 'csv',
  JSON: 'json',
  XML: 'xml',
} as const;

export type PlotExportFormatType = (typeof PLOT_EXPORT_FORMAT)[keyof typeof PLOT_EXPORT_FORMAT];

export interface PlotExportFormData {
  plotId: string;
  dataLayerId: string;
  format: PlotExportFormatType;
}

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
  const [selectedFormat, setSelectedFormat] = useState<PlotExportFormatType>(
    PLOT_EXPORT_FORMAT.JSON,
  );
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFormatChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedFormat(event.target.value as PlotExportFormatType);
  };

  const handleExportPlots = async () => {
    if (!plot) return;

    setIsExporting(true);
    setError(null);

    try {
      const url = `dataLayers/${plot.configuration.dataLayerId}/plots/${plot.id}/export?format=${selectedFormat}`;

      const blob = await apiService.request<Blob>(url, 'GET', { responseFormat: 'blob' });

      const safePlotName = sanitizeFileName(plot.configuration.name);
      const fileName = `${safePlotName}-export.${selectedFormat}`;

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
      console.error('Error exporting plot:', err);
      const errorMessage = err instanceof Error ? err.message : t('domains.plots.export.error');
      setError(errorMessage);
    } finally {
      setIsExporting(false);
    }
  };

  const dialogContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, paddingTop: 1 }}>
      {/* <Typography variant="body1">
        {t('domains.plots.export.selectFormat', { plotName: plot?.configuration.name })}
      </Typography> */}

      <FormControl component="fieldset" disabled={isExporting}>
        <FormLabel component="legend">{t('domains.plots.export.format')}</FormLabel>
        <RadioGroup
          aria-label="export-format"
          name="export-format"
          value={selectedFormat}
          onChange={handleFormatChange}
        >
          {Object.entries(PLOT_EXPORT_FORMAT).map(([key, value]) => (
            <FormControlLabel
              key={value}
              value={value}
              control={<Radio />}
              label={key.toUpperCase()}
            />
          ))}
        </RadioGroup>
      </FormControl>

      {error && <Alert severity="error">{error}</Alert>}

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
        },
      ]}
      variants={{ scope: 'export' }}
    />
  );
}

ExportPlots.defaultProps = {};

export default ExportPlots;

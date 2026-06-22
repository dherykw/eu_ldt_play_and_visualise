// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';

import {
  Accordion,
  AccordionSummary,
  Box,
  CircularProgress,
  IconButton,
  Tooltip,
} from '@mui/material';
import Typography from '@mui/material/Typography';
import { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { accordionStyleSx } from '../../assets/styles/ComponentStyles';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { DEFAULT_EXPORT_CONFIG, usePublish } from '../../hooks/usePublish';
import PlotPreview from '../../pages/Plots/PlotPreview';
import { MapPlot } from '../../pages/Plots/utils/shared';
import theme from '../../theme/theme';
import { fetchAllPlotsData, PlotData } from '../../utils/fetchPlotsData';
import ExportPlots from '../ExportPlots/ExportPlots';
import PublishDialog from '../Publish/PublishDialog';
import { useBatchPlot } from '../PVBatchGeneral/BatchPlotContext';
import PVSnackbar from '../PVSnackbar/PVSnackbar';

interface ViewPlotsProps {
  readonly plots: MapPlot[];
  readonly isEditable: boolean;
}

function ViewPlots({ plots, isEditable }: ViewPlotsProps) {
  const apiService = useContext(ApiServiceContext);
  const { plotExecutions } = useBatchPlot();
  const [plotsData, setPlotsData] = useState<Map<string, PlotData>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openExportDialog, setOpenExportDialog] = useState(false);
  const [selectedPlot, setSelectedPlot] = useState<MapPlot | null>(null);
  const [publishingPlot, setPublishingPlot] = useState<MapPlot | null>(null);
  const [publishSuccessMessage, setPublishSuccessMessage] = useState<string | null>(null);
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.plots';

  const {
    isPublishing,
    publishError,
    isPublishModalOpen,
    categories,
    loadingCategories,
    handlePublishSubmit,
    openPublishModal,
    closePublishModal,
  } = usePublish({
    resourceType: 'plots',
    resourceId: publishingPlot?.id,
    apiService: apiService!,
    exportConfig: DEFAULT_EXPORT_CONFIG,
    onSuccess: () => setPublishSuccessMessage(t('common.publish.success')),
  });

  const loadedPlotIdsRef = useRef<Set<string>>(new Set());
  const isInitialLoad = useRef(true);

  const visiblePlots = plots.filter((plot) => String(plot.configuration.visibility) === 'true');

  const handleOpenExport = (plot: MapPlot, event: React.MouseEvent) => {
    event.stopPropagation();
    setSelectedPlot(plot);
    setOpenExportDialog(true);
  };

  const handleCloseExport = () => {
    setOpenExportDialog(false);
    setSelectedPlot(null);
  };

  const handlePublish = (plot: MapPlot, event: React.MouseEvent) => {
    event.stopPropagation();
    setPublishingPlot(plot);
    openPublishModal();
  };

  const handleClosePublish = () => {
    closePublishModal();
    setPublishingPlot(null);
  };

  useEffect(() => {
    const loadPlotsData = async () => {
      if (!apiService || plots.length === 0) {
        if (isInitialLoad.current) {
          setLoading(false);
          isInitialLoad.current = false;
        }
        return;
      }

      try {
        const newPlots = plots.filter((plot) => !loadedPlotIdsRef.current.has(plot.id));

        if (newPlots.length === 0) {
          if (isInitialLoad.current) {
            setLoading(false);
            isInitialLoad.current = false;
          }
          return;
        }

        setLoading(true);
        setError(null);

        const newData = await fetchAllPlotsData(apiService, newPlots, plotExecutions);

        setPlotsData((prevData) => {
          const updatedData = new Map([...prevData, ...newData]);
          return updatedData;
        });

        // eslint-disable-next-line no-restricted-syntax
        for (const plot of newPlots) {
          loadedPlotIdsRef.current.add(plot.id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
        isInitialLoad.current = false;
      }
    };

    loadPlotsData();
  }, [apiService, plots]);

  useEffect(() => {
    if (!apiService || plotExecutions.length === 0) return;

    const affectedPlots = plots.filter((plot) =>
      plotExecutions.some((pe) => pe.plotId === plot.id),
    );

    if (affectedPlots.length === 0) return;

    const refetchPlots = async () => {
      setLoading(true);
      setError(null);
      try {
        const newData = await fetchAllPlotsData(apiService, affectedPlots, plotExecutions);
        setPlotsData((prevData) => new Map([...prevData, ...newData]));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    refetchPlots();
  }, [plotExecutions]);

  useEffect(
    () => () => {
      loadedPlotIdsRef.current.clear();
    },
    [],
  );

  useEffect(() => {
    if (publishSuccessMessage) {
      const timer = setTimeout(() => setPublishSuccessMessage(null), 6000);
      return () => clearTimeout(timer);
    }
  }, [publishSuccessMessage]);

  if (plots.length === 0) {
    return (
      <Box sx={{ paddingLeft: '16px' }}>{t(`${TRANSLATION_PREFIX}.errors.noVisiblePlots`)}</Box>
    );
  }

  if (loading && isInitialLoad.current) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '8px' }}>
        <CircularProgress size="20px" />
        <Typography sx={{ margin: '0px' }}>{t(`${TRANSLATION_PREFIX}.loading`)}</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box>
        {t(`${TRANSLATION_PREFIX}.errors.errorLoading`)}: {error}
      </Box>
    );
  }

  if (visiblePlots.length === 0) {
    return (
      <Box sx={{ paddingLeft: '16px' }}>{t(`${TRANSLATION_PREFIX}.errors.noVisiblePlots`)}</Box>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {publishSuccessMessage && <PVSnackbar severity="success" message={publishSuccessMessage} />}
      {visiblePlots.map((plot) => {
        const plotData = plotsData.get(plot.id);

        if (!plotData) {
          return (
            <Box
              key={plot.id}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px',
                backgroundColor: '#F0F2F5',
                borderRadius: '4px',
              }}
            >
              <CircularProgress size="16px" />
              <Typography variant="body2">{plot.configuration.name}</Typography>
            </Box>
          );
        }

        if (!plotData?.layerData) {
          return null;
        }

        return (
          <Accordion
            key={plot.id}
            sx={{
              ...accordionStyleSx,
              backgroundColor: '#F0F2F5 !important',
              border: '1px solid #C4C9CF',
              borderRadius: '4px !important',
              '&.Mui-expanded': {
                margin: '0 !important',
              },
            }}
            defaultExpanded
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              sx={{
                minHeight: 24,
                '&.Mui-expanded': {
                  minHeight: 24,
                },
                '& .MuiAccordionSummary-content': {
                  margin: 0,
                  minHeight: 24,
                  padding: '8px',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  width: '100%',
                  marginRight: 1,
                }}
              >
                <Typography
                  sx={{
                    ...theme.typography.title4,
                    color: '#1D1B20',
                  }}
                >
                  {plot.configuration.name}
                </Typography>
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                  {isEditable && (
                    <Tooltip title={t('common.publish.button')}>
                      <IconButton
                        component="div"
                        size="small"
                        onClick={(e) => handlePublish(plot, e)}
                        sx={{ padding: '4px' }}
                      >
                        <CloudUploadOutlinedIcon fontSize="small" sx={{ color: '#21272A' }} />
                      </IconButton>
                    </Tooltip>
                  )}
                  <Tooltip title={t('domains.maps.export.name')}>
                    <IconButton
                      component="div"
                      size="small"
                      onClick={(e) => handleOpenExport(plot, e)}
                      sx={{ padding: '4px' }}
                    >
                      <FileUploadOutlinedIcon fontSize="small" sx={{ color: '#21272A' }} />
                    </IconButton>
                  </Tooltip>
                </Box>
              </Box>
            </AccordionSummary>
            <Box sx={{ width: '100%', height: '300px', padding: '8px' }}>
              <PlotPreview
                plotType={plotData.plotInfo.plotType}
                configuration={plotData.plotInfo.configuration}
                data={plotData.layerData}
                compactMode
                color="#F0F2F5"
              />
            </Box>
          </Accordion>
        );
      })}

      <ExportPlots open={openExportDialog} onClose={handleCloseExport} plot={selectedPlot} />
      <PublishDialog
        resourceType="plots"
        isOpen={isPublishModalOpen}
        isPublishing={isPublishing}
        publishError={publishError}
        onSubmit={handlePublishSubmit}
        onClose={handleClosePublish}
        initialName={publishingPlot?.configuration?.name ?? ''}
        initialDescription={''}
        categories={categories}
        loadingCategories={loadingCategories}
      />
    </div>
  );
}

export default ViewPlots;

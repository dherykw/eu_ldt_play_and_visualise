// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, CircularProgress } from '@mui/material';
import Typography from '@mui/material/Typography';
import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import PlotPreview from '../../pages/Plots/PlotPreview';
import { MapPlot } from '../../pages/Plots/utils/shared';
import { fetchAllPlotsData, PlotData } from '../../utils/fetchPlotsData';

interface ViewPlotsProps {
  readonly plots: MapPlot[];
}

function ViewPlots({ plots }: ViewPlotsProps) {
  const apiService = useContext(ApiServiceContext);
  const [plotsData, setPlotsData] = useState<Map<string, PlotData>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.plots';

  useEffect(() => {
    const loadPlotsData = async () => {
      const visiblePlots = plots.filter((plot) => plot.configuration.visibility);

      if (!apiService || visiblePlots.length === 0) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const data = await fetchAllPlotsData(apiService, visiblePlots);
        setPlotsData(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    loadPlotsData();
  }, [apiService, plots]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '8px' }}>
        <CircularProgress enableTrackSlot size="20px" />
        <Typography sx={{ margin: '0px' }}>{t(`${TRANSLATION_PREFIX}.loading`)}</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box>
        {t(`${TRANSLATION_PREFIX}.error`)}: {error}
      </Box>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {plots
        .filter((plot) => plot.configuration.visibility)
        .map((plot) => {
          const plotData = plotsData.get(plot.id);

          if (!plotData?.layerData) {
            return null;
          }

          return (
            <Accordion
              key={plot.id}
              className="accordion-style"
              sx={{ backgroundColor: '#c7c7c7ff !important' }}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography sx={{ margin: '0px' }}>{plot.configuration.name}</Typography>
              </AccordionSummary>
              <PlotPreview
                plotType={plotData.plotInfo.plotType}
                configuration={plotData.plotInfo.configuration}
                data={plotData.layerData}
                width={300}
                height={300}
                compactMode
              />
            </Accordion>
          );
        })}
    </div>
  );
}

export default ViewPlots;

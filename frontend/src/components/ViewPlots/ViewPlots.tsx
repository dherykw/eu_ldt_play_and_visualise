// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, CircularProgress } from '@mui/material';
import Typography from '@mui/material/Typography';
import { useContext, useEffect, useRef, useState } from 'react';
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.plots';

  const loadedPlotIdsRef = useRef<Set<string>>(new Set());
  const isInitialLoad = useRef(true);

  const visiblePlots = plots.filter((plot) => String(plot.configuration.visibility) === 'true');

  console.log('ViewPlots rendering with plots:', visiblePlots);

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

        const newData = await fetchAllPlotsData(apiService, newPlots);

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

  useEffect(
    () => () => {
      loadedPlotIdsRef.current.clear();
    },
    [],
  );

  if (plots.length === 0) {
    return (
      <Box sx={{ paddingLeft: '16px' }}>{t(`${TRANSLATION_PREFIX}.errors.noVisiblePlots`)}</Box>
    );
  }

  if (loading && isInitialLoad.current) {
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
            className="accordion-style"
            sx={{ backgroundColor: '#F0F2F5 !important' }}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography
                variant="body1"
                component="h6"
                sx={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', fontSize: '14px' }}
              >
                {plot.configuration.name}
              </Typography>
              {/* <Typography sx={{ margin: '0px' }}>{plot.configuration.name}</Typography> */}
            </AccordionSummary>
            <PlotPreview
              plotType={plotData.plotInfo.plotType}
              configuration={plotData.plotInfo.configuration}
              data={plotData.layerData}
              width={300}
              height={300}
              compactMode
              color="#F0F2F5"
            />
          </Accordion>
        );
      })}
    </div>
  );
}

export default ViewPlots;

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import CancelIcon from '@mui/icons-material/Cancel';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import { Box, CircularProgress, Typography, useTheme } from '@mui/material';
import { GridColDef } from '@mui/x-data-grid';
import React from 'react';
import { DataLayerModel } from '../../models/dataLayers.model';
import { MunicipalitiesModel } from '../../models/municipalities.model';
import { getDefaultLayerColor } from '../../utils/getFeatureColor';
import { LayerMapSummary, PlotMapSummary } from '../../utils/mapSummary';
import { LayerColorCell } from '../LayerColorCell/LayerColorCell';
import PVButton from '../PVButton/PVButton';
import PVDataGrid from '../PVDataGrid/PVDataGrid';

interface MapSummaryContentProps {
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly mapName: string;
  readonly mapStyleData: string;
  readonly municipality: MunicipalitiesModel[];
  readonly layers: LayerMapSummary[];
  readonly plots?: PlotMapSummary[];
  readonly dataLayers: DataLayerModel[];
  readonly translation: (key: string) => string;
  readonly mapScope?: string;
  readonly onClose: () => void;
}

export default function MapSummaryContent({
  isLoading,
  error,
  mapName,
  mapStyleData,
  mapScope,
  municipality,
  layers,
  plots,
  dataLayers,
  translation,
  onClose,
}: MapSummaryContentProps): React.ReactElement {
  const theme = useTheme();

  console.log('Layers in summary:', layers);

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CircularProgress size="16px" />
          <Typography sx={{ ...theme.typography.bodyMedium }}>
            {translation('domains.maps.summary.loading')}
          </Typography>{' '}
        </Box>
      </Box>
    );
  }

  if (error) {
    return (
      <Box
        sx={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
        }}
      >
        <ErrorIcon sx={{ color: theme.palette.error.main, marginBottom: '8px' }} />
        <Typography
          sx={{
            whiteSpace: 'pre-line',
            ...theme.typography.bodyMedium,
            color: theme.palette.error.main,
            textAlign: 'center',
            marginBottom: '16px',
          }}
        >
          {translation('domains.maps.summary.mapSummaryError')}
        </Typography>
        <PVButton onClick={() => onClose()} variants={{ type: 'primary', scope: 'summary' }}>
          {translation('common.close')}
        </PVButton>
      </Box>
    );
  }

  const municipalityColumns: GridColDef<MunicipalitiesModel>[] = [
    {
      field: 'name',
      headerName: translation('domains.municipalities.fields.name'),
      flex: 0.8,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => (
        <div
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
          title={params.value}
        >
          {params.value}
        </div>
      ),
    },
    {
      field: 'geographicalBoundary',
      headerName: translation('domains.municipalities.fields.coordinates'),
      flex: 1,
      sortable: false,
      disableColumnMenu: true,
      renderCell: (params) => {
        const boundary = params.value;
        if (!boundary) return 'N/A';
        return `[${boundary.minLatitude}, ${boundary.minLongitude}] - [${boundary.maxLatitude}, ${boundary.maxLongitude}]`;
      },
    },
  ];

  const dataLayerColumns: GridColDef<DataLayerModel>[] = [
    {
      field: 'name',
      headerName: translation('domains.dataLayers.fields.name'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => (
        <div
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
          title={params.value}
        >
          {params.value}
        </div>
      ),
    },
    {
      field: 'type',
      headerName: translation('domains.maps.layers.type'),
      flex: 0.5,
      sortable: true,
      disableColumnMenu: true,
      valueGetter: (_value, row) => {
        const type = row.type;
        return type ? translation(`domains.dataLayers.dataLayerTypes.${type}`) : 'N/A';
      },
    },
    {
      field: 'dataSource',
      headerName: translation('domains.dataLayers.fields.dataSource'),
      flex: 1,
      sortable: false,
      disableColumnMenu: true,
      renderCell: (params) => {
        const dataSource = params.value;
        const name = dataSource?.name ?? 'N/A';
        return (
          <div
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={name}
          >
            {name}
          </div>
        );
      },
    },
  ];

  const layerColumns: GridColDef<LayerMapSummary>[] = [
    {
      field: 'name',
      headerName: translation('domains.maps.fields.name'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => {
        const name = params.row.configuration?.name ?? 'N/A';
        return (
          <div
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={name}
          >
            {name}
          </div>
        );
      },
    },
    // {
    //   field: 'color',
    //   headerName: translation('domains.maps.layers.color'),
    //   flex: 0.4,
    //   sortable: false,
    //   disableColumnMenu: true,
    //   align: 'center',
    //   headerAlign: 'center',
    //   renderCell: (params) => {
    //     const color = getDefaultLayerColor(params.row.configuration?.color);
    //     if (!color) return 'N/A';
    //     const byCategoryColors = params.row.configuration?.color_catColors;
    //     const byValueColors = params.row.configuration?.color_maxColor;
    //     const defaultColor = getDefaultLayerColor(params.row.configuration?.color);
    //     const tooltipContent = (
    //       <Box>
    //         {defaultColor && (
    //           <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
    //             <Typography sx={{ ...theme.typography.bodyMediumBold }}>Default Color: </Typography>
    //             <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
    //               <Box
    //                 sx={{
    //                   width: '20px',
    //                   height: '20px',
    //                   backgroundColor: defaultColor,
    //                   border: '1px solid #ccc',
    //                   borderRadius: '4px',
    //                 }}
    //               />
    //               <p>{defaultColor}</p>
    //             </Box>
    //           </Box>
    //         )}
    //         {byCategoryColors && (
    //           <Box>
    //             <Box>
    //               <Typography sx={{ ...theme.typography.bodyMediumBold }}>
    //                 Category Colors:
    //               </Typography>
    //               <Box
    //                 sx={{
    //                   padding: '8px',
    //                   borderRadius: '4px',
    //                   fontSize: '0.75rem',
    //                   fontFamily: 'monospace',
    //                   whiteSpace: 'pre-wrap',
    //                   wordBreak: 'break-word',
    //                 }}
    //               >
    //                 {(() => {
    //                   const jsonStr =
    //                     typeof byCategoryColors === 'string'
    //                       ? byCategoryColors
    //                       : JSON.stringify(byCategoryColors, null, 2);
    //                   if (jsonStr.length > 150) {
    //                     const truncated = jsonStr.substring(0, 150);
    //                     const isObject = truncated.trimStart().startsWith('{');
    //                     const closingChar = isObject ? '}' : '\n]';
    //                     return `${truncated}...\n${closingChar}`;
    //                   }
    //                   return jsonStr;
    //                 })()}
    //               </Box>
    //             </Box>
    //             <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
    //               <Typography sx={{ ...theme.typography.bodyMediumBold }}>Field Property:</Typography>
    //               <Box>{params.row.configuration?.color_propField}</Box>
    //             </Box>
    //           </Box>
    //         )}
    //         {byValueColors && (
    //           <Box>
    //             <Typography sx={{ ...theme.typography.bodyMediumBold }}>Value Colors: </Typography>
    //             <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
    //               <Typography sx={{ ...theme.typography.bodyMedium }}>Min - Max Colors:</Typography>
    //               <Box>
    //                 {params.row.configuration?.color_default} -{' '}
    //                 {params.row.configuration?.color_maxColor}
    //               </Box>
    //             </Box>
    //             <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
    //               <Typography sx={{ ...theme.typography.bodyMedium }}>Min - Max Value:</Typography>
    //               <Box>
    //                 {params.row.configuration?.color_minValue} -{' '}
    //                 {params.row.configuration?.color_maxValue}
    //               </Box>
    //             </Box>
    //             <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
    //               <Typography sx={{ ...theme.typography.bodyMedium }}>Field Property:</Typography>
    //               <Box>{params.row.configuration?.color_propField}</Box>
    //             </Box>
    //           </Box>
    //         )}
    //       </Box>
    //     );
    //     return (
    //       <Tooltip
    //         title={tooltipContent}
    //         slotProps={{
    //           tooltip: {
    //             sx: {
    //               bgcolor: 'grey.700',
    //               color: 'white',
    //               fontSize: '0.875rem',
    //             },
    //           },
    //         }}
    //       >
    //         <div style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
    //           <div
    //             style={{
    //               width: '20px',
    //               height: '20px',
    //               backgroundColor: color,
    //               border: '1px solid #ccc',
    //               borderRadius: '4px',
    //             }}
    //           />
    //         </div>
    //       </Tooltip>
    //     );
    //   },
    // },
    {
      field: 'color',
      headerName: translation('domains.maps.layers.color'),
      flex: 0.4,
      sortable: false,
      disableColumnMenu: true,
      align: 'center',
      headerAlign: 'center',
      renderCell: (params) => {
        const color = getDefaultLayerColor(params.row.configuration?.color);
        if (!color) return 'N/A';
        return <LayerColorCell color={color} configuration={params.row.configuration} />;
      },
    },
    {
      field: 'type',
      headerName: translation('domains.maps.layers.type'),
      flex: 0.5,
      sortable: true,
      disableColumnMenu: true,
      valueGetter: (_value, row) => {
        const type = row.configuration?.type;
        return type ? translation(`domains.maps.layers.types.${type}`) : 'N/A';
      },
    },
    {
      field: 'dataLayerName',
      headerName: translation('domains.maps.summary.datalayer'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => {
        const dataLayerName = params.value ?? 'N/A';
        return (
          <div
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={dataLayerName}
          >
            {dataLayerName}
          </div>
        );
      },
    },
    {
      field: 'propField',
      headerName: translation('domains.maps.layers.property'),
      flex: 0.5,
      sortable: true,
      disableColumnMenu: true,
      valueGetter: (_value, row) =>
        row.configuration?.type === 'fill-extrusion'
          ? row.configuration?.height
          : (row.configuration?.propField ?? 'N/A'),
    },
    {
      field: 'interactive',
      headerName: translation('domains.maps.layers.interactive'),
      flex: 0.5,
      sortable: false,
      disableColumnMenu: true,
      align: 'center',
      headerAlign: 'center',
      renderCell: (params) => {
        const isInteractive = params.row.configuration?.interactive;
        const interactive = String(isInteractive) === 'true';
        return (
          <Box data-testid={interactive ? 'interactive-on' : 'interactive-off'}>
            {interactive ? (
              <CheckCircleIcon sx={{ color: theme.palette.success.main }} />
            ) : (
              <CancelIcon sx={{ color: theme.palette.error.main }} />
            )}
          </Box>
        );
      },
    },
  ];

  const plotColumns: GridColDef<PlotMapSummary>[] = [
    {
      field: 'name',
      headerName: translation('domains.plots.fields.name'),
      flex: 1,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => (
        <div
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
          title={params.value}
        >
          {params.value}
        </div>
      ),
    },
    {
      field: 'plotType',
      headerName: translation('domains.maps.layers.type'),
      flex: 0.6,
      sortable: true,
      disableColumnMenu: true,
      valueGetter: (_value, row) => {
        const plotType = row.plotType;
        return plotType ? translation(`domains.plots.plotTypes.${plotType}`) : 'N/A';
      },
    },
    {
      field: 'dataLayerName',
      headerName: translation('domains.maps.summary.datalayer'),
      flex: 0.8,
      sortable: true,
      disableColumnMenu: true,
      renderCell: (params) => (
        <div
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
          title={params.value}
        >
          {params.value}
        </div>
      ),
    },
  ];

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        overflowY: 'auto',
        height: '100%',
        backgroundColor: theme.palette.grey[100],
        paddingRight: '8px',
        '&::-webkit-scrollbar': {
          width: '7px',
        },
        '&::-webkit-scrollbar-track': {
          background: '#f1f1f1',
          borderRadius: '6px',
        },
        '&::-webkit-scrollbar-thumb': {
          background: '#c1c1c1',
          borderRadius: '6px',
          '&:hover': {
            background: '#a8a8a8',
          },
        },
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: '4px', paddingTop: '8px' }}>
        <Typography sx={{ ...theme.typography.title4 }}>
          {translation('domains.maps.summary.mapName')}
        </Typography>
        <Typography sx={{ ...theme.typography.bodyMedium, color: '#52585B' }}>{mapName}</Typography>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: '4px', paddingTop: '8px' }}>
        <Typography sx={{ ...theme.typography.title4 }}>
          {translation('domains.maps.summary.mapScope')}
        </Typography>
        <Typography sx={{ ...theme.typography.bodyMedium, color: '#52585B' }}>
          {translation(`domains.maps.scopeTypes.${mapScope}`)}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: '4px', paddingTop: '8px' }}>
        <Typography sx={{ ...theme.typography.title4 }}>
          {translation('domains.maps.summary.mapStyle')}
        </Typography>
        <Typography sx={{ ...theme.typography.bodyMedium, color: '#52585B' }}>
          {mapStyleData}
        </Typography>
      </Box>

      {municipality && municipality.length > 0 && (
        <Box
          data-testid="map-summary-municipalities"
          sx={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingTop: '8px' }}
        >
          <Typography sx={{ ...theme.typography.title4 }}>
            {translation('maps.municipalities')}
          </Typography>
          <PVDataGrid
            variants={{ scope: 'crud' }}
            rows={municipality}
            columns={municipalityColumns}
            disableRowSelectionOnClick
            hidePagination={true}
          />
        </Box>
      )}

      <Box
        data-testid="map-summary-datalayers"
        sx={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingTop: '8px' }}
      >
        <Typography sx={{ ...theme.typography.title4 }}>
          {translation('maps.datalayers')}
        </Typography>
        <PVDataGrid
          variants={{ scope: 'crud' }}
          rows={dataLayers}
          columns={dataLayerColumns}
          disableRowSelectionOnClick
          hidePagination
        />
      </Box>

      <Box
        data-testid="map-summary-layers"
        sx={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingTop: '8px' }}
      >
        <Typography sx={{ ...theme.typography.title4 }}>
          {translation('domains.maps.fields.layers')}
        </Typography>
        <PVDataGrid
          variants={{ scope: 'crud' }}
          rows={layers}
          columns={layerColumns}
          disableRowSelectionOnClick
          hidePagination
          getRowId={(row: LayerMapSummary) => row.configuration.key}
        />
      </Box>

      {plots && plots.length > 0 && (
        <Box
          data-testid="map-summary-plots"
          sx={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingTop: '8px' }}
        >
          <Typography sx={{ ...theme.typography.title4 }}>{translation('maps.plots')}</Typography>
          <PVDataGrid
            variants={{ scope: 'crud' }}
            rows={plots}
            columns={plotColumns}
            disableRowSelectionOnClick
            hidePagination={true}
          />
        </Box>
      )}
    </Box>
  );
}

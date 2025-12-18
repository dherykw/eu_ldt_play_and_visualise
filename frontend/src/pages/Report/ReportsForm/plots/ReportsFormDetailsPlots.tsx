// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  IconButton,
} from '@mui/material';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LayerItem } from '../../../../models/reports.model';
import { detailsTableStyles } from '../reportsFormDetails.styles';

interface ReportsFormDetailsPlotsProps {
  readonly selectedPlotItems: LayerItem[];
}

function ReportsFormDetailsPlots({
  selectedPlotItems,
}: ReportsFormDetailsPlotsProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.reports';
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const handleToggleSort = () => {
    setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
  };

  const sortedItems = [...selectedPlotItems].sort((a, b) => {
    const comparison = a.name.localeCompare(b.name);
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  return (
    <Box sx={detailsTableStyles.container}>
      <Typography sx={detailsTableStyles.title}>
        {t(`${TRANSLATION_PREFIX}.sections.plots`)}
      </Typography>
      <TableContainer sx={detailsTableStyles.tableContainer}>
        <Table>
          <TableBody>
            <TableRow>
              <TableCell sx={detailsTableStyles.headerCell}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {t(`${TRANSLATION_PREFIX}.fields.name`)}
                  <IconButton
                    size="small"
                    onClick={handleToggleSort}
                    sx={{ padding: '2px' }}
                    aria-label="sort"
                  >
                    {sortOrder === 'asc' ? (
                      <ArrowUpwardIcon sx={{ fontSize: '16px', color: '#3C4245' }} />
                    ) : (
                      <ArrowDownwardIcon sx={{ fontSize: '16px', color: '#3C4245' }} />
                    )}
                  </IconButton>
                </Box>
              </TableCell>
            </TableRow>
            {selectedPlotItems.length === 0 ? (
              <TableRow>
                <TableCell sx={{ ...detailsTableStyles.dataCell, borderBottom: 'none' }}>
                  -
                </TableCell>
              </TableRow>
            ) : (
              sortedItems.map((plot, index) => (
                <TableRow key={plot.id}>
                  <TableCell
                    sx={{
                      ...detailsTableStyles.dataCell,
                      borderBottom:
                        index === selectedPlotItems.length - 1 ? 'none' : '1px solid #D2D7DB',
                    }}
                  >
                    {plot.name}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

export default ReportsFormDetailsPlots;

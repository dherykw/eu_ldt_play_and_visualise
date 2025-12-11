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

interface ReportsFormDetailsLayersProps {
  readonly selectedLayerItems: LayerItem[];
}

function ReportsFormDetailsLayers({
  selectedLayerItems,
}: ReportsFormDetailsLayersProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.reports';
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const handleToggleSort = () => {
    setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
  };

  const sortedItems = [...selectedLayerItems].sort((a, b) => {
    const comparison = a.name.localeCompare(b.name);
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  const containerStyle = {
    border: '1px solid #D2D7DB',
    borderRadius: '8px',
    backgroundColor: '#F6F8FA',
    padding: '16px',
  };

  const titleStyle = {
    fontWeight: 600,
    fontSize: '14px',
    color: '#3C4245',
    marginBottom: '12px',
  };

  const headerCellStyle = {
    fontWeight: 700,
    fontSize: '14px',
    color: '#3C4245',
    backgroundColor: '#F0F2F5',
    padding: '8px',
    borderBottom: '1px solid #D2D7DB',
  };

  const dataCellStyle = {
    fontWeight: 400,
    fontSize: '14px',
    color: '#696F72',
    padding: '8px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  };

  return (
    <Box sx={containerStyle}>
      <Typography sx={titleStyle}>{t(`${TRANSLATION_PREFIX}.sections.layers`)}</Typography>
      <TableContainer
        sx={{
          border: '1px solid #D2D7DB',
          borderRadius: '8px',
          backgroundColor: '#FFFFFF',
        }}
      >
        <Table>
          <TableBody>
            <TableRow>
              <TableCell sx={headerCellStyle}>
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
            {selectedLayerItems.length === 0 ? (
              <TableRow>
                <TableCell sx={{ ...dataCellStyle, borderBottom: 'none' }}>-</TableCell>
              </TableRow>
            ) : (
              sortedItems.map((layer, index) => (
                <TableRow key={layer.id}>
                  <TableCell
                    sx={{
                      ...dataCellStyle,
                      borderBottom:
                        index === selectedLayerItems.length - 1 ? 'none' : '1px solid #D2D7DB',
                    }}
                  >
                    {layer.name}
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

export default ReportsFormDetailsLayers;

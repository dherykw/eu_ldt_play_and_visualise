// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import UnfoldMoreIcon from '@mui/icons-material/UnfoldMore';
import {
  Box,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  Typography,
} from '@mui/material';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LayerItem } from '../../../../models/reports.model';
import { detailsTableStyles } from '../reportsFormDetails.styles';

interface ReportsFormDetailsItemsListProps {
  readonly items: LayerItem[];
  readonly titleKey: string;
}

function ReportsFormDetailsItemsList({
  items,
  titleKey,
}: ReportsFormDetailsItemsListProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.reports';
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const handleToggleSort = () => {
    setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
  };

  const sortedItems = [...items].sort((a, b) => {
    const comparison = a.name.localeCompare(b.name);
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  return (
    <Box sx={detailsTableStyles.container}>
      <Typography sx={detailsTableStyles.title}>{t(titleKey)}</Typography>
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
                    sx={{
                      padding: '2px',
                      '&:hover': {
                        backgroundColor: '#0000000a !important',
                      },
                    }}
                    aria-label="sort"
                  >
                    <UnfoldMoreIcon sx={{ fontSize: '18px', color: 'rgba(0, 0, 0, 0.46)' }} />
                  </IconButton>
                </Box>
              </TableCell>
            </TableRow>
            {items.length === 0 ? (
              <TableRow>
                <TableCell sx={{ ...detailsTableStyles.dataCell, borderBottom: 'none' }}>
                  -
                </TableCell>
              </TableRow>
            ) : (
              sortedItems.map((item, index) => (
                <TableRow key={item.id}>
                  <TableCell
                    sx={{
                      ...detailsTableStyles.dataCell,
                      borderBottom: index === items.length - 1 ? 'none' : '1px solid #D2D7DB',
                    }}
                  >
                    {item.name}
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

export default ReportsFormDetailsItemsList;

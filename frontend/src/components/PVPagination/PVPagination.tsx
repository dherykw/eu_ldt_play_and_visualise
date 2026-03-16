// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import TablePagination from '@mui/material/TablePagination';
import { useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import getComponentStyles from '../../theme/getComponentStyles';

export interface PVPaginationProps {
  readonly count: number;
  readonly page: number;
  readonly rowsPerPage: number;
  readonly onPageChange: (event: unknown, newPage: number) => void;
  readonly onRowsPerPageChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  readonly rowsPerPageOptions?: number[];
  readonly hideRowsPerPage?: boolean;
  readonly variants?: {
    scope?: string;
  };
}

const DEFAULT_ROWS_PER_PAGE_OPTIONS = [5, 10, 20, 50];

export default function PVPagination(props: PVPaginationProps) {
  const {
    count,
    page,
    rowsPerPage,
    onPageChange,
    onRowsPerPageChange,
    rowsPerPageOptions = DEFAULT_ROWS_PER_PAGE_OPTIONS,
    hideRowsPerPage = false,
    variants = {},
  } = props;

  const { t } = useTranslation();
  const theme = useTheme();

  const tablePaginationStyles = getComponentStyles(theme, 'TablePagination', {
    ...variants,
  });

  return (
    <TablePagination
      sx={tablePaginationStyles}
      component="div"
      count={count}
      page={page}
      onPageChange={onPageChange}
      rowsPerPage={rowsPerPage}
      onRowsPerPageChange={onRowsPerPageChange}
      rowsPerPageOptions={hideRowsPerPage ? [] : rowsPerPageOptions}
      labelRowsPerPage={hideRowsPerPage ? '' : t('common.rowsPerPage')}
      labelDisplayedRows={({ from, to, count }) => `${from}–${to} ${t('common.of')} ${count}`}
    />
  );
}

import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import {
  Box,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  useTheme,
} from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import theme from '../../theme/theme';

export interface TableRow {
  id: string;
  name: string;
  type: string;
  creationDate: string;
  lastUpdated: string;
  actions?: string;
  level?: number;
  children?: TableRow[];
}

interface PVCollapsibleTableProps {
  readonly data: TableRow[];
}

interface CollapsibleRowProps {
  readonly row: TableRow;
  readonly level: number;
}

const PVCollapsibleTableRow = ({ row, level }: CollapsibleRowProps) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(true);
  const hasChildren = row.children && row.children.length > 0;

  const tBodyStyles = {
    borderBottom: '1px solid #e0e0e0',
    ...theme.typography.bodyMedium,
  };

  return (
    <>
      <TableRow sx={{ backgroundColor: '#fff' }}>
        <TableCell
          sx={{
            width: 'auto',
            ...tBodyStyles,
            paddingLeft: `${level * 20 + 16}px`,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            {/* Name */}
            {hasChildren ? (
              <IconButton
                size="small"
                onClick={() => setOpen(!open)}
                aria-label={
                  open
                    ? t('delete.dependenciesTable.collapse')
                    : t('delete.dependenciesTable.expand')
                }
                sx={{
                  padding: '2px',
                  transform: open ? 'rotate(0deg)' : 'rotate(-90deg)',
                  transition: '0.3s',
                  marginLeft: '-6px',
                }}
              >
                <ExpandMoreIcon fontSize="small" />
              </IconButton>
            ) : (
              <Box sx={{ width: '22px' }} />
            )}
            <Tooltip title={row.name}>
              <span
                style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {row.name}
              </span>
            </Tooltip>
          </Box>
        </TableCell>

        {/* Type */}
        <TableCell sx={{ width: '15%', ...tBodyStyles }}>
          {t(`delete.dependenciesTable.types.${row.type}`)}
        </TableCell>

        {/* Creation Date */}
        <TableCell sx={{ width: '13%', ...tBodyStyles }}>{row.creationDate}</TableCell>

        {/* Last Updated */}
        <TableCell sx={{ width: '13%', ...tBodyStyles }}>{row.lastUpdated}</TableCell>

        {/* Actions */}
        <TableCell sx={{ width: '13%', ...tBodyStyles }}>
          <span
            style={{
              color: row.actions === 'disassociate' ? '#663C00' : '#AE0F19',
              textTransform: 'capitalize',
            }}
          >
            {t(`delete.dependenciesTable.actions.${row.actions}`)}
          </span>
        </TableCell>
      </TableRow>

      {/* Child rows */}
      {hasChildren &&
        open &&
        row.children!.map((child) => {
          return <PVCollapsibleTableRow key={child.id} row={child} level={level + 1} />;
        })}
    </>
  );
};

export const PVCollapsibleTable = ({ data }: PVCollapsibleTableProps) => {
  const { t } = useTranslation();
  const theme = useTheme();

  const tHeadStyles = {
    borderBottom: '1px solid #e0e0e0',
    ...theme.typography.bodyMediumBold,
  };

  const headerColumns = [
    { key: 'name', width: '29%', label: 'delete.dependenciesTable.headers.name' },
    { key: 'type', width: '13%', label: 'delete.dependenciesTable.headers.type' },
    { key: 'creationDate', width: '15%', label: 'delete.dependenciesTable.headers.creationDate' },
    { key: 'lastUpdated', width: '15%', label: 'delete.dependenciesTable.headers.lastUpdated' },
    { key: 'actions', width: '13%', label: 'delete.dependenciesTable.headers.actions' },
  ];

  return (
    <TableContainer
      component={Paper}
      data-testid="dependencies-table-container"
      sx={{
        border: '1px solid #e0e0e0',
        borderRadius: '8px',
        boxShadow: 'none',
        overflowX: 'hidden',
        overflowY: 'auto',
        backgroundColor: '#ffffffff',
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
        maxHeight: '500px',
      }}
    >
      <Table sx={{ tableLayout: 'fixed', width: '100%' }}>
        <TableHead sx={{ position: 'sticky', top: 0, zIndex: 1 }}>
          <TableRow sx={{ backgroundColor: theme.palette.grey[50] }}>
            {headerColumns.map((column) => (
              <TableCell key={column.key} sx={{ width: column.width, ...tHeadStyles }}>
                {t(column.label)}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody sx={{ paddingTop: '8px' }}>
          {data.map((row: TableRow) => (
            <PVCollapsibleTableRow key={row.id} row={row} level={0} />
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import {
  Box,
  Button,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { useState } from 'react';

export interface TableTreeItem {
  id: string;
  name: string;
  type: string;
  creationDate: string;
  lastUpdated: string;
  level?: number;
  children?: TableTreeItem[];
  onRemove?: (id: string) => void;
  onDisassociate?: (id: string) => void;
}

export interface TableTreeProps {
  data: TableTreeItem[];
  onRemove?: (id: string) => void;
  onDisassociate?: (id: string) => void;
}

interface CollapsibleRowProps {
  readonly row: TableTreeItem;
  readonly level: number;
  readonly onRemove?: (id: string) => void;
  readonly onDisassociate?: (id: string) => void;
  readonly isLastChild?: boolean;
  readonly parentLevels?: boolean[];
}

const TableTreeRow = ({
  row,
  level,
  onRemove,
  onDisassociate,
  isLastChild = false,
  parentLevels = [],
}: CollapsibleRowProps) => {
  const [open, setOpen] = useState(true);
  const hasChildren = row.children && row.children.length > 0;
  const isReport = row.type === 'Report';
  const actionLabel = isReport ? 'Disassociate' : 'Remove';

  return (
    <>
      <TableRow sx={{ backgroundColor: '#fff' }}>
        {/* Name with integrated arrow and indentation */}
        <TableCell
          sx={{
            width: 'auto',
            borderBottom: '1px solid #e0e0e0',
            paddingLeft: `${level * 20 + 16}px`,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            {/* Expansion arrow attached to the name */}
            {hasChildren ? (
              <IconButton
                size="small"
                onClick={() => setOpen(!open)}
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
            <span>{row.name}</span>
          </Box>
        </TableCell>

        {/* Type */}
        <TableCell sx={{ width: '15%', borderBottom: '1px solid #e0e0e0' }}>{row.type}</TableCell>

        {/* Creation Date */}
        <TableCell sx={{ width: '13%', borderBottom: '1px solid #e0e0e0' }}>
          {row.creationDate}
        </TableCell>

        {/* Last Updated */}
        <TableCell sx={{ width: '13%', borderBottom: '1px solid #e0e0e0' }}>
          {row.lastUpdated}
        </TableCell>

        {/* Actions */}
        <TableCell align="right" sx={{ width: '13%', borderBottom: '1px solid #e0e0e0' }}>
          <Button
            size="small"
            onClick={() => {
              if (isReport && onDisassociate) {
                onDisassociate(row.id);
              } else if (!isReport && onRemove) {
                onRemove(row.id);
              }
            }}
            sx={{
              color: isReport ? '#d4a574' : '#d32f2f',
              textTransform: 'none',
              fontSize: '0.875rem',
              '&:hover': {
                backgroundColor: isReport ? 'rgba(212, 165, 116, 0.08)' : 'rgba(211, 47, 47, 0.08)',
              },
            }}
          >
            {actionLabel}
          </Button>
        </TableCell>
      </TableRow>

      {/* Child rows */}
      {hasChildren &&
        open &&
        row.children!.map((child, index) => {
          return (
            <TableTreeRow
              key={child.id}
              row={child}
              level={level + 1}
              onRemove={onRemove}
              onDisassociate={onDisassociate}
              isLastChild={index === row.children!.length - 1}
              parentLevels={[]}
            />
          );
        })}
    </>
  );
};

export const TableTree = ({ data, onRemove, onDisassociate }: any) => {
  return (
    <TableContainer
      component={Paper}
      sx={{
        border: '1px solid #e0e0e0',
        borderRadius: '8px',
        boxShadow: 'none',
        overflow: 'hidden',
      }}
    >
      <Table sx={{ tableLayout: 'fixed', width: '100%' }}>
        <TableHead>
          <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
            <TableCell sx={{ width: 'auto', borderBottom: '2px solid #e0e0e0' }}>Name</TableCell>
            <TableCell sx={{ width: '15%', borderBottom: '2px solid #e0e0e0' }}>Type</TableCell>
            <TableCell sx={{ width: '13%', borderBottom: '2px solid #e0e0e0' }}>
              Creation Date
            </TableCell>
            <TableCell sx={{ width: '13%', borderBottom: '2px solid #e0e0e0' }}>
              Last Updated
            </TableCell>
            <TableCell sx={{ width: '13%', borderBottom: '2px solid #e0e0e0' }} align="right">
              Actions
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {data.map((row: TableTreeItem, index: number) => (
            <TableTreeRow
              key={row.id}
              row={row}
              level={0}
              onRemove={onRemove}
              onDisassociate={onDisassociate}
              isLastChild={index === data.length - 1}
              parentLevels={[]}
            />
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */

export const detailsTableStyles = {
  container: {
    border: '1px solid #D2D7DB',
    borderRadius: '8px',
    backgroundColor: '#F6F8FA',
    padding: '16px',
  },
  title: {
    fontWeight: 600,
    fontSize: '14px',
    color: '#3C4245',
    marginBottom: '12px',
  },
  headerCell: {
    fontWeight: 700,
    fontSize: '14px',
    color: '#3C4245',
    backgroundColor: '#F0F2F5',
    padding: '8px',
    borderBottom: '1px solid #D2D7DB',
  },
  dataCell: {
    fontWeight: 400,
    fontSize: '14px',
    color: '#696F72',
    padding: '8px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  tableContainer: {
    border: '1px solid #D2D7DB',
    borderRadius: '8px',
    backgroundColor: '#FFFFFF',
  },
} as const;

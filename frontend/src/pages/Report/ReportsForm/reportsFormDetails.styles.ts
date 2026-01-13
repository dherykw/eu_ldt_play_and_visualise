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
    width: '100%',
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

export const detailsLayoutStyles = {
  mainContainer: {
    mb: 3,
    mt: '24px',
  },
  flexContainer: {
    display: 'flex',
    gap: 2,
    flexDirection: { xs: 'column', md: 'column', lg: 'row' },
    alignItems: { xs: 'center', lg: 'flex-start' },
  },
  leftColumn: {
    flex: { xs: '0 0 auto', lg: '1 1 50%' },
    width: { xs: '100%', lg: 'auto' },
    minWidth: 0,
  },
  rightColumn: {
    flex: { xs: '0 0 auto', lg: '1 1 50%' },
    width: { xs: '100%', lg: 'auto' },
    minWidth: 0,
  },
  sectionTitle: {
    fontWeight: 700,
    fontSize: '16px',
    color: '#52585B',
    mb: '24px',
  },
  informationTable: {
    width: '100%',
    height: 'auto',
    maxHeight: '240px',
    border: '1px solid #D2D7DB',
    borderRadius: '8px',
  },
  mapImageContainer: {
    width: '100%',
    height: { xs: '200px', sm: '266px', md: '266px', lg: 'auto' },
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: { xs: 'hidden', sm: 'hidden', md: 'hidden', lg: 'visible' },
    borderRadius: '8px',
    border: '1px solid #ccc',
  },
  mapImage: {
    width: '100%',
    height: { xs: '100%', sm: '100%', md: '100%', lg: 'auto' },
    maxWidth: '100%',
    maxHeight: '100%',
    objectFit: { xs: 'cover', sm: 'cover', md: 'cover', lg: 'contain' },
    borderRadius: '8px',
  },
} as const;

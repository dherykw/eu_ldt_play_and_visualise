// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { fireEvent, render, screen } from '@testing-library/react';
import {
  PVCollapsibleTable,
  TableRow,
} from '../../../../src/components/PVCollapsibleTable/PVCollapsibleTable';

describe('PVCollapsibleTable', () => {
  const mockTableRows: TableRow[] = [
    {
      id: 'row-1',
      name: 'Data Source 1',
      type: 'dataSource',
      creationDate: '2024-01-01',
      lastUpdated: '2024-01-02',
      actions: 'disassociate',
    },
    {
      id: 'row-2',
      name: 'Data Source 2',
      type: 'dataSource',
      creationDate: '2024-01-03',
      lastUpdated: '2024-01-04',
      actions: 'remove',
    },
  ];

  it('renders table with correct headers', () => {
    render(<PVCollapsibleTable data={mockTableRows} />);

    expect(screen.getByText('delete.dependenciesTable.headers.name')).toBeInTheDocument();
    expect(screen.getByText('delete.dependenciesTable.headers.type')).toBeInTheDocument();
    expect(screen.getByText('delete.dependenciesTable.headers.creationDate')).toBeInTheDocument();
    expect(screen.getByText('delete.dependenciesTable.headers.lastUpdated')).toBeInTheDocument();
    expect(screen.getByText('delete.dependenciesTable.headers.actions')).toBeInTheDocument();
  });

  it('renders all data rows', () => {
    render(<PVCollapsibleTable data={mockTableRows} />);

    expect(screen.getByText('Data Source 1')).toBeInTheDocument();
    expect(screen.getByText('Data Source 2')).toBeInTheDocument();
  });

  it('renders creation date correctly', () => {
    render(<PVCollapsibleTable data={mockTableRows} />);

    expect(screen.getByText('2024-01-01')).toBeInTheDocument();
    expect(screen.getByText('2024-01-03')).toBeInTheDocument();
  });

  it('renders last updated date correctly', () => {
    render(<PVCollapsibleTable data={mockTableRows} />);

    expect(screen.getByText('2024-01-02')).toBeInTheDocument();
    expect(screen.getByText('2024-01-04')).toBeInTheDocument();
  });

  it('renders action type correctly', () => {
    render(<PVCollapsibleTable data={mockTableRows} />);

    // Actions are translated, so we search for the translation key
    expect(screen.getByText('delete.dependenciesTable.actions.disassociate')).toBeInTheDocument();
    expect(screen.getByText('delete.dependenciesTable.actions.remove')).toBeInTheDocument();
  });

  it('renders empty table when data is empty', () => {
    const { container } = render(<PVCollapsibleTable data={[]} />);

    expect(screen.getByText('delete.dependenciesTable.headers.name')).toBeInTheDocument();
    // Table should exist with thead and tbody
    const table = container.querySelector('table');
    expect(table).toBeInTheDocument();
  });

  it('renders nested children when available', () => {
    const dataWithChildren: TableRow[] = [
      {
        id: 'parent-1',
        name: 'Parent Item',
        type: 'dataSource',
        creationDate: '2024-01-01',
        lastUpdated: '2024-01-02',
        actions: 'disassociate',
        children: [
          {
            id: 'child-1',
            name: 'Child Item 1',
            type: 'dataLayer',
            creationDate: '2024-01-01',
            lastUpdated: '2024-01-02',
            actions: 'remove',
          },
          {
            id: 'child-2',
            name: 'Child Item 2',
            type: 'dataLayer',
            creationDate: '2024-01-01',
            lastUpdated: '2024-01-02',
            actions: 'remove',
          },
        ],
      },
    ];

    render(<PVCollapsibleTable data={dataWithChildren} />);

    expect(screen.getByText('Parent Item')).toBeInTheDocument();
    expect(screen.getByText('Child Item 1')).toBeInTheDocument();
    expect(screen.getByText('Child Item 2')).toBeInTheDocument();
  });

  it('toggles children visibility when expand button is clicked', () => {
    const dataWithChildren: TableRow[] = [
      {
        id: 'parent-1',
        name: 'Parent Item',
        type: 'dataSource',
        creationDate: '2024-01-01',
        lastUpdated: '2024-01-02',
        actions: 'disassociate',
        children: [
          {
            id: 'child-1',
            name: 'Child Item',
            type: 'dataLayer',
            creationDate: '2024-01-01',
            lastUpdated: '2024-01-02',
            actions: 'remove',
          },
        ],
      },
    ];

    render(<PVCollapsibleTable data={dataWithChildren} />);

    expect(screen.getByText('Child Item')).toBeInTheDocument();

    const expandButton = screen.getByRole('button');
    fireEvent.click(expandButton);

    expect(screen.queryByText('Child Item')).not.toBeInTheDocument();
  });

  it('does not show expand button for items without children', () => {
    const dataWithoutChildren: TableRow[] = [
      {
        id: 'row-1',
        name: 'Item Without Children',
        type: 'dataSource',
        creationDate: '2024-01-01',
        lastUpdated: '2024-01-02',
        actions: 'disassociate',
      },
    ];

    const { container } = render(<PVCollapsibleTable data={dataWithoutChildren} />);

    const expandButtons = container.querySelectorAll('button');
    expect(expandButtons.length).toBe(0);
  });

  it('renders item with empty children array', () => {
    const dataWithEmptyChildren: TableRow[] = [
      {
        id: 'row-1',
        name: 'Item With Empty Children',
        type: 'dataSource',
        creationDate: '2024-01-01',
        lastUpdated: '2024-01-02',
        actions: 'disassociate',
        children: [],
      },
    ];

    render(<PVCollapsibleTable data={dataWithEmptyChildren} />);

    expect(screen.getByText('Item With Empty Children')).toBeInTheDocument();
  });

  it('displays different colors for different action types', () => {
    const dataWithActions: TableRow[] = [
      {
        id: 'row-1',
        name: 'Item 1',
        type: 'dataSource',
        creationDate: '2024-01-01',
        lastUpdated: '2024-01-02',
        actions: 'disassociate',
      },
      {
        id: 'row-2',
        name: 'Item 2',
        type: 'dataSource',
        creationDate: '2024-01-01',
        lastUpdated: '2024-01-02',
        actions: 'remove',
      },
    ];

    const { container } = render(<PVCollapsibleTable data={dataWithActions} />);

    const actionSpans = container.querySelectorAll('span[style*="capitalize"]');
    const disassociateSpan = Array.from(actionSpans).find((span) =>
      span.textContent?.includes('disassociate'),
    );
    const removeSpan = Array.from(actionSpans).find((span) => span.textContent?.includes('remove'));

    expect(disassociateSpan).toHaveStyle('color: rgb(102, 60, 0)');
    expect(removeSpan).toHaveStyle('color: rgb(174, 15, 25)');
  });

  it('renders deeply nested children correctly', () => {
    const deeplyNestedData: TableRow[] = [
      {
        id: 'level-0',
        name: 'Level 0',
        type: 'dataSource',
        creationDate: '2024-01-01',
        lastUpdated: '2024-01-02',
        actions: 'disassociate',
        children: [
          {
            id: 'level-1',
            name: 'Level 1',
            type: 'dataLayer',
            creationDate: '2024-01-01',
            lastUpdated: '2024-01-02',
            actions: 'remove',
            children: [
              {
                id: 'level-2',
                name: 'Level 2',
                type: 'map',
                creationDate: '2024-01-01',
                lastUpdated: '2024-01-02',
                actions: 'disassociate',
              },
            ],
          },
        ],
      },
    ];

    render(<PVCollapsibleTable data={deeplyNestedData} />);

    expect(screen.getByText('Level 0')).toBeInTheDocument();
    expect(screen.getByText('Level 1')).toBeInTheDocument();
    expect(screen.getByText('Level 2')).toBeInTheDocument();
  });

  it('handles rows without optional fields', () => {
    const rowsWithoutOptionalFields: TableRow[] = [
      {
        id: 'row-1',
        name: 'Item Without Actions',
        type: 'dataSource',
        creationDate: '2024-01-01',
        lastUpdated: '2024-01-02',
      },
    ];

    render(<PVCollapsibleTable data={rowsWithoutOptionalFields} />);

    expect(screen.getByText('Item Without Actions')).toBeInTheDocument();
  });

  it('renders rows with different types', () => {
    const rowsWithDifferentTypes: TableRow[] = [
      {
        id: 'ds-1',
        name: 'Data Source',
        type: 'dataSource',
        creationDate: '2024-01-01',
        lastUpdated: '2024-01-02',
        actions: 'disassociate',
      },
      {
        id: 'dl-1',
        name: 'Data Layer',
        type: 'dataLayer',
        creationDate: '2024-01-01',
        lastUpdated: '2024-01-02',
        actions: 'remove',
      },
      {
        id: 'map-1',
        name: 'Map',
        type: 'map',
        creationDate: '2024-01-01',
        lastUpdated: '2024-01-02',
        actions: 'disassociate',
      },
    ];

    render(<PVCollapsibleTable data={rowsWithDifferentTypes} />);

    expect(screen.getByText('Data Source')).toBeInTheDocument();
    expect(screen.getByText('Data Layer')).toBeInTheDocument();
    expect(screen.getByText('Map')).toBeInTheDocument();
  });

  it('maintains correct padding for nested items at different levels', () => {
    const dataWithMultipleLevels: TableRow[] = [
      {
        id: 'level-0',
        name: 'Level 0',
        type: 'dataSource',
        creationDate: '2024-01-01',
        lastUpdated: '2024-01-02',
        actions: 'disassociate',
        level: 0,
        children: [
          {
            id: 'level-1',
            name: 'Level 1',
            type: 'dataLayer',
            creationDate: '2024-01-01',
            lastUpdated: '2024-01-02',
            actions: 'remove',
            level: 1,
          },
        ],
      },
    ];

    const { container } = render(<PVCollapsibleTable data={dataWithMultipleLevels} />);

    const cells = container.querySelectorAll('td');
    expect(cells[0]).toHaveStyle({ paddingLeft: '16px' });
  });
});

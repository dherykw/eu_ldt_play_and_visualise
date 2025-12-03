// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { DragEndEvent } from '@dnd-kit/core';
import { fireEvent, render, screen } from '@testing-library/react';
import ReportsFormList from '../../../../../../src/pages/Report/ReportsForm/shared/ReportsFormList';
import { MapError } from '../../../../../../src/components/Maps/maps.interfaces';

jest.mock('@dnd-kit/core', () => ({
  DndContext: ({
    children,
    onDragEnd,
  }: {
    readonly children: React.ReactNode;
    readonly onDragEnd: (event: DragEndEvent) => void;
  }) => (
    <div data-testid="dnd-context">
      {children}
      <button
        type="button"
        data-testid="simulate-drag-end"
        onClick={() => {
          onDragEnd({
            active: { id: '1' },
            over: { id: '2' },
          } as unknown as DragEndEvent);
        }}
      >
        Simulate Drag
      </button>
    </div>
  ),
  useSensor: jest.fn(),
  useSensors: jest.fn(),
  PointerSensor: jest.fn(),
  KeyboardSensor: jest.fn(),
  closestCenter: jest.fn(),
}));

jest.mock('@dnd-kit/sortable', () => ({
  SortableContext: ({ children }: { readonly children: React.ReactNode }) => (
    <div data-testid="sortable-context">{children}</div>
  ),
  sortableKeyboardCoordinates: jest.fn(),
  verticalListSortingStrategy: jest.fn(),
}));

jest.mock('../../../../../../src/pages/Report/ReportsForm/shared/ReportsSortableItem', () => ({
  __esModule: true,
  default: jest.fn(({ name, onRemove }) => (
    <div data-testid="sortable-item">
      <span>{name}</span>
      <button type="button" data-testid={`remove-${name}`} onClick={onRemove}>
        Remove
      </button>
    </div>
  )),
}));

describe('ReportsFormList', () => {
  const mockLayers = [
    { id: '1', name: 'Layer 1' },
    { id: '2', name: 'Layer 2' },
  ];
  const mockErrors: MapError[] = [];
  const mockOnReorder = jest.fn();
  const mockOnRemove = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the list container', () => {
    render(
      <ReportsFormList
        layers={mockLayers}
        errors={mockErrors}
        onReorder={mockOnReorder}
        onRemove={mockOnRemove}
      />,
    );
    expect(screen.getByTestId('reports-form-layers-list')).toBeInTheDocument();
  });

  it('renders the DndContext and SortableContext', () => {
    render(
      <ReportsFormList
        layers={mockLayers}
        errors={mockErrors}
        onReorder={mockOnReorder}
        onRemove={mockOnRemove}
      />,
    );
    expect(screen.getByTestId('dnd-context')).toBeInTheDocument();
    expect(screen.getByTestId('sortable-context')).toBeInTheDocument();
  });

  it('renders the correct number of sortable items', () => {
    render(
      <ReportsFormList
        layers={mockLayers}
        errors={mockErrors}
        onReorder={mockOnReorder}
        onRemove={mockOnRemove}
      />,
    );
    const items = screen.getAllByTestId('sortable-item');
    expect(items).toHaveLength(mockLayers.length);
    expect(screen.getByText('Layer 1')).toBeInTheDocument();
    expect(screen.getByText('Layer 2')).toBeInTheDocument();
  });

  it('calls onRemove with the correct id when remove button is clicked', () => {
    render(
      <ReportsFormList
        layers={mockLayers}
        errors={mockErrors}
        onReorder={mockOnReorder}
        onRemove={mockOnRemove}
      />,
    );

    const removeBtn = screen.getByTestId('remove-Layer 1');
    fireEvent.click(removeBtn);

    expect(mockOnRemove).toHaveBeenCalledTimes(1);
    expect(mockOnRemove).toHaveBeenCalledWith('1');
  });

  it('calls onReorder when drag ends with different active and over ids', () => {
    render(
      <ReportsFormList
        layers={mockLayers}
        errors={mockErrors}
        onReorder={mockOnReorder}
        onRemove={mockOnRemove}
      />,
    );

    const simulateDragBtn = screen.getByTestId('simulate-drag-end');
    fireEvent.click(simulateDragBtn);

    expect(mockOnReorder).toHaveBeenCalledTimes(1);
    expect(mockOnReorder).toHaveBeenCalledWith('1', '2');
  });

  it('renders correctly with empty layers list', () => {
    render(
      <ReportsFormList
        layers={[]}
        errors={mockErrors}
        onReorder={mockOnReorder}
        onRemove={mockOnRemove}
      />,
    );
    const items = screen.queryAllByTestId('sortable-item');
    expect(items).toHaveLength(0);
  });
});

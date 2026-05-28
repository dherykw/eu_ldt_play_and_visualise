// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useSortable } from '@dnd-kit/sortable';
import { render, screen } from '@testing-library/react';
import { BatchExecutionsProvider } from '../../../../../src/components/PVBatchGeneral/BatchExecutionsContext';
import { MapLayer } from '../../../../../src/models/maps.model';
import MapsSortableFormItem from '../../../../../src/pages/Maps/MapsForms/MapsSortableFormItem';

jest.mock('@dnd-kit/sortable', () => ({
  useSortable: jest.fn(),
}));

const mockUseSortable = useSortable as jest.Mock;

const layer = {
  id: '1234',
  configuration: {
    name: 'Test layer',
    type: '',
    opacity: 100,
  },
};

describe('MapsSortableFormItem', () => {
  beforeEach(() => {
    mockUseSortable.mockReturnValue({
      attributes: {
        'data-dnd-kit-draggable': 'true',
        tabIndex: 0,
      },
      listeners: {},
      setNodeRef: jest.fn(),
      transform: null,
      transition: null,
      isDragging: false,
    });
  });

  it('should render MapsFormItem with provided props', () => {
    render(
      <MapsSortableFormItem
        id="sortable-item-1"
        name="Sortable Test Item"
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );
    expect(screen.getByText('Sortable Test Item')).toBeInTheDocument();
  });

  it('should apply dragging styles when isDragging is true', () => {
    mockUseSortable.mockReturnValue({
      attributes: {
        'data-dnd-kit-draggable': 'true',
        tabIndex: 0,
      },
      listeners: {},
      setNodeRef: jest.fn(),
      transform: { x: 0, y: 0, scaleX: 1, scaleY: 1 },
      transition: 'transform 250ms ease',
      isDragging: true,
    });

    render(
      <MapsSortableFormItem
        id="sortable-item-2"
        name="Dragging Item"
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );

    const sortableBox = screen
      .getByText('Dragging Item')
      .closest('[data-dnd-kit-draggable="true"]');
    expect(sortableBox).toHaveStyle('opacity: 0.5');
    expect(sortableBox).toHaveStyle('z-index: 10');
    expect(sortableBox).toHaveStyle('background-color: #e0e0e0');
  });

  it('should not apply dragging styles when isDragging is false', () => {
    mockUseSortable.mockReturnValue({
      attributes: {
        'data-dnd-kit-draggable': 'true',
        tabIndex: 0,
      },
      listeners: {},
      setNodeRef: jest.fn(),
      transform: null,
      transition: null,
      isDragging: false,
    });

    render(
      <MapsSortableFormItem
        id="sortable-item-3"
        name="Non-Dragging Item"
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );

    const sortableBox = screen
      .getByText('Non-Dragging Item')
      .closest('[data-dnd-kit-draggable="true"]');
    expect(sortableBox).toHaveStyle('opacity: 1');
    expect(sortableBox).toHaveStyle('z-index: auto');
    expect(sortableBox).toHaveStyle('background-color: transparent');
  });

  it('should pass the ref to the Box component', () => {
    const setNodeRefMock = jest.fn();
    mockUseSortable.mockReturnValue({
      attributes: {
        'data-dnd-kit-draggable': 'true',
        tabIndex: 0,
      },
      listeners: {},
      setNodeRef: setNodeRefMock,
      transform: null,
      transition: null,
      isDragging: false,
    });

    render(
      <MapsSortableFormItem
        id="sortable-item-4"
        name="Ref Test Item"
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );
    expect(setNodeRefMock).toHaveBeenCalled();
  });

  it('should pass attributes and listeners to the Box component, excluding role', () => {
    const mockAttributes = {
      'data-dnd-kit-draggable': 'true',
      role: 'button',
      tabIndex: 0,
    };
    const mockListeners = {
      onMouseDown: jest.fn(),
      onTouchStart: jest.fn(),
    };

    mockUseSortable.mockReturnValue({
      attributes: mockAttributes,
      listeners: mockListeners,
      setNodeRef: jest.fn(),
      transform: null,
      transition: null,
      isDragging: false,
    });

    render(
      <MapsSortableFormItem
        id="sortable-item-5"
        name="Attributes Test Item"
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );

    const sortableBox = screen
      .getByText('Attributes Test Item')
      .closest('[data-dnd-kit-draggable="true"]');
    expect(sortableBox).toHaveAttribute('tabindex', '0');
    expect(sortableBox).not.toHaveAttribute('role', 'button');
  });

  it('should pass batchData prop to MapsFormItem', () => {
    const batchData = [
      {
        id: '1234',
        batch: {
          parameters: [{ id: 'p1', name: 'param1', type: 'number', unit: 'm', values: ['1'] }],
          executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
        },
      },
    ];

    render(
      <BatchExecutionsProvider>
        <MapsSortableFormItem
          id="sortable-item-batch"
          name="Batch Test Item"
          errors={[]}
          record={layer as MapLayer}
          actions={[]}
          isReadOnly={false}
          batchData={batchData}
        />
      </BatchExecutionsProvider>,
    );
    expect(screen.getByText('Batch Test Item')).toBeInTheDocument();
    expect(screen.getByAltText('sliders')).toBeInTheDocument();
  });
});

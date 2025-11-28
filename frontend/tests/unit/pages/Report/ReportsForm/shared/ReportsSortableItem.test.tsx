// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render, screen } from '@testing-library/react';
import { useSortable } from '@dnd-kit/sortable';
import ReportsSortableItem from '../../../../../../src/pages/Report/ReportsForm/shared/ReportsSortableItem';

jest.mock('@dnd-kit/sortable', () => ({
  useSortable: jest.fn(),
}));

jest.mock('../../../../../../src/pages/Report/ReportsForm/shared/ReportsFormItem', () => ({
  __esModule: true,
  default: jest.fn(({ name }) => <div data-testid="mock-child">{name}</div>),
}));

const mockUseSortable = useSortable as jest.Mock;

describe('ReportsSortableItem', () => {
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
    jest.clearAllMocks();
  });

  const defaultProps = {
    id: 'test-id',
    name: 'Test Layer',
    onRemove: jest.fn(),
    errors: [],
  };

  it('should render ReportsFormItem with provided props', () => {
    render(
      <ReportsSortableItem
        id={defaultProps.id}
        name={defaultProps.name}
        onRemove={defaultProps.onRemove}
        errors={defaultProps.errors}
      />,
    );
    expect(screen.getByText('Test Layer')).toBeInTheDocument();
  });

  it('should apply dragging styles when isDragging is true', () => {
    mockUseSortable.mockReturnValue({
      attributes: {
        'data-dnd-kit-draggable': 'true',
        tabIndex: 0,
      },
      listeners: {},
      setNodeRef: jest.fn(),
      transform: { x: 10, y: 20, scaleX: 1, scaleY: 1 },
      transition: 'transform 250ms ease',
      isDragging: true,
    });

    render(
      <ReportsSortableItem
        id={defaultProps.id}
        name={defaultProps.name}
        onRemove={defaultProps.onRemove}
        errors={defaultProps.errors}
      />,
    );

    const sortableBox = screen.getByText('Test Layer').closest('[data-dnd-kit-draggable="true"]');
    expect(sortableBox).toHaveStyle('opacity: 0.5');
    expect(sortableBox).toHaveStyle('z-index: 10');
    expect(sortableBox).toHaveStyle('cursor: grabbing');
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
      <ReportsSortableItem
        id={defaultProps.id}
        name={defaultProps.name}
        onRemove={defaultProps.onRemove}
        errors={defaultProps.errors}
      />,
    );

    const sortableBox = screen.getByText('Test Layer').closest('[data-dnd-kit-draggable="true"]');
    expect(sortableBox).toHaveStyle('opacity: 1');
    expect(sortableBox).toHaveStyle('z-index: auto');
    expect(sortableBox).toHaveStyle('cursor: grab');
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
      <ReportsSortableItem
        id={defaultProps.id}
        name={defaultProps.name}
        onRemove={defaultProps.onRemove}
        errors={defaultProps.errors}
      />,
    );
    expect(setNodeRefMock).toHaveBeenCalled();
  });

  it('should pass attributes and listeners to the Box component without filtering role', () => {
    const mockAttributes = {
      'data-dnd-kit-draggable': 'true',
      role: 'button',
      tabIndex: 0,
    };
    const mockListeners = {
      onMouseDown: jest.fn(),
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
      <ReportsSortableItem
        id={defaultProps.id}
        name={defaultProps.name}
        onRemove={defaultProps.onRemove}
        errors={defaultProps.errors}
      />,
    );

    const sortableBox = screen.getByText('Test Layer').closest('[data-dnd-kit-draggable="true"]');
    expect(sortableBox).toHaveAttribute('role', 'button');
    expect(sortableBox).toHaveAttribute('tabindex', '0');
  });
});

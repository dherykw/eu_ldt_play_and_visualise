// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { fireEvent, render, screen } from '@testing-library/react';
import ListCard from '../../../src/components/KanbanView/ListCard';
import { PVActionsMenuItem } from '../../../src/components/PVDataGrid/PVActionsMenu';

interface MockListCardItem {
  id: string | number;
  name: string;
  description?: string;
  imageUrl?: string;
}

interface MockBaseModel {
  id: string | number;
}

jest.mock('../../../src/components/PVDataGrid/PVActionsMenu', () => ({
  __esModule: true,
  default: jest.fn(
    <T extends MockBaseModel>({
      record,
      actions,
    }: {
      record: T;
      actions: PVActionsMenuItem<T>[];
    }) => (
      <div data-testid="pv-actions-menu">
        {actions.map((action: PVActionsMenuItem<T>) => (
          <button
            key={action.label}
            type="button"
            onClick={() => action.onClick(record)}
            data-testid={`${action.label.toLowerCase().replace('common.', '')}-button`}
          >
            {action.label}
          </button>
        ))}
      </div>
    ),
  ),
  createDefaultPVActions: jest.fn((t, onEdit, onRemove) => {
    const actions: PVActionsMenuItem<MockListCardItem>[] = [];
    if (onEdit) {
      actions.push({
        label: t('common.edit'),
        icon: EditOutlinedIcon,
        onClick: onEdit,
      });
    }
    if (onRemove) {
      actions.push({
        label: t('common.remove'),
        icon: DeleteOutlinedIcon,
        onClick: onRemove,
      });
    }
    return actions;
  }),
}));

describe('ListCard', () => {
  const mockCard: MockListCardItem = {
    id: '1',
    name: 'Test Card',
    description: 'This is a test description.',
    imageUrl: 'https://example.com/image.jpg',
  };

  const mockOnEdit = jest.fn();
  const mockOnRemove = jest.fn();
  const mockHandleOpenShowMap = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders card details correctly', () => {
    render(
      <ListCard
        card={mockCard}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        handleOpenShowMap={mockHandleOpenShowMap}
      />,
    );

    expect(screen.getByText('common.information')).toBeInTheDocument();
    expect(screen.getByText('Test Card')).toBeInTheDocument();
    expect(screen.getByText('This is a test description.')).toBeInTheDocument();
    expect(screen.getByAltText('Map for Test Card')).toBeInTheDocument();
    expect(screen.getByText('common.open')).toBeInTheDocument();
  });

  it('calls onEdit when edit button is clicked', () => {
    render(
      <ListCard
        card={mockCard}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        handleOpenShowMap={mockHandleOpenShowMap}
      />,
    );

    const editButton = screen.getByTestId('edit-button');
    fireEvent.click(editButton);

    expect(mockOnEdit).toHaveBeenCalledTimes(1);
    expect(mockOnEdit).toHaveBeenCalledWith(mockCard);
  });

  it('calls onRemove when remove button is clicked', () => {
    render(
      <ListCard
        card={mockCard}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        handleOpenShowMap={mockHandleOpenShowMap}
      />,
    );

    const removeButton = screen.getByTestId('remove-button');
    fireEvent.click(removeButton);

    expect(mockOnRemove).toHaveBeenCalledTimes(1);
    expect(mockOnRemove).toHaveBeenCalledWith(mockCard);
  });

  it('calls handleOpenShowMap when open button is clicked', () => {
    render(
      <ListCard
        card={mockCard}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        handleOpenShowMap={mockHandleOpenShowMap}
      />,
    );

    const openButton = screen.getByText('common.open');
    fireEvent.click(openButton);

    expect(mockHandleOpenShowMap).toHaveBeenCalledTimes(1);
    expect(mockHandleOpenShowMap).toHaveBeenCalledWith(mockCard);
  });
});

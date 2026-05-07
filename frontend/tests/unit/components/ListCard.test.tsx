// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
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
  scope?: string;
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
            onClick={(e) => {
              e.stopPropagation();
              action.onClick(record);
            }}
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
    scope: 'PUBLIC',
  };

  const mockOnEdit = jest.fn();
  const mockOnRemove = jest.fn();
  const mockOnReports = jest.fn();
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
        isUserLoggedIn={true}
        allowReports={false}
      />,
    );

    expect(screen.getByText('domains.maps.scopeTypes.PUBLIC')).toBeInTheDocument();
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
        isUserLoggedIn={true}
        allowReports={false}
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
        isUserLoggedIn={true}
        allowReports={false}
      />,
    );

    const removeButton = screen.getByTestId('remove-button');
    fireEvent.click(removeButton);

    expect(mockOnRemove).toHaveBeenCalledTimes(1);
    expect(mockOnRemove).toHaveBeenCalledWith(mockCard);
  });

  it('calls onReports when reports button is clicked', () => {
    render(
      <ListCard
        card={mockCard}
        actions={{
          onEdit: mockOnEdit,
          onRemove: mockOnRemove,
          onReports: mockOnReports,
        }}
        handleOpenShowMap={mockHandleOpenShowMap}
        isUserLoggedIn={true}
        allowReports={true}
      />,
    );

    const reportsButton = screen.getByTestId('reports-button');
    fireEvent.click(reportsButton);

    expect(mockOnReports).toHaveBeenCalledTimes(1);
    expect(mockOnReports).toHaveBeenCalledWith(mockCard);
  });

  it('calls handleOpenShowMap when open button is clicked', () => {
    render(
      <ListCard
        card={mockCard}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        handleOpenShowMap={mockHandleOpenShowMap}
        isUserLoggedIn={true}
        allowReports={false}
      />,
    );

    const openButton = screen.getByText('common.open');
    fireEvent.click(openButton);

    expect(mockHandleOpenShowMap).toHaveBeenCalledTimes(1);
    expect(mockHandleOpenShowMap).toHaveBeenCalledWith(mockCard);
  });

  it('calls handleOpenShowMap when the card body is clicked', () => {
    render(
      <ListCard
        card={mockCard}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        handleOpenShowMap={mockHandleOpenShowMap}
        isUserLoggedIn={true}
        allowReports={false}
      />,
    );

    const cardDescription = screen.getByText('This is a test description.');
    fireEvent.click(cardDescription);

    expect(mockHandleOpenShowMap).toHaveBeenCalledTimes(1);
    expect(mockHandleOpenShowMap).toHaveBeenCalledWith(mockCard);
  });

  it('prevents opening the map when clicking on the header area', () => {
    render(
      <ListCard
        card={mockCard}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        handleOpenShowMap={mockHandleOpenShowMap}
        isUserLoggedIn={true}
        allowReports={false}
      />,
    );

    const headerElement = screen.getByText('domains.maps.scopeTypes.PUBLIC');
    fireEvent.click(headerElement);

    expect(mockHandleOpenShowMap).not.toHaveBeenCalled();
  });

  it('renders default image and handles missing description when properties are undefined', () => {
    const incompleteCard: MockListCardItem = {
      id: '2',
      name: 'Incomplete Card',
    };

    render(
      <ListCard
        card={incompleteCard}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }}
        handleOpenShowMap={mockHandleOpenShowMap}
        isUserLoggedIn={true}
        allowReports={false}
      />,
    );

    const image = screen.getByAltText('Map for Incomplete Card');
    expect(image).toHaveAttribute('src', '/images/default-map.png');

    expect(screen.queryByText('This is a test description.')).not.toBeInTheDocument();
  });

  it('renders with only onEdit action when other actions are not provided', () => {
    render(
      <ListCard
        card={mockCard}
        actions={{ onEdit: mockOnEdit }}
        handleOpenShowMap={mockHandleOpenShowMap}
        isUserLoggedIn={true}
        allowReports={false}
      />,
    );

    expect(screen.getByTestId('edit-button')).toBeInTheDocument();
    expect(screen.queryByTestId('reports-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('remove-button')).not.toBeInTheDocument();
  });

  it('renders with only onReports action when other actions are not provided', () => {
    render(
      <ListCard
        card={mockCard}
        actions={{ onReports: mockOnReports }}
        handleOpenShowMap={mockHandleOpenShowMap}
        isUserLoggedIn={true}
        allowReports={true}
      />,
    );

    expect(screen.getByTestId('reports-button')).toBeInTheDocument();
    expect(screen.queryByTestId('edit-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('remove-button')).not.toBeInTheDocument();
  });

  it('renders with only onRemove action when other actions are not provided', () => {
    render(
      <ListCard
        card={mockCard}
        actions={{ onRemove: mockOnRemove }}
        handleOpenShowMap={mockHandleOpenShowMap}
        isUserLoggedIn={true}
        allowReports={false}
      />,
    );

    expect(screen.getByTestId('remove-button')).toBeInTheDocument();
    expect(screen.queryByTestId('edit-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('reports-button')).not.toBeInTheDocument();
  });

  it('renders without any action buttons when actions object is empty', () => {
    render(
      <ListCard
        card={mockCard}
        actions={{}}
        handleOpenShowMap={mockHandleOpenShowMap}
        isUserLoggedIn={true}
        allowReports={false}
      />,
    );

    expect(screen.queryByTestId('edit-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('reports-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('remove-button')).not.toBeInTheDocument();
  });

  it('does not render edit and remove buttons when isUserLoggedIn is false', () => {
    render(
      <ListCard
        card={mockCard}
        actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove, onReports: mockOnReports }}
        handleOpenShowMap={mockHandleOpenShowMap}
        isUserLoggedIn={false}
        allowReports={true}
      />,
    );

    expect(screen.queryByTestId('edit-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('remove-button')).not.toBeInTheDocument();
    expect(screen.getByTestId('reports-button')).toBeInTheDocument();
  });

  it('renders scope chip with correct label based on card scope', () => {
    const privateCard: MockListCardItem = {
      id: '3',
      name: 'Private Card',
      scope: 'PRIVATE',
    };

    render(
      <ListCard
        card={privateCard}
        actions={{ onEdit: mockOnEdit }}
        handleOpenShowMap={mockHandleOpenShowMap}
        isUserLoggedIn={true}
        allowReports={false}
      />,
    );

    expect(screen.getByText('domains.maps.scopeTypes.PRIVATE')).toBeInTheDocument();
  });
});

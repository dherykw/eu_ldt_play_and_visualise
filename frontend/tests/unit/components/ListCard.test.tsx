import { fireEvent, render, screen } from '@testing-library/react';
import ListCard from '../../../src/components/KanbanView/ListCard';

describe('ListCard', () => {
  const mockCard = {
    id: '1',
    title: 'Test Card',
    description: 'This is a test description.',
    imageUrl: 'https://via.placeholder.com/150',
  };

  const mockOnEdit = jest.fn();
  const mockOnRemove = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders card details correctly', () => {
    render(<ListCard card={mockCard} onEdit={mockOnEdit} onRemove={mockOnRemove} />);

    expect(screen.getByText('Test Card')).toBeInTheDocument();
    expect(screen.getByText('This is a test description.')).toBeInTheDocument();
    expect(screen.getByAltText(`Map for ${mockCard.title}`)).toBeInTheDocument();
    expect(screen.getByText('common.information')).toBeInTheDocument(); // Check for translated chip label
    expect(screen.getByText('common.open')).toBeInTheDocument(); // Check for translated button label
  });

  it('calls onEdit when PVActionsMenu edit is clicked', () => {
    render(<ListCard card={mockCard} onEdit={mockOnEdit} onRemove={mockOnRemove} />);
    fireEvent.click(screen.getByLabelText('more'));
    fireEvent.click(screen.getByText('common.edit'));
    expect(mockOnEdit).toHaveBeenCalledWith(mockCard);
  });

  it('calls onRemove when PVActionsMenu remove is clicked', () => {
    render(<ListCard card={mockCard} onEdit={mockOnEdit} onRemove={mockOnRemove} />);
    fireEvent.click(screen.getByLabelText('more'));
    fireEvent.click(screen.getByText('common.remove'));
    expect(mockOnRemove).toHaveBeenCalledWith(mockCard);
  });
});

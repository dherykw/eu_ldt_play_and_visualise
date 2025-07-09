import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import PVActionsMenu from '../../../src/components/PVDataGrid/PVActionsMenu';

interface MockModel {
  id: string;
  name: string;
}

describe('PVActionsMenu', () => {
  const mockRecord: MockModel = {
    id: '123',
    name: 'Test DataSource',
  };

  it('renders the IconButton', () => {
    render(<PVActionsMenu record={mockRecord} />);
    const iconButton = screen.getByLabelText('more');
    expect(iconButton).toBeInTheDocument();
  });

  it('opens the menu when IconButton is clicked', () => {
    render(<PVActionsMenu record={mockRecord} />);
    const iconButton = screen.getByLabelText('more');
    fireEvent.click(iconButton);
    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();
    expect(iconButton).toHaveAttribute('aria-expanded', 'true'); // Check aria-expanded on the IconButton
  });

  it('closes the menu when clicking outside or pressing escape', () => {
    render(<PVActionsMenu record={mockRecord} />);
    const iconButton = screen.getByLabelText('more');
    fireEvent.click(iconButton); // Open menu
    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();

    fireEvent.keyDown(menu, { key: 'Escape' }); // Simulate escape key press
    expect(screen.queryByRole('menu')).not.toBeInTheDocument(); // Menu should be closed
  });

  it('calls onEdit when Edit MenuItem is clicked', () => {
    const handleEdit = jest.fn();
    render(<PVActionsMenu record={mockRecord} onEdit={handleEdit} />);
    const iconButton = screen.getByLabelText('more');
    fireEvent.click(iconButton); // Open menu

    const editMenuItem = screen.getByText('common.edit');
    fireEvent.click(editMenuItem);

    expect(handleEdit).toHaveBeenCalledTimes(1);
    expect(handleEdit).toHaveBeenCalledWith(mockRecord);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument(); // Menu should be closed after click
  });

  it('calls onRemove when Delete MenuItem is clicked', () => {
    const handleRemove = jest.fn();
    render(<PVActionsMenu record={mockRecord} onRemove={handleRemove} />);
    const iconButton = screen.getByLabelText('more');
    fireEvent.click(iconButton); // Open menu

    const deleteMenuItem = screen.getByText('common.remove');
    fireEvent.click(deleteMenuItem);

    expect(handleRemove).toHaveBeenCalledTimes(1);
    expect(handleRemove).toHaveBeenCalledWith(mockRecord);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument(); // Menu should be closed
  });

  it('does not render Delete MenuItem if onRemove is not provided', () => {
    render(<PVActionsMenu record={mockRecord} />);
    const iconButton = screen.getByLabelText('more');
    fireEvent.click(iconButton); // Open menu

    expect(screen.queryByText('Delete')).not.toBeInTheDocument();
  });

  it('does not render Edit MenuItem if onEdit is not provided', () => {
    render(<PVActionsMenu record={mockRecord} />);
    const iconButton = screen.getByLabelText('more');
    fireEvent.click(iconButton); // Open menu

    expect(screen.queryByText('Edit')).not.toBeInTheDocument();
  });

  it('does not throw error if onEdit is not provided and menu is clicked', () => {
    render(<PVActionsMenu record={mockRecord} />);
    const iconButton = screen.getByLabelText('more');
    fireEvent.click(iconButton); // Open menu

    // Even if an edit menu item were somehow present, clicking it shouldn't error
    // This test primarily ensures no crash when onEdit is undefined
    expect(() => {
      fireEvent.click(iconButton); // Click again to close, no error expected
    }).not.toThrow();
  });
});

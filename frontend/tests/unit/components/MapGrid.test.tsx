import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import MapGrid from '../../../src/components/KanbanView/MapGrid';

const mockItems = [
  { id: '1', name: 'Map 1', description: 'Description 1', imageUrl: 'image1.jpg' },
  { id: '2', name: 'Map 2', description: 'Description 2', imageUrl: 'image2.jpg' },
];

describe('MapGrid', () => {
  const mockOnEdit = jest.fn();
  const mockOnRemove = jest.fn();

  const renderWithRouter = (component: React.ReactElement) =>
    // eslint-disable-next-line implicit-arrow-linebreak
    render(<MemoryRouter>{component}</MemoryRouter>);

  beforeEach(() => {
    mockOnEdit.mockClear();
    mockOnRemove.mockClear();
  });

  it('renders without errors with expected props', () => {
    renderWithRouter(
      <MapGrid data={mockItems} actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }} />,
    );
    expect(screen.getByText('Map 1')).toBeInTheDocument();
    expect(screen.getByText('Description 1')).toBeInTheDocument();
    expect(screen.getByText('Map 2')).toBeInTheDocument();
    expect(screen.getByText('Description 2')).toBeInTheDocument();
    expect(screen.getAllByText('common.open')[0]).toBeInTheDocument();
  });

  it('displays data in a card-like format', () => {
    renderWithRouter(
      <MapGrid data={mockItems} actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }} />,
    );
    expect(screen.getByAltText('Map for Map 1')).toBeInTheDocument();
    expect(screen.getByText('Description 1')).toBeInTheDocument();
    expect(screen.getByText('Map 1')).toBeInTheDocument();
    expect(screen.getByAltText('Map for Map 2')).toBeInTheDocument();
    expect(screen.getByText('Description 2')).toBeInTheDocument();
    expect(screen.getByText('Map 2')).toBeInTheDocument();
  });

  it('calls onEdit when the Edit button is clicked', () => {
    renderWithRouter(
      <MapGrid data={mockItems} actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }} />,
    );
    const moreButton = screen.getAllByLabelText('more')[0];
    fireEvent.click(moreButton);
    const editButton = screen.getByText('common.edit');
    fireEvent.click(editButton);
    expect(mockOnEdit).toHaveBeenCalledTimes(1);
    expect(mockOnEdit).toHaveBeenCalledWith(mockItems[0]);
  });

  it('calls onRemove when the Remove button is clicked', () => {
    renderWithRouter(
      <MapGrid data={mockItems} actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }} />,
    );
    const moreButton = screen.getAllByLabelText('more')[0];
    fireEvent.click(moreButton);
    const removeButton = screen.getByText('common.remove');
    fireEvent.click(removeButton);
    expect(mockOnRemove).toHaveBeenCalledTimes(1);
    expect(mockOnRemove).toHaveBeenCalledWith(mockItems[0]);
  });
});

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import MapGrid from '../../../src/components/KanbanView/MapGrid';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

const mockItems = [
  { id: '1', name: 'Map 1', description: 'Description 1', imageUrl: 'image1.jpg' },
  { id: '2', name: 'Map 2', description: 'Description 2', imageUrl: 'image2.jpg' },
  {
    id: '3',
    name: 'Complex Map Name With Spaces',
    description: 'Description 3',
    imageUrl: 'image3.jpg',
  },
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
    mockNavigate.mockClear();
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

  it('navigates to map visualization when Open button is clicked', () => {
    renderWithRouter(
      <MapGrid data={mockItems} actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }} />,
    );
    const openButton = screen.getAllByText('common.open')[0];
    fireEvent.click(openButton);
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith('/maps_visualisation/1');
  });

  it('navigates with correct ID for different items', () => {
    renderWithRouter(
      <MapGrid data={mockItems} actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }} />,
    );
    const openButtons = screen.getAllByText('common.open');

    fireEvent.click(openButtons[1]);
    expect(mockNavigate).toHaveBeenCalledWith('/maps_visualisation/2');

    fireEvent.click(openButtons[2]);
    expect(mockNavigate).toHaveBeenCalledWith('/maps_visualisation/3');
  });

  it('renders with empty data array', () => {
    renderWithRouter(
      <MapGrid data={[]} actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }} />,
    );
    const container = screen.getByTestId('map-grid-container');
    expect(container).toBeInTheDocument();
    expect(container.children).toHaveLength(0);
  });

  it('renders correct grid container structure', () => {
    renderWithRouter(
      <MapGrid data={mockItems} actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }} />,
    );
    const container = screen.getByTestId('map-grid-container');
    expect(container).toBeInTheDocument();
    expect(container).toHaveStyle({
      display: 'grid',
      backgroundColor: '#FFFFFF',
    });
  });

  it('generates correct data-testid for items with different names', () => {
    renderWithRouter(
      <MapGrid data={mockItems} actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }} />,
    );

    expect(screen.getByTestId('map-item-map-1')).toBeInTheDocument();
    expect(screen.getByTestId('map-item-map-2')).toBeInTheDocument();

    expect(screen.getByTestId('map-item-complex-map-name-with-spaces')).toBeInTheDocument();
  });

  it('renders correct number of items', () => {
    renderWithRouter(
      <MapGrid data={mockItems} actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }} />,
    );
    const container = screen.getByTestId('map-grid-container');
    expect(container.children).toHaveLength(mockItems.length);
  });

  it('passes correct props to ListCard components', () => {
    renderWithRouter(
      <MapGrid data={mockItems} actions={{ onEdit: mockOnEdit, onRemove: mockOnRemove }} />,
    );

    mockItems.forEach((item) => {
      expect(screen.getByText(item.name)).toBeInTheDocument();
      expect(screen.getByText(item.description)).toBeInTheDocument();
      expect(screen.getByAltText(`Map for ${item.name}`)).toBeInTheDocument();
    });
  });
});

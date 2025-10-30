// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, screen, fireEvent } from '@testing-library/react';
import NoRecords from '../../../../src/components/Pages/NoRecords';

describe('NoRecords', () => {
  it('renders with only title', () => {
    render(<NoRecords title="No Data Available" />);
    expect(screen.getByText('No Data Available')).toBeInTheDocument();
    expect(screen.queryByTestId('no-records-description')).not.toBeInTheDocument();
    expect(screen.queryByTestId('no-records-action')).not.toBeInTheDocument();
  });

  it('renders with title and description', () => {
    render(<NoRecords title="No Data Available" description="Please add some data." />);
    expect(screen.getByText('No Data Available')).toBeInTheDocument();
    expect(screen.getByText('Please add some data.')).toBeInTheDocument();
    expect(screen.queryByTestId('no-records-action')).not.toBeInTheDocument();
  });

  it('renders with title, actionText, and onActionClick', () => {
    const handleClick = jest.fn();
    render(
      <NoRecords
        title="No Data Available"
        actionText="Add New Record"
        onActionClick={handleClick}
      />,
    );
    expect(screen.getByText('No Data Available')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add New Record' })).toBeInTheDocument();
    expect(screen.queryByTestId('no-records-description')).not.toBeInTheDocument();
  });

  it('renders with all props', () => {
    const handleClick = jest.fn();
    render(
      <NoRecords
        title="No Data Available"
        description="Please add some data."
        actionText="Add New Record"
        onActionClick={handleClick}
        minHeight="500px"
      />,
    );
    expect(screen.getByText('No Data Available')).toBeInTheDocument();
    expect(screen.getByText('Please add some data.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add New Record' })).toBeInTheDocument();
    expect(screen.getByTestId('no-records-title').closest('div')).toHaveStyle('min-height: 500px');
  });

  it('calls onActionClick when the action button is clicked', () => {
    const handleClick = jest.fn();
    render(
      <NoRecords
        title="No Data Available"
        actionText="Add New Record"
        onActionClick={handleClick}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add New Record' }));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('applies minHeight style correctly', () => {
    render(<NoRecords title="Test Title" minHeight="300px" />);
    expect(screen.getByTestId('no-records-title').closest('div')).toHaveStyle('min-height: 300px');
  });
});

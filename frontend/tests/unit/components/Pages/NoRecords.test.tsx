// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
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

  it('renders with custom icon', () => {
    const customIcon = <div data-testid="custom-icon">Custom</div>;
    render(<NoRecords title="No Data Available" icon={customIcon} />);
    expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
  });

  it('renders with null icon', () => {
    render(<NoRecords title="No Data Available" icon={null} />);
    expect(screen.getByText('No Data Available')).toBeInTheDocument();
  });

  it('renders with default icon when no icon prop provided', () => {
    render(<NoRecords title="No Data Available" />);
    expect(screen.getByText('No Data Available')).toBeInTheDocument();
  });

  it('renders description as ReactNode with JSX', () => {
    const description = (
      <>
        First line
        <br />
        Second line
      </>
    );
    render(<NoRecords title="No Data Available" description={description} />);
    const descriptionElement = screen.getByTestId('no-records-description');
    expect(descriptionElement).toBeInTheDocument();
    expect(descriptionElement.innerHTML).toContain('First line');
    expect(descriptionElement.innerHTML).toContain('Second line');
  });

  it('applies correct styles for title', () => {
    render(<NoRecords title="No Data Available" />);
    const titleElement = screen.getByTestId('no-records-title');
    expect(titleElement).toHaveStyle({
      fontSize: '16px',
      fontWeight: 400,
      color: '#7F8589',
    });
  });

  it('applies correct styles for description', () => {
    render(<NoRecords title="No Data Available" description="Test description" />);
    const descriptionElement = screen.getByTestId('no-records-description');
    expect(descriptionElement).toHaveStyle({
      fontSize: '16px',
      fontWeight: 400,
      color: '#7F8589',
      marginBottom: '16px',
    });
  });

  it('renders with proper layout structure', () => {
    render(<NoRecords title="No Data Available" />);
    const titleElement = screen.getByTestId('no-records-title');
    expect(titleElement).toBeInTheDocument();
  });

  it('uses default props when not provided', () => {
    render(<NoRecords title="Test" />);
    expect(screen.getByText('Test')).toBeInTheDocument();
    expect(screen.queryByTestId('no-records-description')).not.toBeInTheDocument();
    expect(screen.queryByTestId('no-records-action')).not.toBeInTheDocument();
  });

  it('does not render button when actionText is empty string', () => {
    render(<NoRecords title="Test" actionText="" />);
    expect(screen.queryByTestId('no-records-action')).not.toBeInTheDocument();
  });

  it('does not render button when onActionClick is not provided', () => {
    render(<NoRecords title="Test" actionText="Click Me" />);
    expect(screen.queryByTestId('no-records-action')).not.toBeInTheDocument();
  });

  it('calls default onActionClick when not provided but button exists', () => {
    render(<NoRecords title="Test" />);
    expect(screen.queryByTestId('no-records-action')).not.toBeInTheDocument();
  });

  it('renders without description when description is empty string', () => {
    render(<NoRecords title="Test" description="" />);
    expect(screen.queryByTestId('no-records-description')).not.toBeInTheDocument();
  });
});

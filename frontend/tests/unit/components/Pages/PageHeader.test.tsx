// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import PageHeader from '../../../../src/components/Pages/PageHeader';
import theme from '../../../../src/theme/theme';

const renderWithTheme = (component: React.ReactElement) => {
  return render(<ThemeProvider theme={theme}>{component}</ThemeProvider>);
};

describe('PageHeader', () => {
  it('renders with only title', () => {
    render(<PageHeader title="Dashboard" />);
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.queryByLabelText('toggle filters')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders with title and onToggleFilters', () => {
    const handleToggleFilters = jest.fn();
    render(<PageHeader title="Users" onToggleFilters={handleToggleFilters} showFilterIcon />);
    expect(screen.getByText('Users')).toBeInTheDocument();
    expect(screen.getByLabelText('toggle filters')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /action/i })).not.toBeInTheDocument();
  });

  it('calls onToggleFilters when the filter button is clicked', () => {
    const handleToggleFilters = jest.fn();
    render(<PageHeader title="Settings" onToggleFilters={handleToggleFilters} showFilterIcon />);
    fireEvent.click(screen.getByLabelText('toggle filters'));
    expect(handleToggleFilters).toHaveBeenCalledTimes(1);
  });

  it('renders with title and enabled action buttons', () => {
    const handleClick1 = jest.fn();
    const handleClick2 = jest.fn();
    const actions = [
      { label: 'Add New', onClick: handleClick1, disabled: false },
      { label: 'Export', onClick: handleClick2, variant: 'outlined' as const, disabled: false },
    ];
    render(<PageHeader title="Products" actions={actions} />);
    expect(screen.getByText('Products')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add New' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export' })).toBeInTheDocument();
    expect(screen.queryByLabelText('toggle filters')).not.toBeInTheDocument();
  });

  it('calls onClick for enabled action buttons', () => {
    const handleClick = jest.fn();
    const actions = [{ label: 'Save', onClick: handleClick }];
    render(<PageHeader title="Form" actions={actions} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('renders with action button when disabled prop is undefined', () => {
    const handleClick = jest.fn();
    const actions = [{ label: 'Undefined Disabled', onClick: handleClick }];
    render(<PageHeader title="Undefined Test" actions={actions} />);
    const button = screen.getByRole('button', { name: 'Undefined Disabled' });
    expect(button).toBeInTheDocument();
    expect(button).not.toBeDisabled();
    fireEvent.click(button);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('renders with title and disabled action buttons', () => {
    const handleClick = jest.fn();
    const actions = [{ label: 'Delete', onClick: handleClick, disabled: true }];
    render(<PageHeader title="Items" actions={actions} />);
    expect(screen.getByText('Items')).toBeInTheDocument();
    const deleteButton = screen.getByRole('button', { name: 'Delete' });
    expect(deleteButton).toBeInTheDocument();
    expect(deleteButton).toBeDisabled();
  });

  it('does not call onClick for disabled action buttons', () => {
    const handleClick = jest.fn();
    const actions = [{ label: 'Archive', onClick: handleClick, disabled: true }];
    render(<PageHeader title="Documents" actions={actions} />);
    fireEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('renders with title, onToggleFilters, and action buttons', () => {
    const handleToggleFilters = jest.fn();
    const handleClick = jest.fn();
    const actions = [{ label: 'Create', onClick: handleClick }];
    render(
      <PageHeader
        title="Reports"
        onToggleFilters={handleToggleFilters}
        showFilterIcon
        actions={actions}
      />,
    );
    expect(screen.getByText('Reports')).toBeInTheDocument();
    expect(screen.getByLabelText('toggle filters')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create' })).toBeInTheDocument();
  });

  it('applies custom sx prop', () => {
    const { container } = render(<PageHeader title="Custom" sx={{ backgroundColor: 'red' }} />);
    const box = container.firstChild as HTMLElement;
    expect(box).toHaveStyle('background-color: red');
  });

  it('does not render view toggle buttons if onToggleView is not provided', () => {
    render(<PageHeader title="Test" />);
    expect(screen.queryByLabelText('list view')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('kanban view')).not.toBeInTheDocument();
  });

  it('renders view toggle buttons when onToggleView is provided', () => {
    const handleToggleView = jest.fn();
    render(<PageHeader title="Test" onToggleView={handleToggleView} currentView="list" />);
    expect(screen.getByLabelText('common.list_view')).toBeInTheDocument();
    expect(screen.getByLabelText('common.kanban_view')).toBeInTheDocument();
  });

  it('calls onToggleView when the non-active view button is clicked', () => {
    const handleToggleView = jest.fn();
    render(<PageHeader title="Test" onToggleView={handleToggleView} currentView="list" />);

    const kanbanButton = screen.getByLabelText('common.kanban_view');
    fireEvent.click(kanbanButton);
    expect(handleToggleView).toHaveBeenCalledTimes(1);

    const listViewButton = screen.getByLabelText('common.list_view');
    fireEvent.click(listViewButton);
    // Should not call onToggleView again as it's the active view
    expect(handleToggleView).toHaveBeenCalledTimes(1);
  });

  it('active view button is disabled and highlighted', () => {
    const handleToggleView = jest.fn();
    const { rerender } = render(
      <PageHeader title="Test" onToggleView={handleToggleView} currentView="list" />,
    );

    const listViewButton = screen.getByLabelText('common.list_view');
    const kanbanButton = screen.getByLabelText('common.kanban_view');

    expect(listViewButton).toBeDisabled();
    expect(kanbanButton).not.toBeDisabled();

    rerender(<PageHeader title="Test" onToggleView={handleToggleView} currentView="kanban" />);

    expect(kanbanButton).toBeDisabled();
    expect(listViewButton).not.toBeDisabled();
  });

  it('view toggle buttons do not interfere with existing filter or action buttons', () => {
    const handleToggleFilters = jest.fn();
    const handleToggleView = jest.fn();
    const handleActionClick = jest.fn();
    const actions = [{ label: 'New Item', onClick: handleActionClick }];

    render(
      <PageHeader
        title="Combined Test"
        onToggleFilters={handleToggleFilters}
        showFilterIcon
        onToggleView={handleToggleView}
        currentView="list"
        actions={actions}
      />,
    );

    // Verify filter button
    const filterButton = screen.getByLabelText('toggle filters');
    expect(filterButton).toBeInTheDocument();
    fireEvent.click(filterButton);
    expect(handleToggleFilters).toHaveBeenCalledTimes(1);

    // Verify view toggle buttons
    const kanbanButton = screen.getByLabelText('common.kanban_view');
    expect(kanbanButton).toBeInTheDocument();
    fireEvent.click(kanbanButton);
    expect(handleToggleView).toHaveBeenCalledTimes(1);

    // Verify action button
    const actionButton = screen.getByRole('button', { name: 'New Item' });
    expect(actionButton).toBeInTheDocument();
    fireEvent.click(actionButton);
    expect(handleActionClick).toHaveBeenCalledTimes(1);
  });

  it('renders action buttons when showFilterIcon is explicitly false and actions are provided', () => {
    const handleClick = jest.fn();
    const actions = [{ label: 'Test Action', onClick: handleClick }];
    render(<PageHeader title="Test Title" showFilterIcon={false} actions={actions} />);
    expect(screen.getByText('Test Title')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Test Action' })).toBeInTheDocument();
    expect(screen.queryByLabelText('toggle filters')).not.toBeInTheDocument();
  });

  it('renders action button with startIcon', () => {
    const handleClick = jest.fn();
    const TestIcon = () => (
      <svg data-testid="action-icon" width="18" height="18">
        <circle cx="9" cy="9" r="8" />
      </svg>
    );
    const actions = [
      {
        label: 'Create',
        onClick: handleClick,
        startIcon: <TestIcon />,
      },
    ];

    renderWithTheme(<PageHeader title="Test" actions={actions} />);

    expect(screen.getByRole('button', { name: 'Create' })).toBeInTheDocument();
    expect(screen.getByTestId('action-icon')).toBeInTheDocument();
  });
});

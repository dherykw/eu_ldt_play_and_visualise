import { render, screen, fireEvent } from '@testing-library/react';
import PageHeader from '../../../../src/components/Pages/PageHeader';

describe('PageHeader', () => {
  it('renders with only title', () => {
    render(<PageHeader title="Dashboard" />);
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.queryByLabelText('toggle filters')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders with title and onToggleFilters', () => {
    const handleToggleFilters = jest.fn();
    render(<PageHeader title="Users" onToggleFilters={handleToggleFilters} />);
    expect(screen.getByText('Users')).toBeInTheDocument();
    expect(screen.getByLabelText('toggle filters')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /action/i })).not.toBeInTheDocument();
  });

  it('calls onToggleFilters when the filter button is clicked', () => {
    const handleToggleFilters = jest.fn();
    render(<PageHeader title="Settings" onToggleFilters={handleToggleFilters} />);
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
    // Verify that the button is wrapped in a span when disabled
    expect(deleteButton.closest('span')).toBeInTheDocument();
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
    render(<PageHeader title="Reports" onToggleFilters={handleToggleFilters} actions={actions} />);
    expect(screen.getByText('Reports')).toBeInTheDocument();
    expect(screen.getByLabelText('toggle filters')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create' })).toBeInTheDocument();
  });

  it('applies custom sx prop', () => {
    render(<PageHeader title="Custom" sx={{ backgroundColor: 'red' }} />);
    expect(screen.getByText('Custom').closest('div')).toHaveStyle('background-color: red');
  });
});

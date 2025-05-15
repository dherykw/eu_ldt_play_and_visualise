import { render, screen } from '@testing-library/react';
import { PageHeader } from '../../../../src/components/Pages/PageHeader';

describe('PageHeader Component', () => {
  it('renders the component with a title', () => {
    const title = 'Test Title';

    render(<PageHeader title={title} />);

    const headingElement = screen.getByText(title);
    expect(headingElement).toBeInTheDocument();
  });

  it('renders the filter button when onToggleFilters is provided', () => {
    const title = 'Test Title';
    const onToggleFilters = jest.fn();

    render(<PageHeader title={title} onToggleFilters={onToggleFilters} />);

    const filterButton = screen.getByRole('button', { name: 'toggle filters' });
    expect(filterButton).toBeInTheDocument();
  });

  it('calls onToggleFilters when the filter button is clicked', () => {
    const title = 'Test Title';
    const onToggleFilters = jest.fn();

    render(<PageHeader title={title} onToggleFilters={onToggleFilters} />);

    const filterButton = screen.getByRole('button', { name: 'toggle filters' });
    filterButton.click();
    expect(onToggleFilters).toHaveBeenCalled();
  });

  it('renders action buttons when actions are provided', () => {
    const title = 'Test Title';
    const actions = [
      { label: 'Action 1', onClick: jest.fn() },
      { label: 'Action 2', onClick: jest.fn() },
    ];

    render(<PageHeader title={title} actions={actions} />);

    const actionButton1 = screen.getByRole('button', { name: 'Action 1' });
    const actionButton2 = screen.getByRole('button', { name: 'Action 2' });
    expect(actionButton1).toBeInTheDocument();
    expect(actionButton2).toBeInTheDocument();
  });

  it('calls onClick when an action button is clicked', () => {
    const title = 'Test Title';
    const onClick1 = jest.fn();
    const onClick2 = jest.fn();
    const actions = [
      { label: 'Action 1', onClick: onClick1 },
      { label: 'Action 2', onClick: onClick2 },
    ];

    render(<PageHeader title={title} actions={actions} />);

    const actionButton1 = screen.getByRole('button', { name: 'Action 1' });
    actionButton1.click();
    expect(onClick1).toHaveBeenCalled();

    const actionButton2 = screen.getByRole('button', { name: 'Action 2' });
    actionButton2.click();
    expect(onClick2).toHaveBeenCalled();
  });

  it('does not render the filter button when onToggleFilters is not provided', () => {
    const title = 'Test Title';

    render(<PageHeader title={title} />);

    const filterButton = screen.queryByRole('button', { name: 'toggle filters' });
    expect(filterButton).not.toBeInTheDocument();
  });

  it('does not render action buttons when actions are not provided', () => {
    const title = 'Test Title';

    render(<PageHeader title={title} />);

    const actionButton1 = screen.queryByRole('button', { name: 'Action 1' });
    const actionButton2 = screen.queryByRole('button', { name: 'Action 2' });
    expect(actionButton1).not.toBeInTheDocument();
    expect(actionButton2).not.toBeInTheDocument();
  });
});

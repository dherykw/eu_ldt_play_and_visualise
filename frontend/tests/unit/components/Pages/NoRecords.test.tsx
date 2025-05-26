import { render, screen } from '@testing-library/react';
import NoRecords from '../../../../src/components/Pages/NoRecords';

describe('NoRecords Component', () => {
  it('should render the component with default props', () => {
    render(<NoRecords title="Test Title" />);
    expect(screen.getByText('Test Title')).toBeInTheDocument();
  });

  it('should render the component with custom icon', () => {
    const CustomIcon = function CustomIcon() {
      return <div data-testid="custom-icon">Custom Icon</div>;
    };
    render(<NoRecords title="Test Title" icon={<CustomIcon />} />);
    expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
  });

  it('should render the component with description', () => {
    render(<NoRecords title="Test Title" description="Test Description" />);
    expect(screen.getByText('Test Description')).toBeInTheDocument();
  });

  it('should render the component with action button', () => {
    const onActionClick = jest.fn();
    render(<NoRecords title="Test Title" actionText="Test Action" onActionClick={onActionClick} />);
    expect(screen.getByText('Test Action')).toBeInTheDocument();
  });

  it('should call onActionClick when the action button is clicked', () => {
    const onActionClick = jest.fn();
    render(<NoRecords title="Test Title" actionText="Test Action" onActionClick={onActionClick} />);
    const button = screen.getByText('Test Action');
    button.click();
    expect(onActionClick).toHaveBeenCalled();
  });

  it('should not render description or action button if props are not provided', () => {
    render(<NoRecords title="Test Title" />);
    expect(screen.queryByText('Test Description')).not.toBeInTheDocument();
    expect(screen.queryByText('Test Action')).not.toBeInTheDocument();
  });

  it('should render without icon when icon is null', () => {
    render(<NoRecords title="Test Title" icon={null} />);
    expect(screen.queryByTestId('InfoOutlinedIcon')).not.toBeInTheDocument();
  });

  it('should render all data-testid attributes', () => {
    render(
      <NoRecords
        title="Test Title"
        description="Test Description"
        actionText="Test Action"
        onActionClick={() => {}}
      />,
    );
    expect(screen.getByTestId('no-records-title')).toBeInTheDocument();
    expect(screen.getByTestId('no-records-description')).toBeInTheDocument();
    expect(screen.getByTestId('no-records-action')).toBeInTheDocument();
  });
});

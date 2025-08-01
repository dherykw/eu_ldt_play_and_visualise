import { render, screen, fireEvent } from '@testing-library/react';
import MapsFormListItem from '../../../../../src/pages/Maps/MapsForms/MapsFormListItem';

jest.mock('../../../../../src/pages/Maps/MapsForms/MapsFormItem', () => ({
  __esModule: true,
  default: jest.fn(({ name }) => <div data-testid={`maps-form-item-${name}`}>{name}</div>),
}));

jest.mock('@mui/icons-material/MoreVert', () => ({
  __esModule: true,
  default: () => <div data-testid="MoreVertIcon" />,
}));

describe('MapsFormListItem', () => {
  const defaultProps = {
    title: 'Test Title',
    titleButton: 'Add New',
    items: [],
    expanded: true,
    onToggle: jest.fn(),
    onAdd: jest.fn(),
    onMenuClick: jest.fn(),
    form: <div data-testid="test-form-content">Form Content</div>,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render the title', () => {
    render(
      <MapsFormListItem
        title={defaultProps.title}
        titleButton={defaultProps.titleButton}
        items={defaultProps.items}
        expanded={defaultProps.expanded}
        onToggle={defaultProps.onToggle}
        onAdd={defaultProps.onAdd}
        onMenuClick={defaultProps.onMenuClick}
        form={defaultProps.form}
      />,
    );
    expect(screen.getByText('Test Title')).toBeInTheDocument();
  });

  it('should render the add button and menu icon when expanded is true', () => {
    render(
      <MapsFormListItem
        title={defaultProps.title}
        titleButton={defaultProps.titleButton}
        items={defaultProps.items}
        expanded
        onToggle={defaultProps.onToggle}
        onAdd={defaultProps.onAdd}
        onMenuClick={defaultProps.onMenuClick}
        form={defaultProps.form}
      />,
    );
    expect(screen.getByText('Add New')).toBeInTheDocument();
    expect(screen.getByTestId('MoreVertIcon')).toBeInTheDocument();
  });

  it('should not render the add button and menu icon when expanded is false', () => {
    render(
      <MapsFormListItem
        title={defaultProps.title}
        titleButton={defaultProps.titleButton}
        items={defaultProps.items}
        expanded={false}
        onToggle={defaultProps.onToggle}
        onAdd={defaultProps.onAdd}
        onMenuClick={defaultProps.onMenuClick}
        form={defaultProps.form}
      />,
    );
    expect(screen.queryByText('Add New')).not.toBeInTheDocument();
    expect(screen.queryByTestId('MoreVertIcon')).not.toBeInTheDocument();
  });

  it('should call onToggle when the accordion summary is clicked', () => {
    render(
      <MapsFormListItem
        title={defaultProps.title}
        titleButton={defaultProps.titleButton}
        items={defaultProps.items}
        expanded={defaultProps.expanded}
        onToggle={defaultProps.onToggle}
        onAdd={defaultProps.onAdd}
        onMenuClick={defaultProps.onMenuClick}
        form={defaultProps.form}
      />,
    );
    fireEvent.click(screen.getByText('Test Title'));
    expect(defaultProps.onToggle).toHaveBeenCalledTimes(1);
  });

  it('should call onAdd when the add button is clicked and expanded is true', () => {
    render(
      <MapsFormListItem
        title={defaultProps.title}
        titleButton={defaultProps.titleButton}
        items={defaultProps.items}
        expanded
        onToggle={defaultProps.onToggle}
        onAdd={defaultProps.onAdd}
        onMenuClick={defaultProps.onMenuClick}
        form={defaultProps.form}
      />,
    );
    fireEvent.click(screen.getByText('Add New'));
    expect(defaultProps.onAdd).toHaveBeenCalledTimes(1);
  });

  it('should call onMenuClick when the menu icon is clicked and expanded is true', () => {
    render(
      <MapsFormListItem
        title={defaultProps.title}
        titleButton={defaultProps.titleButton}
        items={defaultProps.items}
        expanded
        onToggle={defaultProps.onToggle}
        onAdd={defaultProps.onAdd}
        onMenuClick={defaultProps.onMenuClick}
        form={defaultProps.form}
      />,
    );
    fireEvent.click(screen.getByTestId('MoreVertIcon'));
    expect(defaultProps.onMenuClick).toHaveBeenCalledTimes(1);
  });

  it('should not call onToggle when the add button is clicked', () => {
    render(
      <MapsFormListItem
        title={defaultProps.title}
        titleButton={defaultProps.titleButton}
        items={defaultProps.items}
        expanded
        onToggle={defaultProps.onToggle}
        onAdd={defaultProps.onAdd}
        onMenuClick={defaultProps.onMenuClick}
        form={defaultProps.form}
      />,
    );
    fireEvent.click(screen.getByText('Add New'));
    expect(defaultProps.onToggle).not.toHaveBeenCalled();
  });

  it('should not call onToggle when the menu icon is clicked', () => {
    render(
      <MapsFormListItem
        title={defaultProps.title}
        titleButton={defaultProps.titleButton}
        items={defaultProps.items}
        expanded
        onToggle={defaultProps.onToggle}
        onAdd={defaultProps.onAdd}
        onMenuClick={defaultProps.onMenuClick}
        form={defaultProps.form}
      />,
    );
    fireEvent.click(screen.getByTestId('MoreVertIcon'));
    expect(defaultProps.onToggle).not.toHaveBeenCalled();
  });

  it('should render MapsFormItem components based on the items prop', () => {
    const items = [
      { id: 'item1', configuration: { name: 'type1' } },
      { id: 'item2', configuration: { name: 'type2' } },
    ];
    render(
      <MapsFormListItem
        title={defaultProps.title}
        titleButton={defaultProps.titleButton}
        items={items}
        expanded={defaultProps.expanded}
        onToggle={defaultProps.onToggle}
        onAdd={defaultProps.onAdd}
        onMenuClick={defaultProps.onMenuClick}
        form={defaultProps.form}
      />,
    );
    expect(screen.getByTestId('maps-form-item-type1')).toBeInTheDocument();
    expect(screen.getByTestId('maps-form-item-type2')).toBeInTheDocument();
  });

  it('should render the form content when provided', () => {
    render(
      <MapsFormListItem
        title={defaultProps.title}
        titleButton={defaultProps.titleButton}
        items={defaultProps.items}
        expanded={defaultProps.expanded}
        onToggle={defaultProps.onToggle}
        onAdd={defaultProps.onAdd}
        onMenuClick={defaultProps.onMenuClick}
        form={defaultProps.form}
      />,
    );
    expect(screen.getByTestId('test-form-content')).toBeInTheDocument();
  });

  it('should not render the form content when not provided', () => {
    render(
      <MapsFormListItem
        title={defaultProps.title}
        titleButton={defaultProps.titleButton}
        items={defaultProps.items}
        expanded={defaultProps.expanded}
        onToggle={defaultProps.onToggle}
        onAdd={defaultProps.onAdd}
        onMenuClick={defaultProps.onMenuClick}
        form={undefined}
      />,
    );
    expect(screen.queryByTestId('test-form-content')).not.toBeInTheDocument();
  });

  it('should not throw an error if onAdd is not provided and the add button is clicked', () => {
    render(
      <MapsFormListItem
        title={defaultProps.title}
        titleButton={defaultProps.titleButton}
        items={defaultProps.items}
        expanded
        onToggle={defaultProps.onToggle}
        onAdd={undefined}
        onMenuClick={defaultProps.onMenuClick}
        form={defaultProps.form}
      />,
    );
    expect(() => fireEvent.click(screen.getByText('Add New'))).not.toThrow();
  });

  it('should not throw an error if onMenuClick is not provided and the menu icon is clicked', () => {
    render(
      <MapsFormListItem
        title={defaultProps.title}
        titleButton={defaultProps.titleButton}
        items={defaultProps.items}
        expanded
        onToggle={defaultProps.onToggle}
        onAdd={defaultProps.onAdd}
        onMenuClick={undefined}
        form={defaultProps.form}
      />,
    );
    expect(() => fireEvent.click(screen.getByTestId('MoreVertIcon'))).not.toThrow();
  });
});

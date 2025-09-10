import { fireEvent, render, screen } from '@testing-library/react';
import { DragEndEvent } from '@dnd-kit/core';
import { MapError } from '../../../../../src/components/Maps/maps.interfaces';
import { LayerType, PlotType } from '../../../../../src/models/maps.model';
import MapsFormListItem, {
  onDragEndHandler,
} from '../../../../../src/pages/Maps/MapsForms/MapsFormListItem';

jest.mock('@mui/icons-material/MoreVert', () => ({
  __esModule: true,
  default: () => <div aria-label="Options" />,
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
    errors: [],
    onEditItem: jest.fn(),
    onDeleteItem: jest.fn(),
    onToggleVisibility: jest.fn(),
    showAddButton: true,
    isReadOnly: false,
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
        form={defaultProps.form}
        errors={defaultProps.errors}
        onEditItem={defaultProps.onEditItem}
        onDeleteItem={defaultProps.onDeleteItem}
        onToggleVisibility={defaultProps.onToggleVisibility}
        showAddButton={defaultProps.showAddButton}
        isReadOnly={defaultProps.isReadOnly}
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
        form={defaultProps.form}
        errors={defaultProps.errors}
        onEditItem={defaultProps.onEditItem}
        onDeleteItem={defaultProps.onDeleteItem}
        onToggleVisibility={defaultProps.onToggleVisibility}
        showAddButton={defaultProps.showAddButton}
        isReadOnly={defaultProps.isReadOnly}
      />,
    );
    expect(screen.getByText('Add New')).toBeInTheDocument();
    expect(screen.getByLabelText('Options')).toBeInTheDocument();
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
        form={defaultProps.form}
        errors={defaultProps.errors}
        onEditItem={defaultProps.onEditItem}
        onDeleteItem={defaultProps.onDeleteItem}
        onToggleVisibility={defaultProps.onToggleVisibility}
        showAddButton={defaultProps.showAddButton}
        isReadOnly={defaultProps.isReadOnly}
      />,
    );
    expect(screen.queryByText('Add New')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Options')).not.toBeInTheDocument();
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
        form={defaultProps.form}
        errors={defaultProps.errors}
        onEditItem={defaultProps.onEditItem}
        onDeleteItem={defaultProps.onDeleteItem}
        onToggleVisibility={defaultProps.onToggleVisibility}
        showAddButton={defaultProps.showAddButton}
        isReadOnly={defaultProps.isReadOnly}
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
        form={defaultProps.form}
        errors={defaultProps.errors}
        onEditItem={defaultProps.onEditItem}
        onDeleteItem={defaultProps.onDeleteItem}
        onToggleVisibility={defaultProps.onToggleVisibility}
        showAddButton={defaultProps.showAddButton}
        isReadOnly={defaultProps.isReadOnly}
      />,
    );
    fireEvent.click(screen.getByText('Add New'));
    expect(defaultProps.onAdd).toHaveBeenCalledTimes(1);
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
        form={defaultProps.form}
        errors={defaultProps.errors}
        onEditItem={defaultProps.onEditItem}
        onDeleteItem={defaultProps.onDeleteItem}
        onToggleVisibility={defaultProps.onToggleVisibility}
        showAddButton={defaultProps.showAddButton}
        isReadOnly={defaultProps.isReadOnly}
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
        form={defaultProps.form}
        errors={defaultProps.errors}
        onEditItem={defaultProps.onEditItem}
        onDeleteItem={defaultProps.onDeleteItem}
        onToggleVisibility={defaultProps.onToggleVisibility}
        showAddButton={defaultProps.showAddButton}
        isReadOnly={defaultProps.isReadOnly}
      />,
    );
    fireEvent.click(screen.getByLabelText('Options'));
    expect(defaultProps.onToggle).not.toHaveBeenCalled();
  });

  it('should render MapsFormItem components based on the items prop', () => {
    const items = [
      {
        id: 'item1',
        rhfId: 'rhfId1',
        configuration: {
          key: 'item1',
          name: 'type1',
          type: 'circle' as LayerType,
          color: '#FF0000',
          opacity: 1,
          visibility: true,
          beforeKey: null,
          interactive: false,
        },
      },
      {
        id: 'item2',
        rhfId: 'rhfId2',
        configuration: {
          key: 'item2',
          name: 'type2',
          type: 'line' as LayerType,
          color: '#0000FF',
          opacity: 0.5,
          visibility: false,
          beforeKey: null,
          interactive: false,
        },
      },
    ];
    render(
      <MapsFormListItem
        title={defaultProps.title}
        titleButton={defaultProps.titleButton}
        items={items}
        expanded={defaultProps.expanded}
        onToggle={defaultProps.onToggle}
        onAdd={defaultProps.onAdd}
        form={defaultProps.form}
        errors={defaultProps.errors}
        onEditItem={defaultProps.onEditItem}
        onDeleteItem={defaultProps.onDeleteItem}
        onToggleVisibility={defaultProps.onToggleVisibility}
        showAddButton={defaultProps.showAddButton}
        isReadOnly={defaultProps.isReadOnly}
      />,
    );
    expect(screen.getByText('type1')).toBeInTheDocument();
    expect(screen.getByText('type2')).toBeInTheDocument();
  });

  it('should render MapsFormItem components based on the plots prop', () => {
    const items = [
      {
        id: 'plot1',
        rhfId: 'rhfIdPlot1',
        configuration: {
          key: 'plot1',
          name: 'plot1',
          type: 'bar' as PlotType,
          color: '#FF0000',
          visibility: true,
        },
      },
      {
        id: 'plot2',
        rhfId: 'rhfIdPlot2',
        configuration: {
          key: 'plot2',
          name: 'plot2',
          type: 'bar' as PlotType,
          color: '#00FF00',
          visibility: false,
        },
      },
    ];
    render(
      <MapsFormListItem
        title={defaultProps.title}
        titleButton={defaultProps.titleButton}
        items={items}
        expanded={defaultProps.expanded}
        onToggle={defaultProps.onToggle}
        onAdd={defaultProps.onAdd}
        form={defaultProps.form}
        errors={defaultProps.errors}
        onEditItem={defaultProps.onEditItem}
        onDeleteItem={defaultProps.onDeleteItem}
        onToggleVisibility={defaultProps.onToggleVisibility}
        showAddButton={defaultProps.showAddButton}
        isReadOnly={defaultProps.isReadOnly}
      />,
    );
    expect(screen.getByText('plot1')).toBeInTheDocument();
    expect(screen.getByText('plot2')).toBeInTheDocument();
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
        form={defaultProps.form}
        errors={defaultProps.errors}
        onEditItem={defaultProps.onEditItem}
        onDeleteItem={defaultProps.onDeleteItem}
        onToggleVisibility={defaultProps.onToggleVisibility}
        showAddButton={defaultProps.showAddButton}
        isReadOnly={defaultProps.isReadOnly}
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
        form={undefined}
        errors={defaultProps.errors}
        onEditItem={defaultProps.onEditItem}
        onDeleteItem={defaultProps.onDeleteItem}
        onToggleVisibility={defaultProps.onToggleVisibility}
        showAddButton={defaultProps.showAddButton}
        isReadOnly={defaultProps.isReadOnly}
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
        form={defaultProps.form}
        errors={defaultProps.errors}
        onEditItem={defaultProps.onEditItem}
        onDeleteItem={defaultProps.onDeleteItem}
        onToggleVisibility={defaultProps.onToggleVisibility}
        showAddButton={defaultProps.showAddButton}
        isReadOnly={defaultProps.isReadOnly}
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
        form={defaultProps.form}
        errors={defaultProps.errors}
        isReadOnly={defaultProps.isReadOnly}
      />,
    );
    expect(() => fireEvent.click(screen.getByLabelText('Options'))).not.toThrow();
  });

  it('should display errors only for the relevant MapsFormItem', () => {
    const item1Id = 'item1-id';
    const item2Id = 'item2-id';
    const items = [
      {
        id: item1Id,
        rhfId: 'rhfId1',
        configuration: {
          key: item1Id,
          name: 'Item 1',
          type: 'circle' as LayerType,
          color: '#FF0000',
          opacity: 1,
          visibility: true,
          beforeKey: null,
          interactive: false,
        },
      },
      {
        id: item2Id,
        rhfId: 'rhfId2',
        configuration: {
          key: item2Id,
          name: 'Item 2',
          type: 'line' as LayerType,
          color: '#0000FF',
          opacity: 0.5,
          visibility: false,
          beforeKey: null,
          interactive: false,
        },
      },
    ];

    const errors: MapError[] = [
      {
        id: item1Id,
        type: 'layer',
        error: { name: 'Error 1', message: 'Error for Item 1', code: 'CODE_1' },
      },
      {
        id: 'some-other-id',
        type: 'layer',
        error: { name: 'Error 2', message: 'Error for another item', code: 'CODE_2' },
      },
    ];

    render(
      <MapsFormListItem
        title={defaultProps.title}
        titleButton={defaultProps.titleButton}
        items={items}
        expanded={defaultProps.expanded}
        onToggle={defaultProps.onToggle}
        onAdd={defaultProps.onAdd}
        form={defaultProps.form}
        errors={errors}
        isReadOnly={defaultProps.isReadOnly}
      />,
    );

    expect(screen.getByLabelText('Error for Item 1')).toBeInTheDocument();
    expect(screen.queryByLabelText('Error for Item 2')).not.toBeInTheDocument();
  });
  describe('onDragEndHandler', () => {
    it('should call onReorder when active and over IDs are different', () => {
      const onReorderMock = jest.fn();
      const event = {
        active: { id: '1' },
        over: { id: '2' },
      } as DragEndEvent;

      onDragEndHandler(event, onReorderMock);

      expect(onReorderMock).toHaveBeenCalledWith('1', '2');
    });

    it('should not call onReorder when active and over IDs are the same', () => {
      const onReorderMock = jest.fn();
      const event = {
        active: { id: '1' },
        over: { id: '1' },
      } as DragEndEvent;

      onDragEndHandler(event, onReorderMock);

      expect(onReorderMock).not.toHaveBeenCalled();
    });

    it('should not call onReorder when active ID is missing', () => {
      const onReorderMock = jest.fn();
      const event = {
        active: undefined,
        over: { id: '2' },
      } as unknown as DragEndEvent;

      onDragEndHandler(event, onReorderMock);

      expect(onReorderMock).not.toHaveBeenCalled();
    });

    it('should not call onReorder when over ID is missing', () => {
      const onReorderMock = jest.fn();
      const event = {
        active: { id: '1' },
        over: undefined,
      } as unknown as DragEndEvent;

      onDragEndHandler(event, onReorderMock);

      expect(onReorderMock).not.toHaveBeenCalled();
    });

    it('should not call onReorder when onReorder is not provided', () => {
      const event = {
        active: { id: '1' },
        over: { id: '2' },
      } as DragEndEvent;

      expect(() => onDragEndHandler(event)).not.toThrow();
    });
  });
});

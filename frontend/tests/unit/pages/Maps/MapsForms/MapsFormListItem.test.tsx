// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { DragEndEvent } from '@dnd-kit/core';
import { fireEvent, render, screen } from '@testing-library/react';
import { MapError } from '../../../../../src/components/Maps/maps.interfaces';
import { LayerType } from '../../../../../src/models/maps.model';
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
    expect(screen.getByText('Test Title (0)')).toBeInTheDocument();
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
    fireEvent.click(screen.getByText('Test Title (0)'));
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
          height: 0,
          unit: '',
        },
      },
      {
        id: 'item2',
        rhfId: 'rhfId2',
        configuration: {
          key: 'item2',
          name: 'type2',
          type: 'line' as LayerType,
          color: '{"default":"#0000FF"}',
          opacity: 0.5,
          visibility: false,
          beforeKey: null,
          interactive: false,
          height: 0,
          unit: '',
        },
      },
      {
        id: 'item3',
        rhfId: 'rhfId3',
        configuration: {
          key: 'item3',
          name: 'type3',
          type: 'fill' as LayerType,
          color: '{"other":"#aeff00"}',
          opacity: 0.5,
          visibility: false,
          beforeKey: null,
          interactive: false,
          height: 0,
          unit: '',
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
    expect(screen.getByText('type3')).toBeInTheDocument();
    const colorBars = document.querySelectorAll('[data-testid="color-bar"]');
    expect(colorBars[0]).toHaveStyle({ backgroundColor: '#FF0000' });
    expect(colorBars[1]).toHaveStyle({ backgroundColor: '#0000FF' });
    expect(colorBars[2]).toHaveStyle({ backgroundColor: '#000000' });
  });

  it('should render MapsFormItem components based on the plots prop', () => {
    const items = [
      {
        id: 'plot1',
        rhfId: 'rhfIdPlot1',
        configuration: {
          key: 'plot1',
          name: 'plot1',
          visibility: true,
          dataLayerId: 'layer1',
        },
      },
      {
        id: 'plot2',
        rhfId: 'rhfIdPlot2',
        configuration: {
          key: 'plot2',
          name: 'plot2',
          visibility: false,
          dataLayerId: 'layer1',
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
          height: 0,
          unit: '',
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
          height: 0,
          unit: '',
        },
      },
    ];

    const errors: MapError[] = [
      {
        id: item1Id,
        type: 'layer',
        error: {
          name: 'Error 1',
          message: 'Error for Item 1',
          code: 'CODE_1',
          category: 'other' as const,
        },
      },
      {
        id: 'some-other-id',
        type: 'layer',
        error: {
          name: 'Error 2',
          message: 'Error for another item',
          code: 'CODE_2',
          category: 'other' as const,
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

  describe('Callback handling', () => {
    it('should not pass edit/delete callbacks to actions when handlers are undefined', () => {
      const items = [
        {
          id: 'item1',
          rhfId: 'rhfId1',
          configuration: {
            key: 'item1',
            name: 'Item 1',
            type: 'circle' as LayerType,
            color: '#FF0000',
            opacity: 1,
            visibility: true,
            beforeKey: null,
            interactive: false,
            height: 0,
            unit: '',
          },
        },
      ];

      render(
        <MapsFormListItem
          title="Layers"
          titleButton="Add Layer"
          items={items}
          expanded
          onToggle={jest.fn()}
          errors={[]}
          isReadOnly={false}
          onEditItem={undefined}
          onDeleteItem={undefined}
          onToggleVisibility={undefined}
        />,
      );

      expect(screen.getByText('Item 1')).toBeInTheDocument();
    });

    it('should call onToggleVisibility when visibility icon is clicked', () => {
      const mockOnToggleVisibility = jest.fn();
      const items = [
        {
          id: 'item1',
          rhfId: 'rhfId1',
          configuration: {
            key: 'item1',
            name: 'Item 1',
            type: 'circle' as LayerType,
            color: '#FF0000',
            opacity: 1,
            visibility: true,
            beforeKey: null,
            interactive: false,
            height: 0,
            unit: '',
          },
        },
      ];

      render(
        <MapsFormListItem
          title="Layers"
          titleButton="Add Layer"
          items={items}
          expanded
          onToggle={jest.fn()}
          errors={[]}
          isReadOnly={false}
          onToggleVisibility={mockOnToggleVisibility}
        />,
      );

      const visibilityButtons = screen.getAllByLabelText('domains.maps.layers.visibility');
      fireEvent.click(visibilityButtons[0]);
      expect(mockOnToggleVisibility).toHaveBeenCalledWith(items[0]);
    });
  });

  describe('savedBatchExecutionId', () => {
    it('should pass batchExecutionId from layer configuration to MapsSortableFormItem', () => {
      const items = [
        {
          id: 'item1',
          rhfId: 'rhfId1',
          configuration: {
            key: 'item1',
            name: 'Layer with batch',
            type: 'circle' as LayerType,
            color: '#FF0000',
            opacity: 1,
            visibility: true,
            beforeKey: null,
            interactive: false,
            height: 0,
            unit: '',
            batchExecutionId: 'saved-exec-123',
          },
        },
      ];

      const batchData = [
        {
          id: 'item1',
          batch: {
            parameters: [
              { id: 'p1', name: 'Speed', type: 'number', unit: 'km/h', values: ['10', '20'] },
            ],
            executions: [{ id: 'saved-exec-123', parameters: [{ id: 'p1', value: '20' }] }],
          },
        },
      ];

      render(
        <MapsFormListItem
          title="Layers"
          titleButton="Add Layer"
          items={items}
          expanded
          onToggle={jest.fn()}
          errors={[]}
          isReadOnly={false}
          batchData={batchData}
        />,
      );

      expect(screen.getByText('Layer with batch')).toBeInTheDocument();
    });

    it('should not pass batchExecutionId for plot items', () => {
      const items = [
        {
          id: 'plot1',
          rhfId: 'rhfIdPlot1',
          configuration: {
            key: 'plot1',
            name: 'Plot item',
            visibility: true,
            dataLayerId: 'layer1',
          },
        },
      ];

      render(
        <MapsFormListItem
          title="Plots"
          titleButton="Add Plot"
          items={items}
          expanded
          onToggle={jest.fn()}
          errors={[]}
          isReadOnly={false}
        />,
      );

      expect(screen.getByText('Plot item')).toBeInTheDocument();
    });
  });

  describe('hasBatchForPlot and plotBatch', () => {
    it('should pass hasBatchForPlot=true and plotBatch=item when plot has hasBatch="true"', () => {
      const items = [
        {
          id: 'plot1',
          rhfId: 'rhfIdPlot1',
          configuration: {
            key: 'plot1',
            name: 'Plot with batch',
            visibility: true,
            dataLayerId: 'layer1',
            hasBatch: 'true',
            batchExecutionId: 'exec-123',
          },
        },
      ];

      render(
        <MapsFormListItem
          title="Plots"
          titleButton="Add Plot"
          items={items}
          expanded
          onToggle={jest.fn()}
          errors={[]}
          isReadOnly={false}
        />,
      );

      // hasBatchForPlot=true causes the batch toggle icon to be rendered
      expect(screen.getByTestId('batch-toggle-icon')).toBeInTheDocument();
    });

    it('should pass hasBatchForPlot=false and plotBatch=undefined when plot has no hasBatch', () => {
      const items = [
        {
          id: 'plot1',
          rhfId: 'rhfIdPlot1',
          configuration: {
            key: 'plot1',
            name: 'Plot without batch',
            visibility: true,
            dataLayerId: 'layer1',
          },
        },
      ];

      render(
        <MapsFormListItem
          title="Plots"
          titleButton="Add Plot"
          items={items}
          expanded
          onToggle={jest.fn()}
          errors={[]}
          isReadOnly={false}
        />,
      );

      expect(screen.queryByTestId('batch-toggle-icon')).not.toBeInTheDocument();
    });
  });
});

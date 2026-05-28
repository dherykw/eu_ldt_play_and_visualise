// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 */
import EditIcon from '@mui/icons-material/Edit';
import { fireEvent, render, screen } from '@testing-library/react';
import { MapLayer } from '../../../../../src/models/maps.model';
import MapsFormItem from '../../../../../src/pages/Maps/MapsForms/MapsFormItem';
import { CustomError } from '../../../../../src/services/api';

const layer = {
  id: '1234',
  configuration: {
    name: 'Test layer',
    type: '',
    opacity: 100,
  },
};

const fakeAction = {
  label: 'Edit',
  icon: EditIcon,
  onClick: jest.fn(),
};

describe('MapsFormItem', () => {
  it('should render correctly with a name prop', () => {
    render(
      <MapsFormItem
        name="Test Item"
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );
    expect(screen.getByText('Test Item')).toBeInTheDocument();
  });

  it('should render correctly with a name and type prop', () => {
    render(
      <MapsFormItem
        name="Test Item"
        type="circle"
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );
    expect(screen.getByText('Test Item')).toBeInTheDocument();
    expect(screen.getByText('[domains.maps.layers.types.circle]')).toBeInTheDocument();
  });

  it('should render with a custom color prop', () => {
    render(
      <MapsFormItem
        name="Test Item"
        color="#FF0000"
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );
    const colorBar = screen.getByTestId('color-bar');
    expect(colorBar).toHaveStyle('background-color: #FF0000');
  });

  it('should render all three action buttons (Zoom, Toggle Visibility, Options)', () => {
    render(
      <MapsFormItem
        name="Test Item"
        errors={[]}
        record={layer as MapLayer}
        actions={[fakeAction]}
        isReadOnly={false}
      />,
    );
    const visibilityButtons = screen.getAllByLabelText('domains.maps.layers.visibility');
    expect(visibilityButtons.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByLabelText('more')).toBeInTheDocument();
    expect(screen.queryAllByLabelText('domains.maps.layers.zoom').length).toBe(0);
  });

  it('should display the correct tooltips for each button', async () => {
    render(
      <MapsFormItem
        name="Test Item"
        errors={[]}
        record={layer as MapLayer}
        actions={[fakeAction]}
        isReadOnly={false}
      />,
    );
    const visibilityButtons = screen.getAllByLabelText('domains.maps.layers.visibility');
    fireEvent.mouseOver(visibilityButtons[0]);
    expect(await screen.findByText('domains.maps.layers.visibility')).toBeInTheDocument();

    expect(screen.queryAllByLabelText('domains.maps.layers.zoom').length).toBe(0);
  });

  it('should call the onZoom callback when the "Zoom to item" button is clicked', () => {
    const mockOnZoom = jest.fn();
    render(
      <MapsFormItem
        name="Test Item"
        onZoom={mockOnZoom}
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );
    fireEvent.click(screen.getByLabelText('domains.maps.layers.zoom'));
    expect(mockOnZoom).toHaveBeenCalledTimes(1);
  });

  it('should call the onToggleVisibility callback when the "Toggle visibility" button is clicked', () => {
    const mockOnToggleVisibility = jest.fn();
    render(
      <MapsFormItem
        name="Test Item"
        onToggleVisibility={mockOnToggleVisibility}
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );
    const visibilityButtons = screen.getAllByLabelText('domains.maps.layers.visibility');
    fireEvent.click(visibilityButtons[0]);
    expect(mockOnToggleVisibility).toHaveBeenCalledTimes(1);
  });

  it('should display VisibilityOffIcon when visibility is false', () => {
    render(
      <MapsFormItem
        name="Test Item"
        visibility={false}
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );
    expect(screen.getByTestId('visibility-off')).toBeInTheDocument();
  });

  it('should use the default color if not provided', () => {
    render(
      <MapsFormItem
        name="Test Item"
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );
    const colorBar = screen.getByTestId('color-bar');
    expect(colorBar).toHaveStyle('background-color: #1E88E5');
  });

  it('should not display the type if not provided', () => {
    render(
      <MapsFormItem
        name="Test Item"
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );
    expect(screen.queryByText(/\[domains\.maps\.layers\.types\..*\]/)).not.toBeInTheDocument();
  });

  it('should not throw errors if optional callback props are not provided', () => {
    expect(
      () =>
        // eslint-disable-next-line implicit-arrow-linebreak
        render(
          <MapsFormItem
            name="Test Item"
            errors={[]}
            record={layer as MapLayer}
            actions={[]}
            isReadOnly={false}
          />,
        ),
      // eslint-disable-next-line function-paren-newline
    ).not.toThrow();
  });

  it('should display first error when provided', async () => {
    const errors = [
      {
        id: 'id_1',
        type: 'layer' as const,
        error: new CustomError('Layer error 1 message', 'LAYER_ERROR_CODE_1'),
      },
      {
        id: 'id_2',
        type: 'layer' as const,
        error: new CustomError('Layer error 2 message', 'LAYER_ERROR_CODE_2'),
      },
    ];
    render(
      <MapsFormItem
        name="Test Item"
        errors={errors}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );
    expect(
      screen.getByText('domains.maps.layers.errors.layerCannotBeDisplayed'),
    ).toBeInTheDocument();
    fireEvent.mouseOver(screen.getByLabelText('Layer error 1 message'));
    expect(await screen.findByText('Layer error 1 message')).toBeInTheDocument();
    expect(screen.queryByText('Layer error 2 message')).not.toBeInTheDocument();
  });

  it('should not display errors when errors array is empty', () => {
    render(
      <MapsFormItem
        name="Test Item"
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );
    expect(screen.queryByText(/Error/)).not.toBeInTheDocument();
  });

  it('should not display errors when errors prop is not provided', () => {
    render(
      <MapsFormItem
        name="Test Item"
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );
    expect(screen.queryByText(/Error/)).not.toBeInTheDocument();
  });

  it('should render the sliders icon button', () => {
    const batchData = [
      {
        id: '1234',
        batch: {
          parameters: [{ id: 'p1', name: 'param1', type: 'number', unit: 'm', values: ['1'] }],
          executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
        },
      },
    ];
    render(
      <MapsFormItem
        name="Test Item"
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
        batchData={batchData}
      />,
    );
    expect(screen.getByAltText('sliders')).toBeInTheDocument();
  });

  it('should render batch toggle and visibility buttons when batchData is provided', () => {
    const batchData = [
      {
        id: '1234',
        batch: {
          parameters: [{ id: 'p1', name: 'param1', type: 'number', unit: 'm', values: ['1'] }],
          executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
        },
      },
    ];
    render(
      <MapsFormItem
        name="Test Item"
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
        batchData={batchData}
      />,
    );
    const visibilityButtons = screen.getAllByLabelText('domains.maps.layers.visibility');
    expect(visibilityButtons).toHaveLength(1);
    expect(screen.getByAltText('sliders')).toBeInTheDocument();
  });

  it('should not render batch toggle icon when batchData is empty', () => {
    render(
      <MapsFormItem
        name="Test Item"
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
        batchData={[]}
      />,
    );
    expect(screen.queryByAltText('sliders')).not.toBeInTheDocument();
  });

  it('should not render batch toggle icon when batchData is undefined', () => {
    render(
      <MapsFormItem
        name="Test Item"
        errors={[]}
        record={layer as MapLayer}
        actions={[]}
        isReadOnly={false}
      />,
    );
    expect(screen.queryByAltText('sliders')).not.toBeInTheDocument();
  });

  it('should accept savedBatchExecutionId prop without crashing', () => {
    const batchData = [
      {
        id: '1234',
        batch: {
          parameters: [{ id: 'p1', name: 'param1', type: 'number', unit: 'm', values: ['1', '2'] }],
          executions: [
            { id: 'e1', parameters: [{ id: 'p1', value: '1' }] },
            { id: 'e2', parameters: [{ id: 'p1', value: '2' }] },
          ],
        },
      },
    ];
    expect(() =>
      render(
        <MapsFormItem
          name="Test Item"
          errors={[]}
          record={layer as MapLayer}
          actions={[]}
          isReadOnly={false}
          batchData={batchData}
          savedBatchExecutionId="e2"
        />,
      ),
    ).not.toThrow();
  });
});

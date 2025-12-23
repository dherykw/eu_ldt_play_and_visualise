// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { Control, useForm } from 'react-hook-form';
import { MapError } from '../../../../../../src/components/Maps/maps.interfaces';
import { CustomError } from '../../../../../../src/services/api';
import { ReportsFormData } from '../../../../../../src/models/reports.model';
import ReportsFormLayers from '../../../../../../src/pages/Report/ReportsForm/layers/ReportsFormLayers';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('react-hook-form', () => ({
  ...jest.requireActual('react-hook-form'),
  useForm: jest.fn(),
}));

jest.mock('../../../../../../src/components/PVDataSelectLayers/PVDataSelectLayers', () => ({
  __esModule: true,
  default: ({
    label,
    name,
    onSelectionChange,
    options,
  }: {
    label: string;
    name: string;
    onSelectionChange: (selected: (string | number)[]) => void;
    options: { id: string; name: string }[];
  }) => (
    <div data-testid={`mock-pv-data-select-layers-${name}`}>
      <label htmlFor="layer-select">{label}</label>
      <select
        id="layer-select"
        data-testid="layer-select"
        onChange={(e) => onSelectionChange([e.target.value])}
        multiple
      >
        {options.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.name}
          </option>
        ))}
      </select>
    </div>
  ),
}));

jest.mock('../../../../../../src/pages/Report/ReportsForm/shared/ReportsFormList', () => ({
  __esModule: true,
  default: ({
    layers,
    onRemove,
  }: {
    layers: { id: string; name: string }[];
    onRemove: (id: string) => void;
  }) => (
    <div data-testid="mock-reports-form-layers-list">
      {layers.map((layer) => (
        <div key={layer.id} data-testid={`layer-item-${layer.id}`}>
          {layer.name}
          <button type="button" onClick={() => onRemove(layer.id)}>
            Remove
          </button>
        </div>
      ))}
    </div>
  ),
}));

describe('ReportsFormLayers', () => {
  const mockControl = {} as Control<ReportsFormData>;
  const mockOnSelectionChange = jest.fn();
  const mockOnReorderLayers = jest.fn();
  const mockOnRemoveLayer = jest.fn();

  const availableLayers = [
    { id: '1', name: 'Layer 1' },
    { id: '2', name: 'Layer 2' },
    { id: '3', name: 'Layer 3' },
  ];

  beforeEach(() => {
    (useForm as jest.Mock).mockReturnValue({
      control: mockControl,
    });
    jest.clearAllMocks();
  });

  const defaultProps = {
    control: mockControl,
    initialLayers: [],
    watchedLayers: [],
    availableLayers,
    selectedLayerItems: [],
    mapErrors: [],
    onSelectionChange: mockOnSelectionChange,
    onReorderLayers: mockOnReorderLayers,
    onRemoveLayer: mockOnRemoveLayer,
  };

  it('renders the accordion title correctly', () => {
    render(
      <ReportsFormLayers
        control={defaultProps.control}
        initialLayers={defaultProps.initialLayers}
        watchedLayers={defaultProps.watchedLayers}
        availableLayers={defaultProps.availableLayers}
        selectedLayerItems={defaultProps.selectedLayerItems}
        mapErrors={defaultProps.mapErrors}
        onSelectionChange={defaultProps.onSelectionChange}
        onReorderLayers={defaultProps.onReorderLayers}
        onRemoveLayer={defaultProps.onRemoveLayer}
      />,
    );
    expect(screen.getByText('domains.reports.sections.layers')).toBeInTheDocument();
  });

  it('renders PVDataSelectLayers with correct props', () => {
    render(
      <ReportsFormLayers
        control={defaultProps.control}
        initialLayers={defaultProps.initialLayers}
        watchedLayers={defaultProps.watchedLayers}
        availableLayers={defaultProps.availableLayers}
        selectedLayerItems={defaultProps.selectedLayerItems}
        mapErrors={defaultProps.mapErrors}
        onSelectionChange={defaultProps.onSelectionChange}
        onReorderLayers={defaultProps.onReorderLayers}
        onRemoveLayer={defaultProps.onRemoveLayer}
      />,
    );
    const selectComponent = screen.getByTestId('mock-pv-data-select-layers-layers');
    expect(selectComponent).toBeInTheDocument();
    expect(screen.getByText('domains.reports.fields.layers *')).toBeInTheDocument();
  });

  it('calls onSelectionChange when a layer is selected', () => {
    render(
      <ReportsFormLayers
        control={defaultProps.control}
        initialLayers={defaultProps.initialLayers}
        watchedLayers={defaultProps.watchedLayers}
        availableLayers={defaultProps.availableLayers}
        selectedLayerItems={defaultProps.selectedLayerItems}
        mapErrors={defaultProps.mapErrors}
        onSelectionChange={defaultProps.onSelectionChange}
        onReorderLayers={defaultProps.onReorderLayers}
        onRemoveLayer={defaultProps.onRemoveLayer}
      />,
    );
    const select = screen.getByTestId('layer-select');
    fireEvent.change(select, { target: { value: '1' } });
    expect(mockOnSelectionChange).toHaveBeenCalledWith(['1']);
  });

  it('renders ReportsFormList when there are selected layer items', () => {
    const selectedLayerItems = [
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
    ];
    render(
      <ReportsFormLayers
        control={defaultProps.control}
        initialLayers={defaultProps.initialLayers}
        watchedLayers={defaultProps.watchedLayers}
        availableLayers={defaultProps.availableLayers}
        selectedLayerItems={selectedLayerItems}
        mapErrors={defaultProps.mapErrors}
        onSelectionChange={defaultProps.onSelectionChange}
        onReorderLayers={defaultProps.onReorderLayers}
        onRemoveLayer={defaultProps.onRemoveLayer}
      />,
    );

    expect(screen.getByTestId('mock-reports-form-layers-list')).toBeInTheDocument();
    expect(screen.getByTestId('layer-item-1')).toHaveTextContent('Layer 1');
    expect(screen.getByTestId('layer-item-2')).toHaveTextContent('Layer 2');
  });

  it('does not render ReportsFormList when selectedLayerItems is empty', () => {
    render(
      <ReportsFormLayers
        control={defaultProps.control}
        initialLayers={defaultProps.initialLayers}
        watchedLayers={defaultProps.watchedLayers}
        availableLayers={defaultProps.availableLayers}
        selectedLayerItems={[]}
        mapErrors={defaultProps.mapErrors}
        onSelectionChange={defaultProps.onSelectionChange}
        onReorderLayers={defaultProps.onReorderLayers}
        onRemoveLayer={defaultProps.onRemoveLayer}
      />,
    );
    expect(screen.queryByTestId('mock-reports-form-layers-list')).not.toBeInTheDocument();
  });

  it('calls onRemoveLayer when remove button is clicked in the list', () => {
    const selectedLayerItems = [{ id: '1', name: 'Layer 1' }];
    render(
      <ReportsFormLayers
        control={defaultProps.control}
        initialLayers={defaultProps.initialLayers}
        watchedLayers={defaultProps.watchedLayers}
        availableLayers={defaultProps.availableLayers}
        selectedLayerItems={selectedLayerItems}
        mapErrors={defaultProps.mapErrors}
        onSelectionChange={defaultProps.onSelectionChange}
        onReorderLayers={defaultProps.onReorderLayers}
        onRemoveLayer={defaultProps.onRemoveLayer}
      />,
    );

    const removeBtn = screen.getByText('Remove');
    fireEvent.click(removeBtn);

    expect(mockOnRemoveLayer).toHaveBeenCalledWith('1');
  });

  it('passes mapErrors to ReportsFormList', () => {
    const selectedLayerItems = [{ id: '1', name: 'Layer 1' }];
    const mapErrors: MapError[] = [
      {
        id: '1',
        type: 'layer',
        error: { message: 'Some error' } as unknown as CustomError,
      },
    ];

    render(
      <ReportsFormLayers
        control={defaultProps.control}
        initialLayers={defaultProps.initialLayers}
        watchedLayers={defaultProps.watchedLayers}
        availableLayers={defaultProps.availableLayers}
        selectedLayerItems={selectedLayerItems}
        mapErrors={mapErrors}
        onSelectionChange={defaultProps.onSelectionChange}
        onReorderLayers={defaultProps.onReorderLayers}
        onRemoveLayer={defaultProps.onRemoveLayer}
      />,
    );
    expect(screen.getByTestId('mock-reports-form-layers-list')).toBeInTheDocument();
  });
});

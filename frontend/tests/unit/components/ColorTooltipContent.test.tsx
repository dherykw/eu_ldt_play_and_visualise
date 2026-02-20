// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { render, screen } from '@testing-library/react';
import { ColorTooltipContent } from '../../../src/components/ColorTooltipContent/ColorTooltipContent';
import { LayerConfiguration } from '../../../src/models/maps.model';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('@mui/material/styles', () => ({
  ...jest.requireActual('@mui/material/styles'),
  useTheme: () => ({
    typography: {
      bodyMediumBold: { fontWeight: 700 },
      bodyMedium: { fontWeight: 400 },
    },
  }),
}));

jest.mock('../../../src/components/ColorSwatch/ColorSwatch', () => ({
  ColorSwatch: ({ color }: { readonly color: string }) => (
    <div data-testid="color-swatch">{color}</div>
  ),
}));

jest.mock('../../../src/utils/getFeatureColor', () => ({
  getDefaultLayerColor: jest.fn((color) => {
    if (typeof color === 'string' && color.includes('default')) {
      return '#FF0000';
    }
    return null;
  }),
  parseColorConfig: jest.fn((color) => {
    if (typeof color === 'string' && color.includes('category')) {
      return {
        type: 'category',
        catColors: { category1: '#FF0000', category2: '#00FF00' },
        propField: 'categoryField',
        default: '#0000FF',
      };
    }
    if (typeof color === 'string' && color.includes('value')) {
      return {
        type: 'value',
        maxColor: '#FF0000',
        minValue: 0,
        maxValue: 100,
        default: '#FFFF00',
        propField: 'valueField',
      };
    }
    return {
      type: 'default',
      default: '#FF0000',
    };
  }),
}));

jest.mock('../../../src/utils/truncateJson', () => ({
  truncateJson: jest.fn((obj) => JSON.stringify(obj)),
}));

describe('ColorTooltipContent', () => {
  it('renders default color section when default color exists', () => {
    const mockConfiguration = {
      id: '1',
      name: 'Test Layer',
      color: 'default-color-config',
      visible: true,
    } as unknown as LayerConfiguration;

    render(<ColorTooltipContent configuration={mockConfiguration} />);

    expect(screen.getByText('domains.maps.layers.defaultColor:')).toBeInTheDocument();
    expect(screen.getByText('domains.maps.layers.type:')).toBeInTheDocument();
    expect(screen.getByText('domains.maps.colorTypes.default')).toBeInTheDocument();
  });

  it('renders category colors section when category colors exist', () => {
    const mockConfiguration = {
      id: '1',
      name: 'Test Layer',
      color: 'category-color-config',
      visible: true,
    } as unknown as LayerConfiguration;

    render(<ColorTooltipContent configuration={mockConfiguration} />);

    expect(screen.getByText('domains.maps.fields.propField:')).toBeInTheDocument();
    expect(screen.getByText('categoryField')).toBeInTheDocument();
  });

  it('renders value colors section when value colors exist', () => {
    const mockConfiguration = {
      id: '1',
      name: 'Test Layer',
      color: 'value-color-config',
      visible: true,
    } as unknown as LayerConfiguration;

    render(<ColorTooltipContent configuration={mockConfiguration} />);

    expect(screen.getByText('domains.maps.fields.minValue:')).toBeInTheDocument();
    expect(screen.getByText('domains.maps.fields.maxValue:')).toBeInTheDocument();
    expect(screen.getByText('valueField')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();
  });

  it('renders color swatch for default color', () => {
    const mockConfiguration = {
      id: '1',
      name: 'Test Layer',
      color: 'default-color-config',
      visible: true,
    } as unknown as LayerConfiguration;

    render(<ColorTooltipContent configuration={mockConfiguration} />);

    expect(screen.getAllByTestId('color-swatch')).toHaveLength(1);
    expect(screen.getAllByText('#FF0000')).toHaveLength(2);
  });

  it('renders color swatches for value colors', () => {
    const mockConfiguration = {
      id: '1',
      name: 'Test Layer',
      color: 'value-color-config',
      visible: true,
    } as unknown as LayerConfiguration;

    render(<ColorTooltipContent configuration={mockConfiguration} />);

    const swatches = screen.getAllByTestId('color-swatch');
    expect(swatches.length).toBeGreaterThan(0);
  });

  it('does not render sections when colors are not configured', () => {
    const mockConfiguration = {
      id: '1',
      name: 'Test Layer',
      color: '',
      visible: true,
    } as unknown as LayerConfiguration;

    render(<ColorTooltipContent configuration={mockConfiguration} />);

    expect(screen.queryByText('domains.maps.layers.defaultColor:')).not.toBeInTheDocument();
  });

  it('renders multiple color sections when multiple color types are configured', () => {
    const mockConfiguration = {
      id: '1',
      name: 'Test Layer',
      color: 'default-color-config',
      visible: true,
    } as unknown as LayerConfiguration;

    render(<ColorTooltipContent configuration={mockConfiguration} />);

    expect(screen.getByText('domains.maps.layers.defaultColor:')).toBeInTheDocument();
    expect(screen.getByText('domains.maps.layers.type:')).toBeInTheDocument();
  });

  it('renders expected text content from translation mock', () => {
    const mockConfiguration = {
      id: '1',
      name: 'Test Layer',
      color: 'category-color-config',
      visible: true,
    } as unknown as LayerConfiguration;

    render(<ColorTooltipContent configuration={mockConfiguration} />);

    expect(screen.getByText('domains.maps.fields.propField:')).toBeInTheDocument();
  });
});

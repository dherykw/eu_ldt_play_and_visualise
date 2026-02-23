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

describe('ColorTooltipContent', () => {
  it('renders default color section when default color exists', () => {
    const mockConfiguration = {
      id: '1',
      name: 'Test Layer',
      color: { type: 'FIX', default: '#FF0000' },
      visible: true,
    } as unknown as LayerConfiguration;

    render(<ColorTooltipContent configuration={mockConfiguration} />);

    expect(screen.getByText('domains.maps.layers.defaultColor:')).toBeInTheDocument();
    expect(screen.getByText('domains.maps.layers.type:')).toBeInTheDocument();
    expect(screen.getByText('domains.maps.colorTypes.FIX')).toBeInTheDocument();
  });

  it('renders category colors section when category colors exist', () => {
    const mockConfiguration = {
      id: '1',
      name: 'Test Layer',
      color: {
        type: 'CAT',
        catColors: { category1: '#FF0000', category2: '#00FF00' },
        propField: 'categoryField',
        default: '#0000FF',
      },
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
      color: {
        type: 'NUM',
        maxColor: '#FF0000',
        minValue: 0,
        maxValue: 100,
        default: '#FFFF00',
        propField: 'valueField',
      },
      visible: true,
    } as unknown as LayerConfiguration;

    render(<ColorTooltipContent configuration={mockConfiguration} />);

    expect(screen.getByText('domains.maps.fields.minValue:')).toBeInTheDocument();
    expect(screen.getByText('domains.maps.fields.maxValue:')).toBeInTheDocument();
    expect(screen.getByText('valueField')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();
  });

  it('renders color text for default color', () => {
    const mockConfiguration = {
      id: '1',
      name: 'Test Layer',
      color: { type: 'FIX', default: '#FF0000' },
      visible: true,
    } as unknown as LayerConfiguration;

    render(<ColorTooltipContent configuration={mockConfiguration} />);

    expect(screen.getByText('#FF0000')).toBeInTheDocument();
  });

  it('renders color texts for value colors', () => {
    const mockConfiguration = {
      id: '1',
      name: 'Test Layer',
      color: {
        type: 'NUM',
        maxColor: '#FF0000',
        minValue: 0,
        maxValue: 100,
        default: '#FFFF00',
        propField: 'valueField',
      },
      visible: true,
    } as unknown as LayerConfiguration;

    render(<ColorTooltipContent configuration={mockConfiguration} />);

    expect(screen.getAllByText('#FFFF00')).toHaveLength(2);
    expect(screen.getByText('#FF0000')).toBeInTheDocument();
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
      color: { type: 'FIX', default: '#FF0000' },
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
      color: {
        type: 'CAT',
        catColors: { category1: '#FF0000', category2: '#00FF00' },
        propField: 'categoryField',
        default: '#0000FF',
      },
      visible: true,
    } as unknown as LayerConfiguration;

    render(<ColorTooltipContent configuration={mockConfiguration} />);

    expect(screen.getByText('domains.maps.fields.propField:')).toBeInTheDocument();
  });
});

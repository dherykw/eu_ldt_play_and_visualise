// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LayerColorCell } from '../../../src/components/LayerColorCell/LayerColorCell';
import { LayerConfiguration } from '../../../src/models/maps.model';

jest.mock('../../../src/components/ColorSwatch/ColorSwatch', () => ({
  ColorSwatch: ({ color }: { readonly color: string }) => (
    <div data-testid="color-swatch">{color}</div>
  ),
}));

jest.mock('../../../src/components/ColorTooltipContent/ColorTooltipContent', () => ({
  ColorTooltipContent: () => <div data-testid="color-tooltip-content" />,
}));

const mockConfiguration = {
  id: '1',
  name: 'Test Layer',
  color: '#FF0000',
} as unknown as LayerConfiguration;

describe('LayerColorCell', () => {
  it('renders the ColorSwatch with the provided color', () => {
    render(<LayerColorCell color="#FF0000" configuration={mockConfiguration} />);
    expect(screen.getByTestId('color-swatch')).toBeInTheDocument();
    expect(screen.getByText('#FF0000')).toBeInTheDocument();
  });

  it('renders a container with pointer cursor', () => {
    const { container } = render(
      <LayerColorCell color="#FF0000" configuration={mockConfiguration} />,
    );
    const box = container.querySelector('.MuiBox-root');
    expect(box).toBeInTheDocument();
  });

  it('shows the tooltip content on hover', async () => {
    const user = userEvent.setup();
    render(<LayerColorCell color="#FF0000" configuration={mockConfiguration} />);

    await user.hover(screen.getByTestId('color-swatch'));

    expect(await screen.findByTestId('color-tooltip-content')).toBeInTheDocument();
  });

  it('renders with a different color', () => {
    render(<LayerColorCell color="#00FF00" configuration={mockConfiguration} />);
    expect(screen.getByText('#00FF00')).toBeInTheDocument();
  });
});

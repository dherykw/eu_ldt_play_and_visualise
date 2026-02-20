// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { render } from '@testing-library/react';
import { ColorSwatch } from '../../../src/components/ColorSwatch/ColorSwatch';

describe('ColorSwatch', () => {
  it('renders without crashing', () => {
    const { container } = render(<ColorSwatch color="#FF0000" />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it('applies the backgroundColor style with the provided color', () => {
    const { container } = render(<ColorSwatch color="#FF0000" />);
    const box = container.firstChild as HTMLElement;
    expect(box).toHaveStyle({ backgroundColor: '#FF0000' });
  });

  it('applies different colors correctly', () => {
    const { container } = render(<ColorSwatch color="#00FF00" />);
    const box = container.firstChild as HTMLElement;
    expect(box).toHaveStyle({ backgroundColor: '#00FF00' });
  });

  it('renders with a hex color shorthand', () => {
    const { container } = render(<ColorSwatch color="#FFF" />);
    const box = container.firstChild as HTMLElement;
    expect(box).toHaveStyle({ backgroundColor: '#FFF' });
  });

  it('renders with a named color', () => {
    const { container } = render(<ColorSwatch color="red" />);
    const box = container.firstChild as HTMLElement;
    expect(box).toHaveStyle({ backgroundColor: 'red' });
  });

  it('renders with an rgb color', () => {
    const { container } = render(<ColorSwatch color="rgb(255, 0, 0)" />);
    const box = container.firstChild as HTMLElement;
    expect(box).toHaveStyle({ backgroundColor: 'rgb(255, 0, 0)' });
  });

  it('renders a single element', () => {
    const { container } = render(<ColorSwatch color="#123456" />);
    expect(container.childElementCount).toBe(1);
  });
});

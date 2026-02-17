// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { XRButton } from '../../../../src/components/FirstPersonView/XRButton';

describe('XRButton', () => {
  it('renders VR button with correct attributes', () => {
    const mockOnClick = jest.fn();
    render(<XRButton onClick={mockOnClick} sessionMode="immersive-vr" />);

    const img = screen.getByRole('img');
    expect(img).toHaveAttribute('alt', 'VR');
    expect(img).toHaveAttribute('width', '56');
    expect(img).toHaveAttribute('height', '56');
  });

  it('renders AR button with correct attributes', () => {
    const mockOnClick = jest.fn();
    render(<XRButton onClick={mockOnClick} sessionMode="immersive-ar" />);

    const img = screen.getByRole('img');
    expect(img).toHaveAttribute('alt', 'AR');
    expect(img).toHaveAttribute('width', '56');
    expect(img).toHaveAttribute('height', '56');
  });

  it('calls onClick handler when button is clicked', () => {
    const mockOnClick = jest.fn();
    render(<XRButton onClick={mockOnClick} sessionMode="immersive-vr" />);

    const button = screen.getByRole('button');
    fireEvent.click(button);

    expect(mockOnClick).toHaveBeenCalledTimes(1);
  });

  it('renders button with correct type attribute', () => {
    const mockOnClick = jest.fn();
    render(<XRButton onClick={mockOnClick} sessionMode="immersive-vr" />);

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('type', 'button');
  });
});

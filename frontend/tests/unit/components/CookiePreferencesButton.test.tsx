// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import CookiePreferencesButton from '../../../src/components/CookieBanner/CookiePreferencesButton';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('CookiePreferencesButton', () => {
  test('should render the button with cookie icon and text', () => {
    const mockOnClick = jest.fn();

    render(<CookiePreferencesButton onClick={mockOnClick} />);

    expect(screen.getByRole('button')).toBeInTheDocument();
    expect(screen.getByText('domains.cookies.buttons.preferences')).toBeInTheDocument();
    expect(screen.getByTestId('CookieOutlinedIcon')).toBeInTheDocument();
  });

  test('should call onClick when button is clicked', () => {
    const mockOnClick = jest.fn();

    render(<CookiePreferencesButton onClick={mockOnClick} />);

    const button = screen.getByRole('button');
    fireEvent.click(button);

    expect(mockOnClick).toHaveBeenCalledTimes(1);
  });

  test('should have correct positioning styles', () => {
    const mockOnClick = jest.fn();

    const { container } = render(<CookiePreferencesButton onClick={mockOnClick} />);

    const box = container.querySelector('div');
    expect(box).toHaveStyle({
      position: 'fixed',
      bottom: '6px',
      right: '6px',
      zIndex: '1000',
    });
  });
});

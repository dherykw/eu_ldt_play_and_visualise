// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { useTranslation } from 'react-i18next';
import UserLanguageMenu from '../../../../src/components/Language/UserLanguageMenu';

jest.mock('react-i18next', () => ({
  useTranslation: jest.fn(),
}));

const mockChangeLanguage = jest.fn();

function setupI18nMock(language: string) {
  (useTranslation as jest.Mock).mockReturnValue({
    t: (key: string) => key,
    i18n: {
      language,
      changeLanguage: mockChangeLanguage,
    },
  });
}

describe('UserLanguageMenu', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupI18nMock('en-GB');
  });

  test('renders the language button with the correct label for a known language', () => {
    render(<UserLanguageMenu />);

    expect(screen.getByTestId('language-button')).toHaveTextContent('GB');
  });

  test.each([
    ['en-GB', 'GB'],
    ['es-ES', 'ES'],
    ['fr-FR', 'FR'],
    ['de-DE', 'DE'],
  ])('renders correct label for language %s', (language, expectedLabel) => {
    setupI18nMock(language);
    render(<UserLanguageMenu />);

    expect(screen.getByTestId('language-button')).toHaveTextContent(expectedLabel);
  });

  test('renders a fallback label (first 2 chars uppercased) for an unknown language', () => {
    setupI18nMock('pt-PT');
    render(<UserLanguageMenu />);

    expect(screen.getByTestId('language-button')).toHaveTextContent('PT');
  });

  test('menu is closed by default', () => {
    render(<UserLanguageMenu />);

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('opens the menu when the language button is clicked', () => {
    render(<UserLanguageMenu />);

    fireEvent.click(screen.getByTestId('language-button'));

    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  test('renders all 4 supported language options in the menu', () => {
    render(<UserLanguageMenu />);

    fireEvent.click(screen.getByTestId('language-button'));

    expect(screen.getByRole('menuitem', { name: 'GB' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'ES' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'FR' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'DE' })).toBeInTheDocument();
  });

  test('marks the current language menu item as selected', () => {
    setupI18nMock('fr-FR');
    render(<UserLanguageMenu />);

    fireEvent.click(screen.getByTestId('language-button'));

    expect(screen.getByRole('menuitem', { name: 'FR' })).toHaveClass('Mui-selected');
    expect(screen.getByRole('menuitem', { name: 'GB' })).not.toHaveClass('Mui-selected');
  });

  test('calls i18n.changeLanguage with the correct language code when a menu item is clicked', () => {
    render(<UserLanguageMenu />);

    fireEvent.click(screen.getByTestId('language-button'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'ES' }));

    expect(mockChangeLanguage).toHaveBeenCalledTimes(1);
    expect(mockChangeLanguage).toHaveBeenCalledWith('es-ES');
  });

  test('closes the menu after selecting a language', () => {
    render(<UserLanguageMenu />);

    fireEvent.click(screen.getByTestId('language-button'));
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('menuitem', { name: 'DE' }));

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('closes the menu when clicking outside (onClose)', () => {
    render(<UserLanguageMenu />);

    fireEvent.click(screen.getByTestId('language-button'));
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { fireEvent, render, screen } from '@testing-library/react';
import PVButton from '../../../../src/components/PVButton/PVButton';
import getComponentStyles from '../../../../src/theme/getComponentStyles';

jest.mock('../../../../src/theme/getComponentStyles');

const mockGetComponentStyles = jest.mocked(getComponentStyles);

const mockTheme = createTheme();

function renderWithTheme(ui: React.ReactElement) {
  return render(<ThemeProvider theme={mockTheme}>{ui}</ThemeProvider>);
}

describe('PVButton', () => {
  const mockOnClick = jest.fn();

  beforeEach(() => {
    mockOnClick.mockClear();
    mockGetComponentStyles.mockClear();
    mockGetComponentStyles.mockReturnValue({
      display: 'inline-flex',
      alignItems: 'center',
      padding: '8px 16px',
      borderRadius: '4px',
      fontWeight: 'normal',
      fontSize: '14px',
      backgroundColor: '#1976d2',
      color: '#ffffff',
    });
  });

  it('renders button with children content', () => {
    renderWithTheme(<PVButton variants={{ type: 'primary', scope: 'tools' }}>Click me</PVButton>);

    expect(screen.getByRole('button')).toBeInTheDocument();
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('applies primary type variant correctly', () => {
    renderWithTheme(
      <PVButton variants={{ type: 'primary', scope: 'tools' }}>primary Button</PVButton>,
    );

    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
  });

  it('applies secondary type variant correctly', () => {
    renderWithTheme(
      <PVButton variants={{ type: 'secondary', scope: 'crud' }}>secondary Button</PVButton>,
    );

    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
  });

  it('applies tools scope variant correctly', () => {
    renderWithTheme(
      <PVButton variants={{ type: 'primary', scope: 'tools' }}>Tools Button</PVButton>,
    );

    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
  });

  it('applies crud scope variant correctly', () => {
    renderWithTheme(<PVButton variants={{ type: 'primary', scope: 'crud' }}>CRUD Button</PVButton>);

    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
  });

  it('handles onClick event correctly', () => {
    renderWithTheme(
      <PVButton variants={{ type: 'primary', scope: 'tools' }} onClick={mockOnClick}>
        Clickable Button
      </PVButton>,
    );

    const button = screen.getByRole('button');
    fireEvent.click(button);

    expect(mockOnClick).toHaveBeenCalledTimes(1);
  });

  it('is disabled when modifiers.disabled is true', () => {
    renderWithTheme(
      <PVButton variants={{ type: 'primary', scope: 'tools' }} modifiers={{ disabled: true }}>
        Disabled Button
      </PVButton>,
    );

    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
  });

  it('passes modifiers to getComponentStyles and disabled state is controlled by modifiers.disabled', () => {
    renderWithTheme(
      <PVButton variants={{ type: 'primary', scope: 'tools' }} modifiers={{ disabled: true }}>
        Modifiers Test
      </PVButton>,
    );

    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(mockGetComponentStyles).toHaveBeenCalledWith(expect.any(Object), 'PVButton', {
      type: 'outlined',
      scope: 'tools',
      disabled: true,
    });
  });

  it('is enabled by default', () => {
    renderWithTheme(
      <PVButton variants={{ type: 'primary', scope: 'tools' }}>Enabled Button</PVButton>,
    );

    const button = screen.getByRole('button');
    expect(button).toBeEnabled();
  });

  it('does not call onClick when button is disabled', () => {
    renderWithTheme(
      <PVButton
        variants={{ type: 'primary', scope: 'tools' }}
        onClick={mockOnClick}
        modifiers={{ disabled: true }}
      >
        Disabled Clickable Button
      </PVButton>,
    );

    const button = screen.getByRole('button');
    fireEvent.click(button);

    expect(mockOnClick).not.toHaveBeenCalled();
  });

  it('calls getComponentStyles with correct parameters', () => {
    renderWithTheme(
      <PVButton variants={{ type: 'primary', scope: 'tools' }} modifiers={{ disabled: true }}>
        Test Button
      </PVButton>,
    );

    expect(mockGetComponentStyles).toHaveBeenCalledWith(expect.any(Object), 'PVButton', {
      type: 'outlined',
      scope: 'tools',
      disabled: true,
    });
  });

  it('works without modifiers prop', () => {
    renderWithTheme(
      <PVButton variants={{ type: 'primary', scope: 'tools' }}>No Modifiers Button</PVButton>,
    );

    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
    expect(button).toBeEnabled();
  });

  it('works without onClick prop', () => {
    renderWithTheme(
      <PVButton variants={{ type: 'primary', scope: 'tools' }}>No Click Handler</PVButton>,
    );

    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();

    fireEvent.click(button);
  });

  it('applies custom styles from getComponentStyles', () => {
    const customStyles = {
      display: 'inline-flex',
      alignItems: 'center',
      padding: '10px 20px',
      borderRadius: '4px',
      fontWeight: 'normal',
      fontSize: '14px',
      backgroundColor: '#ff0000',
      color: '#ffffff',
    };

    mockGetComponentStyles.mockReturnValueOnce(customStyles);

    renderWithTheme(
      <PVButton variants={{ type: 'secondary', scope: 'crud' }}>Custom Styled Button</PVButton>,
    );

    const button = screen.getByRole('button');
    expect(button).toHaveStyle('background-color: #ff0000');
    expect(button).toHaveStyle('color: #ffffff');
    expect(button).toHaveStyle('padding: 10px 20px');
  });

  describe('variantsMapper functionality', () => {
    it('maps primary-tools to outlined variant', () => {
      renderWithTheme(
        <PVButton variants={{ type: 'primary', scope: 'tools' }}>Test Button</PVButton>,
      );

      expect(mockGetComponentStyles).toHaveBeenCalledWith(expect.any(Object), 'PVButton', {
        type: 'outlined',
        scope: 'tools',
      });
    });

    it('maps primary-crud to contained variant', () => {
      renderWithTheme(
        <PVButton variants={{ type: 'primary', scope: 'crud' }}>Test Button</PVButton>,
      );

      expect(mockGetComponentStyles).toHaveBeenCalledWith(expect.any(Object), 'PVButton', {
        type: 'contained',
        scope: 'crud',
      });
    });

    it('maps secondary-crud to outlined variant', () => {
      renderWithTheme(
        <PVButton variants={{ type: 'secondary', scope: 'crud' }}>Test Button</PVButton>,
      );

      expect(mockGetComponentStyles).toHaveBeenCalledWith(expect.any(Object), 'PVButton', {
        type: 'outlined',
        scope: 'crud',
      });
    });

    it('maps primary-openMap to text variant', () => {
      renderWithTheme(
        <PVButton variants={{ type: 'primary', scope: 'openMap' }}>Test Button</PVButton>,
      );

      expect(mockGetComponentStyles).toHaveBeenCalledWith(expect.any(Object), 'PVButton', {
        type: 'text',
        scope: 'openMap',
      });
    });

    it('maps primary-map to text variant', () => {
      renderWithTheme(
        <PVButton variants={{ type: 'primary', scope: 'map' }}>Test Button</PVButton>,
      );

      expect(mockGetComponentStyles).toHaveBeenCalledWith(expect.any(Object), 'PVButton', {
        type: 'text',
        scope: 'map',
      });
    });

    it('maps primary-mapCompare to text variant', () => {
      renderWithTheme(
        <PVButton variants={{ type: 'primary', scope: 'mapCompare' }}>Test Button</PVButton>,
      );

      expect(mockGetComponentStyles).toHaveBeenCalledWith(expect.any(Object), 'PVButton', {
        type: 'text',
        scope: 'mapCompare',
      });
    });

    it('defaults to contained variant for unmapped combinations', () => {
      renderWithTheme(
        <PVButton variants={{ type: 'tertiary', scope: 'tools' }}>Test Button</PVButton>,
      );

      expect(mockGetComponentStyles).toHaveBeenCalledWith(expect.any(Object), 'PVButton', {
        type: 'contained',
        scope: 'tools',
      });
    });
  });

  describe('modifiers functionality', () => {
    it('passes selected modifier to getComponentStyles', () => {
      renderWithTheme(
        <PVButton variants={{ type: 'primary', scope: 'tools' }} modifiers={{ selected: true }}>
          Selected Button
        </PVButton>,
      );

      expect(mockGetComponentStyles).toHaveBeenCalledWith(expect.any(Object), 'PVButton', {
        type: 'outlined',
        scope: 'tools',
        selected: true,
      });
    });

    it('passes both disabled and selected modifiers to getComponentStyles', () => {
      renderWithTheme(
        <PVButton
          variants={{ type: 'primary', scope: 'crud' }}
          modifiers={{ disabled: true, selected: true }}
        >
          Modified Button
        </PVButton>,
      );

      expect(mockGetComponentStyles).toHaveBeenCalledWith(expect.any(Object), 'PVButton', {
        type: 'contained',
        scope: 'crud',
        disabled: true,
        selected: true,
      });
    });
  });

  describe('startIcon functionality', () => {
    it('renders button with startIcon', () => {
      const TestIcon = () => <span data-testid="test-icon">+</span>;

      renderWithTheme(
        <PVButton variants={{ type: 'primary', scope: 'crud' }} startIcon={<TestIcon />}>
          Create
        </PVButton>,
      );

      expect(screen.getByRole('button')).toBeInTheDocument();
      expect(screen.getByText('Create')).toBeInTheDocument();
      expect(screen.getByTestId('test-icon')).toBeInTheDocument();
    });

    it('applies custom styles when startIcon is provided', () => {
      const TestIcon = () => <span data-testid="test-icon">+</span>;

      renderWithTheme(
        <PVButton variants={{ type: 'primary', scope: 'crud' }} startIcon={<TestIcon />}>
          Create
        </PVButton>,
      );

      const button = screen.getByRole('button');
      expect(button).toHaveStyle('font-size: 14px');
    });

    it('does not apply startIcon styles when startIcon is not provided', () => {
      renderWithTheme(<PVButton variants={{ type: 'primary', scope: 'crud' }}>Create</PVButton>);

      const button = screen.getByRole('button');
      expect(button).toBeInTheDocument();
    });
  });
});

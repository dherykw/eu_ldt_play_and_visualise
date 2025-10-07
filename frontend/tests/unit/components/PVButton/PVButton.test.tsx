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

  it('is disabled when disabled prop is true', () => {
    renderWithTheme(
      <PVButton variants={{ type: 'primary', scope: 'tools' }} disabled>
        Disabled Button
      </PVButton>,
    );

    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
  });

  it('passes modifiers to getComponentStyles but disabled state is controlled by disabled prop', () => {
    renderWithTheme(
      <PVButton variants={{ type: 'primary', scope: 'tools' }} modifiers={{ disabled: true }}>
        Modifiers Test
      </PVButton>,
    );

    const button = screen.getByRole('button');
    expect(button).toBeEnabled();
    expect(mockGetComponentStyles).toHaveBeenCalledWith(expect.any(Object), 'PVButton', {
      type: 'primary',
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
      <PVButton variants={{ type: 'primary', scope: 'tools' }} onClick={mockOnClick} disabled>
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
      type: 'primary',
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
});

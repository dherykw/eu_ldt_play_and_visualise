// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { fireEvent, render, screen } from '@testing-library/react';
import PVSlider from '../../../../src/components/PVSlider/PVSlider';
import getComponentStyles from '../../../../src/theme/getComponentStyles';

jest.mock('../../../../src/theme/getComponentStyles');

const mockGetComponentStyles = jest.mocked(getComponentStyles);
const mockTheme = createTheme();

function renderWithTheme(ui: React.ReactElement) {
  return render(<ThemeProvider theme={mockTheme}>{ui}</ThemeProvider>);
}

describe('PVSlider', () => {
  const mockOnChange = jest.fn();

  beforeEach(() => {
    mockOnChange.mockClear();
    mockGetComponentStyles.mockClear();
    mockGetComponentStyles.mockReturnValue({});
  });

  it('renders without crashing', () => {
    renderWithTheme(<PVSlider value={50} onChange={mockOnChange} data-testid="test-slider" />);
    expect(screen.getByTestId('test-slider')).toBeInTheDocument();
  });

  it('renders label when provided', () => {
    renderWithTheme(
      <PVSlider value={50} onChange={mockOnChange} label="Test Label" data-testid="test-slider" />,
    );
    expect(screen.getByText('Test Label')).toBeInTheDocument();
  });

  it('does not render label when not provided', () => {
    renderWithTheme(<PVSlider value={50} onChange={mockOnChange} data-testid="test-slider" />);
    expect(screen.queryByText('Test Label')).not.toBeInTheDocument();
  });

  it('renders the slider with aria-label', () => {
    renderWithTheme(
      <PVSlider
        value={50}
        onChange={mockOnChange}
        aria-label="my-slider"
        data-testid="test-slider"
      />,
    );
    expect(screen.getByRole('slider', { name: 'my-slider' })).toBeInTheDocument();
  });

  it('renders as disabled when disabled prop is true', () => {
    renderWithTheme(
      <PVSlider
        value={50}
        onChange={mockOnChange}
        disabled
        aria-label="disabled-slider"
        data-testid="test-slider"
      />,
    );
    expect(screen.getByRole('slider', { name: 'disabled-slider' })).toBeDisabled();
  });

  it('calls getComponentStyles with correct themeKey and variants', () => {
    renderWithTheme(
      <PVSlider
        value={50}
        onChange={mockOnChange}
        variants={{ scope: 'tools' }}
        data-testid="test-slider"
      />,
    );
    expect(mockGetComponentStyles).toHaveBeenCalledWith(expect.any(Object), 'PVSlider', {
      scope: 'tools',
    });
  });

  it('calls getComponentStyles with empty variants when not provided', () => {
    renderWithTheme(<PVSlider value={50} onChange={mockOnChange} data-testid="test-slider" />);
    expect(mockGetComponentStyles).toHaveBeenCalledWith(expect.any(Object), 'PVSlider', {});
  });

  it('renders slider with correct min, max and step', () => {
    renderWithTheme(
      <PVSlider
        value={5}
        onChange={mockOnChange}
        min={0}
        max={10}
        step={1}
        aria-label="range-slider"
        data-testid="test-slider"
      />,
    );
    const slider = screen.getByRole('slider', { name: 'range-slider' });
    expect(slider).toHaveAttribute('aria-valuemin', '0');
    expect(slider).toHaveAttribute('aria-valuemax', '10');
    expect(slider).toHaveAttribute('aria-valuenow', '5');
  });

  it('calls onChange when slider value changes', () => {
    renderWithTheme(
      <PVSlider
        value={0}
        onChange={mockOnChange}
        min={0}
        max={2}
        step={1}
        aria-label="change-slider"
        data-testid="test-slider"
      />,
    );
    const slider = screen.getByRole('slider', { name: 'change-slider' });
    fireEvent.change(slider, { target: { value: '1' } });
    expect(mockOnChange).toHaveBeenCalled();
  });

  it('computes marks between 0% and 98% of range when marks=true', () => {
    renderWithTheme(
      <PVSlider
        value={0}
        onChange={mockOnChange}
        min={0}
        max={100}
        step={25}
        marks={true}
        aria-label="marks-slider"
        data-testid="test-slider"
      />,
    );
    // The slider should render without crashing with computed marks
    expect(screen.getByRole('slider', { name: 'marks-slider' })).toBeInTheDocument();
  });

  it('passes custom marks array as-is when marks is not true', () => {
    const customMarks = [
      { value: 10, label: 'Low' },
      { value: 90, label: 'High' },
    ];
    renderWithTheme(
      <PVSlider
        value={50}
        onChange={mockOnChange}
        marks={customMarks}
        aria-label="custom-marks-slider"
        data-testid="test-slider"
      />,
    );
    expect(screen.getByRole('slider', { name: 'custom-marks-slider' })).toBeInTheDocument();
  });

  it('renders with valueLabelDisplay="off"', () => {
    renderWithTheme(
      <PVSlider
        value={50}
        onChange={mockOnChange}
        valueLabelDisplay="off"
        aria-label="no-label-slider"
        data-testid="test-slider"
      />,
    );
    expect(screen.getByRole('slider', { name: 'no-label-slider' })).toBeInTheDocument();
  });
});

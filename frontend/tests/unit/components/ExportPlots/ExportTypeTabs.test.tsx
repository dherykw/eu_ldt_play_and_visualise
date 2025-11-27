// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ExportTypeTabs from '../../../../src/components/ExportPlots/ExportTypeTaps';

// Mock PVButton
jest.mock('../../../../src/components/PVButton/PVButton', () => {
  function PVButtonMock({
    children,
    onClick,
    modifiers,
  }: {
    readonly children: React.ReactNode;
    readonly onClick: () => void;
    readonly modifiers?: { exportPlotSelected?: boolean };
  }) {
    const childText = typeof children === 'string' ? children : 'button';
    return (
      <button
        type="button"
        onClick={onClick}
        data-testid={`button-${childText}`}
        data-selected={modifiers?.exportPlotSelected}
      >
        {children}
      </button>
    );
  }
  PVButtonMock.defaultProps = {
    modifiers: {},
  };
  return PVButtonMock;
});

describe('ExportTypeTabs Component', () => {
  const mockOnChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should render both image and data buttons', () => {
    render(<ExportTypeTabs value onChange={mockOnChange} />);

    expect(screen.getByTestId('button-domains.maps.export.image')).toBeInTheDocument();
    expect(screen.getByTestId('button-domains.maps.export.data')).toBeInTheDocument();
  });

  test('should display translated labels for buttons', () => {
    render(<ExportTypeTabs value onChange={mockOnChange} />);

    expect(screen.getByText('domains.maps.export.image')).toBeInTheDocument();
    expect(screen.getByText('domains.maps.export.data')).toBeInTheDocument();
  });

  test('should mark image button as selected when value is true', () => {
    render(<ExportTypeTabs value onChange={mockOnChange} />);

    const imageButton = screen.getByTestId('button-domains.maps.export.image');
    const dataButton = screen.getByTestId('button-domains.maps.export.data');

    expect(imageButton).toHaveAttribute('data-selected', 'true');
    expect(dataButton).toHaveAttribute('data-selected', 'false');
  });

  test('should mark data button as selected when value is false', () => {
    render(<ExportTypeTabs value={false} onChange={mockOnChange} />);

    const imageButton = screen.getByTestId('button-domains.maps.export.image');
    const dataButton = screen.getByTestId('button-domains.maps.export.data');

    expect(imageButton).toHaveAttribute('data-selected', 'false');
    expect(dataButton).toHaveAttribute('data-selected', 'true');
  });

  test('should call onChange when image button is clicked', async () => {
    const user = userEvent.setup();
    render(<ExportTypeTabs value onChange={mockOnChange} />);

    const imageButton = screen.getByTestId('button-domains.maps.export.image');
    await user.click(imageButton);

    expect(mockOnChange).toHaveBeenCalledTimes(1);
  });

  test('should call onChange when data button is clicked', async () => {
    const user = userEvent.setup();
    render(<ExportTypeTabs value onChange={mockOnChange} />);

    const dataButton = screen.getByTestId('button-domains.maps.export.data');
    await user.click(dataButton);

    expect(mockOnChange).toHaveBeenCalledTimes(1);
  });

  test('should render buttons in a flex container', () => {
    const { container } = render(<ExportTypeTabs value onChange={mockOnChange} />);

    const boxElement = container.firstChild;
    expect(boxElement).toBeInTheDocument();
  });

  test('should toggle selection state correctly', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<ExportTypeTabs value onChange={mockOnChange} />);

    let imageButton = screen.getByTestId('button-domains.maps.export.image');
    let dataButton = screen.getByTestId('button-domains.maps.export.data');

    expect(imageButton).toHaveAttribute('data-selected', 'true');
    expect(dataButton).toHaveAttribute('data-selected', 'false');

    await user.click(dataButton);
    expect(mockOnChange).toHaveBeenCalledTimes(1);

    rerender(<ExportTypeTabs value={false} onChange={mockOnChange} />);

    imageButton = screen.getByTestId('button-domains.maps.export.image');
    dataButton = screen.getByTestId('button-domains.maps.export.data');

    expect(imageButton).toHaveAttribute('data-selected', 'false');
    expect(dataButton).toHaveAttribute('data-selected', 'true');
  });

  test('should handle multiple clicks on same button', async () => {
    const user = userEvent.setup();
    render(<ExportTypeTabs value onChange={mockOnChange} />);

    const imageButton = screen.getByTestId('button-domains.maps.export.image');

    await user.click(imageButton);
    await user.click(imageButton);
    await user.click(imageButton);

    expect(mockOnChange).toHaveBeenCalledTimes(3);
  });

  test('should render with correct button variants and modifiers', () => {
    render(<ExportTypeTabs value onChange={mockOnChange} />);

    const imageButton = screen.getByTestId('button-domains.maps.export.image');
    const dataButton = screen.getByTestId('button-domains.maps.export.data');

    expect(imageButton).toHaveAttribute('data-selected', 'true');
    expect(dataButton).toHaveAttribute('data-selected', 'false');
  });
});

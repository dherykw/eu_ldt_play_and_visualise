// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import FormViewButtons from '../../../../src/components/Forms/FormViewButtons';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        'common.export': 'Export',
        'common.edit': 'Edit',
        'common.remove': 'Remove',
        'domains.maps.export.exporting': 'Exporting...',
      };
      return translations[key] || key;
    },
  }),
}));

describe('FormViewButtons', () => {
  const mockOnEdit = jest.fn();
  const mockOnDelete = jest.fn();
  const mockOnExport = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render with menu button', () => {
    render(<FormViewButtons onEdit={mockOnEdit} onDelete={mockOnDelete} />);

    const menuButton = screen.getByLabelText('more');
    expect(menuButton).toBeInTheDocument();
  });

  it('should open menu when button is clicked', async () => {
    render(<FormViewButtons onEdit={mockOnEdit} onDelete={mockOnDelete} />);

    const menuButton = screen.getByLabelText('more');
    fireEvent.click(menuButton);

    await waitFor(() => {
      expect(screen.getByRole('menu')).toBeInTheDocument();
      expect(screen.getByText('Edit')).toBeInTheDocument();
      expect(screen.getByText('Remove')).toBeInTheDocument();
    });
  });

  it('should call onEdit when Edit menu item is clicked', async () => {
    render(<FormViewButtons onEdit={mockOnEdit} onDelete={mockOnDelete} />);

    const menuButton = screen.getByLabelText('more');
    fireEvent.click(menuButton);

    await waitFor(() => {
      expect(screen.getByText('Edit')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Edit'));

    expect(mockOnEdit).toHaveBeenCalledTimes(1);
  });

  it('should call onDelete when Remove menu item is clicked', async () => {
    render(<FormViewButtons onEdit={mockOnEdit} onDelete={mockOnDelete} />);

    const menuButton = screen.getByLabelText('more');
    fireEvent.click(menuButton);

    await waitFor(() => {
      expect(screen.getByText('Remove')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Remove'));

    expect(mockOnDelete).toHaveBeenCalledTimes(1);
  });

  it('should close menu after Edit is clicked', async () => {
    render(<FormViewButtons onEdit={mockOnEdit} onDelete={mockOnDelete} />);

    const menuButton = screen.getByLabelText('more');
    fireEvent.click(menuButton);

    await waitFor(() => {
      expect(screen.getByText('Edit')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Edit'));

    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  });

  it('should close menu after Remove is clicked', async () => {
    render(<FormViewButtons onEdit={mockOnEdit} onDelete={mockOnDelete} />);

    const menuButton = screen.getByLabelText('more');
    fireEvent.click(menuButton);

    await waitFor(() => {
      expect(screen.getByText('Remove')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Remove'));

    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  });

  it('should render Export button when onExport is provided', () => {
    render(<FormViewButtons onEdit={mockOnEdit} onDelete={mockOnDelete} onExport={mockOnExport} />);

    expect(screen.getByLabelText('Export')).toBeInTheDocument();
    expect(screen.getByText('Export')).toBeInTheDocument();
  });

  it('should not render Export button when onExport is not provided', () => {
    render(<FormViewButtons onEdit={mockOnEdit} onDelete={mockOnDelete} />);

    expect(screen.queryByLabelText('Export')).not.toBeInTheDocument();
  });

  it('should call onExport when Export button is clicked', async () => {
    mockOnExport.mockResolvedValue(undefined);

    render(<FormViewButtons onEdit={mockOnEdit} onDelete={mockOnDelete} onExport={mockOnExport} />);

    const exportButton = screen.getByLabelText('Export');
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(mockOnExport).toHaveBeenCalledTimes(1);
    });
  });

  it('should show "Exporting..." text when isExporting is true', () => {
    render(
      <FormViewButtons
        onEdit={mockOnEdit}
        onDelete={mockOnDelete}
        onExport={mockOnExport}
        isExporting
      />,
    );

    expect(screen.getByText('Exporting...')).toBeInTheDocument();
  });

  it('should disable Export button when isExporting is true', () => {
    render(
      <FormViewButtons
        onEdit={mockOnEdit}
        onDelete={mockOnDelete}
        onExport={mockOnExport}
        isExporting
      />,
    );

    const exportButton = screen.getByLabelText('Export');
    expect(exportButton).toBeDisabled();
  });

  it('should have correct aria attributes for menu button', () => {
    render(<FormViewButtons onEdit={mockOnEdit} onDelete={mockOnDelete} />);

    const menuButton = screen.getByLabelText('more');
    expect(menuButton).toHaveAttribute('id', 'view-actions-button');
    expect(menuButton).toHaveAttribute('aria-haspopup', 'true');
  });

  it('should update aria-expanded when menu is opened', async () => {
    render(<FormViewButtons onEdit={mockOnEdit} onDelete={mockOnDelete} />);

    const menuButton = screen.getByLabelText('more');
    fireEvent.click(menuButton);

    await waitFor(() => {
      expect(menuButton).toHaveAttribute('aria-expanded', 'true');
      expect(menuButton).toHaveAttribute('aria-controls', 'view-actions-menu');
    });
  });

  it('should close menu when pressing Escape', async () => {
    render(<FormViewButtons onEdit={mockOnEdit} onDelete={mockOnDelete} />);

    const menuButton = screen.getByLabelText('more');
    fireEvent.click(menuButton);

    await waitFor(() => {
      expect(screen.getByRole('menu')).toBeInTheDocument();
    });

    const menu = screen.getByRole('menu');
    fireEvent.keyDown(menu, { key: 'Escape', code: 'Escape', keyCode: 27 });

    await waitFor(
      () => {
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      },
      { timeout: 2000 },
    );
  });
});

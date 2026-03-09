// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TFunction } from 'i18next';
import ReportsPageHeader from '../../../../../src/pages/Report/components/ReportsPageHeader';

jest.mock('../../../../../src/components/Forms/PVConfirmDelete', () => {
  function PVConfirmDeleteMock({
    title,
    content,
    open,
    onCancel,
    onConfirm,
  }: {
    readonly title: string;
    readonly content: string | React.ReactNode;
    readonly open: boolean;
    readonly onCancel: () => void;
    readonly onConfirm: () => void;
  }) {
    if (!open) return null;
    return (
      <div data-testid="mock-pv-confirm-delete">
        <h2>{title}</h2>
        <div>{content}</div>
        <button onClick={onCancel}>common.cancel</button>
        <button onClick={onConfirm}>delete.buttons.confirm</button>
      </div>
    );
  }
  PVConfirmDeleteMock.displayName = 'PVConfirmDeleteMock';
  return PVConfirmDeleteMock;
});

describe('ReportsPageHeader', () => {
  const mockTFn = jest.fn((key: string) => key);
  const mockTranslation = mockTFn as unknown as TFunction<'translation', undefined>;
  const mockOnEdit = jest.fn();
  const mockOnDelete = jest.fn();
  const mockOnConfirmDelete = jest.fn();
  const mockOnExport = jest.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    jest.clearAllMocks();
    mockTFn.mockClear();
  });

  it('should render title', () => {
    render(<ReportsPageHeader title="Test Report" t={mockTranslation} />);

    expect(screen.getByText('Test Report')).toBeInTheDocument();
  });

  it('should render action buttons when actions are provided', () => {
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
      />,
    );

    expect(screen.getByText('common.export')).toBeInTheDocument();
    expect(screen.getByLabelText('more')).toBeInTheDocument();
  });

  it('should not render action buttons when no actions are provided', () => {
    render(<ReportsPageHeader title="Test Report" t={mockTranslation} />);

    expect(screen.queryByText('common.export')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('more')).not.toBeInTheDocument();
  });

  it('should open more menu when more button is clicked', () => {
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
      />,
    );

    const moreButton = screen.getByLabelText('more');
    fireEvent.click(moreButton);

    expect(screen.getByRole('menuitem', { name: /common.edit/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /common.remove/i })).toBeInTheDocument();
  });

  it('should call onEdit when edit menu item is clicked', async () => {
    const user = userEvent.setup();
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
      />,
    );

    const moreButton = screen.getByLabelText('more');
    await user.click(moreButton);

    const editMenuItem = screen.getByRole('menuitem', { name: /common.edit/i });
    await user.click(editMenuItem);

    expect(mockOnEdit).toHaveBeenCalledTimes(1);
  });

  it('should call onDelete when delete menu item is clicked', async () => {
    const user = userEvent.setup();
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onConfirmDelete: mockOnConfirmDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
      />,
    );

    const moreButton = screen.getByLabelText('more');
    await user.click(moreButton);

    const deleteMenuItem = screen.getByRole('menuitem', { name: /common.remove/i });
    await user.click(deleteMenuItem);

    await waitFor(() => {
      expect(screen.getByText('domains.reports.delete_title')).toBeInTheDocument();
    });
    const deleteDialog = screen.getByTestId('mock-pv-confirm-delete');
    expect(deleteDialog).toHaveTextContent('domains.reports.delete_body');
    expect(deleteDialog).toHaveTextContent('domains.reports.delete_body_warning_instances');

    const confirmButton = screen.getByRole('button', { name: /delete.buttons.confirm/i });
    await user.click(confirmButton);

    expect(mockOnConfirmDelete).toHaveBeenCalledTimes(1);
  });

  it('should open export confirmation dialog when export button is clicked', async () => {
    const user = userEvent.setup();
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
      />,
    );

    const exportButton = screen.getByText('common.export');
    await user.click(exportButton);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('domains.reports.export_dialog_title')).toBeInTheDocument();
    });
  });

  it('should display export dialog with correct content', async () => {
    const user = userEvent.setup();
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
      />,
    );

    const exportButton = screen.getByText('common.export');
    await user.click(exportButton);

    await waitFor(() => {
      const dialog = screen.getByRole('dialog');
      expect(within(dialog).getByText(/domains\.reports\.export_dialog_body/)).toBeInTheDocument();
    });
  });

  it('should close export dialog when cancel button is clicked', async () => {
    const user = userEvent.setup();
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
      />,
    );

    const exportButton = screen.getByText('common.export');
    await user.click(exportButton);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    await user.click(cancelButton);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('should close export dialog when close icon is clicked', async () => {
    const user = userEvent.setup();
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
      />,
    );

    const exportButton = screen.getByText('common.export');
    await user.click(exportButton);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    const closeButton = screen.getByRole('button', { name: 'close' });
    await user.click(closeButton);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('should call onExport when yes export button is clicked', async () => {
    const user = userEvent.setup();
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
      />,
    );

    const exportButton = screen.getByText('common.export');
    await user.click(exportButton);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    const yesExportButton = screen.getByRole('button', {
      name: 'domains.reports.export_dialog_confirm',
    });
    await user.click(yesExportButton);

    expect(mockOnExport).toHaveBeenCalledTimes(1);
  });

  it('should close dialog after export is confirmed', async () => {
    const user = userEvent.setup();
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
      />,
    );

    const exportButton = screen.getByText('common.export');
    await user.click(exportButton);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    const yesExportButton = screen.getByRole('button', {
      name: 'domains.reports.export_dialog_confirm',
    });
    await user.click(yesExportButton);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('should disable export button when isExporting is true', () => {
    const { rerender } = render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
        isExporting={false}
      />,
    );

    let exportButton = screen.getByText('common.export').closest('button');
    expect(exportButton).not.toHaveAttribute('disabled');

    rerender(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
        isExporting={true}
      />,
    );

    exportButton = screen.getByText('domains.maps.export.exporting').closest('button');
    expect(exportButton).toHaveAttribute('disabled');
  });

  it('should show exporting text when isExporting is true', () => {
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
        isExporting={true}
      />,
    );

    expect(screen.getByText('domains.maps.export.exporting')).toBeInTheDocument();
  });

  it('should not render export button when onExport action is not provided', () => {
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
        }}
        t={mockTranslation}
      />,
    );

    expect(screen.queryByText('common.export')).not.toBeInTheDocument();
  });

  it('should close menu when edit is clicked', async () => {
    const user = userEvent.setup();
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
      />,
    );

    const moreButton = screen.getByLabelText('more');
    await user.click(moreButton);

    const editMenuItem = screen.getByRole('menuitem', { name: /common.edit/i });
    await user.click(editMenuItem);

    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  });

  it('should close menu when delete is clicked', async () => {
    const user = userEvent.setup();
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
      />,
    );

    const moreButton = screen.getByLabelText('more');
    await user.click(moreButton);

    const deleteMenuItem = screen.getByRole('menuitem', { name: /common.remove/i });
    await user.click(deleteMenuItem);

    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  });

  it('should not call onExport when cancel is clicked', async () => {
    const user = userEvent.setup();
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
      />,
    );

    const exportButton = screen.getByText('common.export');
    await user.click(exportButton);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    await user.click(cancelButton);

    expect(mockOnExport).not.toHaveBeenCalled();
  });

  it('should not call onExport when close icon is clicked', async () => {
    const user = userEvent.setup();
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: mockOnExport,
        }}
        t={mockTranslation}
      />,
    );

    const exportButton = screen.getByText('common.export');
    await user.click(exportButton);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    const closeButton = screen.getByRole('button', { name: 'close' });
    await user.click(closeButton);

    expect(mockOnExport).not.toHaveBeenCalled();
  });

  it('should handle async onExport function', async () => {
    const user = userEvent.setup();
    const asyncOnExport = jest.fn().mockResolvedValue(undefined);

    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: asyncOnExport,
        }}
        t={mockTranslation}
      />,
    );

    const exportButton = screen.getByText('common.export');
    await user.click(exportButton);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    const confirmButton = screen.getByRole('button', {
      name: 'domains.reports.export_dialog_confirm',
    });
    await user.click(confirmButton);

    await waitFor(() => {
      expect(asyncOnExport).toHaveBeenCalledTimes(1);
    });
  });

  it('should not render without any action buttons when no actions are provided', () => {
    render(<ReportsPageHeader title="Test Report" t={mockTranslation} />);

    expect(screen.queryByText('common.export')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('more')).not.toBeInTheDocument();
  });

  it('should render with only export button when only onExport is provided', () => {
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onExport: mockOnExport,
        }}
        t={mockTranslation}
      />,
    );

    expect(screen.getByText('common.export')).toBeInTheDocument();
    expect(screen.queryByLabelText('more')).not.toBeInTheDocument();
  });

  it('should render with only menu when menu actions are provided but not export', () => {
    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
        }}
        t={mockTranslation}
      />,
    );

    expect(screen.queryByText('common.export')).not.toBeInTheDocument();
    expect(screen.getByLabelText('more')).toBeInTheDocument();
  });

  it('should handle onExport rejection gracefully', async () => {
    const user = userEvent.setup();
    const asyncOnExportWithError = jest.fn().mockRejectedValue(new Error('Export failed'));

    render(
      <ReportsPageHeader
        title="Test Report"
        actions={{
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
          onExport: asyncOnExportWithError,
        }}
        t={mockTranslation}
      />,
    );

    const exportButton = screen.getByText('common.export');
    await user.click(exportButton);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    const confirmButton = screen.getByRole('button', {
      name: 'domains.reports.export_dialog_confirm',
    });
    await user.click(confirmButton);

    await waitFor(() => {
      expect(asyncOnExportWithError).toHaveBeenCalled();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  describe('Instance History Action', () => {
    const mockOnInstanceHistory = jest.fn();

    beforeEach(() => {
      mockOnInstanceHistory.mockClear();
    });

    it('should display more menu when onInstanceHistory is the only action provided', () => {
      render(
        <ReportsPageHeader
          title="Test Report"
          actions={{
            onInstanceHistory: mockOnInstanceHistory,
          }}
          t={mockTranslation}
        />,
      );

      expect(screen.getByLabelText('more')).toBeInTheDocument();
    });

    it('should display Instance History menu item when onInstanceHistory is provided', async () => {
      const user = userEvent.setup();
      render(
        <ReportsPageHeader
          title="Test Report"
          actions={{
            onEdit: mockOnEdit,
            onDelete: mockOnDelete,
            onInstanceHistory: mockOnInstanceHistory,
          }}
          t={mockTranslation}
        />,
      );

      const moreButton = screen.getByLabelText('more');
      await user.click(moreButton);

      expect(
        screen.getByRole('menuitem', { name: /domains.reports.instance_history/i }),
      ).toBeInTheDocument();
    });

    it('should call onInstanceHistory when Instance History menu item is clicked', async () => {
      const user = userEvent.setup();
      render(
        <ReportsPageHeader
          title="Test Report"
          actions={{
            onEdit: mockOnEdit,
            onDelete: mockOnDelete,
            onInstanceHistory: mockOnInstanceHistory,
          }}
          t={mockTranslation}
        />,
      );

      const moreButton = screen.getByLabelText('more');
      await user.click(moreButton);

      const historyMenuItem = screen.getByRole('menuitem', {
        name: /domains.reports.instance_history/i,
      });
      await user.click(historyMenuItem);

      expect(mockOnInstanceHistory).toHaveBeenCalledTimes(1);
    });

    it('should close menu after clicking Instance History', async () => {
      const user = userEvent.setup();
      render(
        <ReportsPageHeader
          title="Test Report"
          actions={{
            onEdit: mockOnEdit,
            onDelete: mockOnDelete,
            onInstanceHistory: mockOnInstanceHistory,
          }}
          t={mockTranslation}
        />,
      );

      const moreButton = screen.getByLabelText('more');
      await user.click(moreButton);

      const historyMenuItem = screen.getByRole('menuitem', {
        name: /domains.reports.instance_history/i,
      });
      await user.click(historyMenuItem);

      await waitFor(() => {
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      });
    });

    it('should display Instance History menu item before Edit menu item', async () => {
      const user = userEvent.setup();
      render(
        <ReportsPageHeader
          title="Test Report"
          actions={{
            onEdit: mockOnEdit,
            onDelete: mockOnDelete,
            onInstanceHistory: mockOnInstanceHistory,
          }}
          t={mockTranslation}
        />,
      );

      const moreButton = screen.getByLabelText('more');
      await user.click(moreButton);

      const menuItems = screen.getAllByRole('menuitem');
      const historyItemIndex = menuItems.findIndex((item) =>
        item.textContent?.includes('domains.reports.instance_history'),
      );
      const editItemIndex = menuItems.findIndex((item) =>
        item.textContent?.includes('common.edit'),
      );

      expect(historyItemIndex).toBeLessThan(editItemIndex);
    });

    it('should not display Instance History menu item when onInstanceHistory is not provided', async () => {
      const user = userEvent.setup();
      render(
        <ReportsPageHeader
          title="Test Report"
          actions={{
            onEdit: mockOnEdit,
            onDelete: mockOnDelete,
          }}
          t={mockTranslation}
        />,
      );

      const moreButton = screen.getByLabelText('more');
      await user.click(moreButton);

      expect(
        screen.queryByRole('menuitem', { name: /domains.reports.instance_history/i }),
      ).not.toBeInTheDocument();
    });
  });
});

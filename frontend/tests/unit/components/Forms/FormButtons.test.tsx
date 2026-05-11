// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import FormButtons from '../../../../src/components/Forms/FormButtons';

describe('FormButtons Component', () => {
  it('should render with default text and enabled buttons when not read-only', () => {
    render(
      <FormButtons
        onCancel={() => {}}
        onSave={() => {}}
        onShowCancel={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
        isReadOnly={false}
      />,
    );

    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    const saveButton = screen.getByRole('button', { name: 'common.save' });

    expect(cancelButton).toBeInTheDocument();
    expect(saveButton).toBeInTheDocument();
    expect(cancelButton).toBeEnabled();
    expect(saveButton).toBeEnabled();
  });

  it('should call onCancel when the cancel button is clicked', async () => {
    const onCancelMock = jest.fn();
    render(
      <FormButtons
        onCancel={onCancelMock}
        onSave={() => {}}
        onShowCancel={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
        isReadOnly={false}
      />,
    );

    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    fireEvent.click(cancelButton);

    let discardDialog;
    await waitFor(() => {
      discardDialog = screen.getByRole('dialog', { name: 'cancel.cancelTitle' });
      expect(discardDialog).toBeInTheDocument();
    });

    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
    const discardButton = within(discardDialog!).getByRole('button', { name: 'common.discard' });
    fireEvent.click(discardButton);

    expect(onCancelMock).toHaveBeenCalledTimes(1);
  });

  it('should disable the cancel button when isLoading is true', () => {
    render(
      <FormButtons
        onCancel={() => {}}
        onSave={() => {}}
        onShowCancel={() => {}}
        isLoading
        isSubmitDisabled={false}
        isReadOnly={false}
      />,
    );

    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    expect(cancelButton).toBeDisabled();
  });

  it('should disable the save button when isSubmitDisabled is true', () => {
    render(
      <FormButtons
        onCancel={() => {}}
        onSave={() => {}}
        onShowCancel={() => {}}
        isLoading={false}
        isSubmitDisabled
        isReadOnly={false}
      />,
    );

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).toBeDisabled();
  });

  it('should show "common.saving" text on save button when isLoading is true', () => {
    render(
      <FormButtons
        onCancel={() => {}}
        onSave={() => {}}
        onShowCancel={() => {}}
        isLoading
        isSubmitDisabled={false}
        isReadOnly={false}
      />,
    );

    const saveButton = screen.getByRole('button', { name: 'common.saving' });
    expect(saveButton).toBeInTheDocument();
  });

  it('should render only close button when isReadOnly is true', () => {
    render(
      <FormButtons
        onCancel={() => {}}
        onSave={() => {}}
        onShowCancel={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
        isReadOnly
      />,
    );

    const closeButton = screen.getByRole('button', { name: 'common.close' });
    expect(closeButton).toBeInTheDocument();
    // Should not render cancel or save buttons in read-only mode
    expect(screen.queryByRole('button', { name: 'common.cancel' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'common.save' })).not.toBeInTheDocument();
  });

  it('should call onShowCancel when close button is clicked in read-only mode', () => {
    const onShowCancelMock = jest.fn();
    render(
      <FormButtons
        onCancel={() => {}}
        onSave={() => {}}
        onShowCancel={onShowCancelMock}
        isLoading={false}
        isSubmitDisabled={false}
        isReadOnly
      />,
    );

    const closeButton = screen.getByRole('button', { name: 'common.close' });
    fireEvent.click(closeButton);

    expect(onShowCancelMock).toHaveBeenCalledTimes(1);
  });

  it('should disable close button when isLoading is true in read-only mode', () => {
    render(
      <FormButtons
        onCancel={() => {}}
        onSave={() => {}}
        onShowCancel={() => {}}
        isLoading
        isSubmitDisabled={false}
        isReadOnly
      />,
    );

    const closeButton = screen.getByRole('button', { name: 'common.close' });
    expect(closeButton).toBeDisabled();
  });

  it('should call onSave after confirming in the save dialog', async () => {
    const onSaveMock = jest.fn();
    render(
      <FormButtons
        onSave={onSaveMock}
        onCancel={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'common.save' }));

    const saveDialog = await screen.findByRole('dialog', { name: 'save.saveTitle' });
    expect(saveDialog).toBeInTheDocument();

    const confirmSaveButton = within(saveDialog).getByRole('button', { name: 'common.save' });
    fireEvent.click(confirmSaveButton);

    await waitFor(() => {
      expect(onSaveMock).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog', { name: 'save.saveTitle' })).not.toBeInTheDocument();
    });
  });

  it('should NOT call onSave when cancelling from the save dialog', async () => {
    const onSaveMock = jest.fn();
    render(
      <FormButtons
        onSave={onSaveMock}
        onCancel={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'common.save' }));

    const saveDialog = await screen.findByRole('dialog', { name: 'save.saveTitle' });
    expect(saveDialog).toBeInTheDocument();

    const cancelInDialogButton = within(saveDialog).getByRole('button', { name: 'common.cancel' });
    fireEvent.click(cancelInDialogButton);

    await waitFor(() => {
      expect(onSaveMock).not.toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'save.saveTitle' })).not.toBeInTheDocument();
    });
  });

  it('should call onCancel after confirming in the discard dialog', async () => {
    const onCancelMock = jest.fn();
    render(
      <FormButtons
        onCancel={onCancelMock}
        onSave={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));

    const discardDialog = await screen.findByRole('dialog', { name: 'cancel.cancelTitle' });
    const discardButton = within(discardDialog).getByRole('button', { name: 'common.discard' });
    fireEvent.click(discardButton);

    await waitFor(() => {
      expect(onCancelMock).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'cancel.cancelTitle' })).not.toBeInTheDocument();
    });
  });

  it('should NOT call onCancel when returning to edit from the discard dialog', async () => {
    const onCancelMock = jest.fn();
    render(
      <FormButtons
        onCancel={onCancelMock}
        onSave={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));

    const discardDialog = await screen.findByRole('dialog', { name: 'cancel.cancelTitle' });
    expect(discardDialog).toBeInTheDocument();

    const keepEditingButton = within(discardDialog).getByRole('button', {
      name: 'common.keep_editing',
    });
    fireEvent.click(keepEditingButton);

    await waitFor(() => {
      expect(onCancelMock).not.toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'cancel.cancelTitle' })).not.toBeInTheDocument();
    });
  });

  it('should close save dialog when X button is clicked', async () => {
    const onSaveMock = jest.fn();
    render(
      <FormButtons
        onSave={onSaveMock}
        onCancel={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'common.save' }));

    const saveDialog = await screen.findByRole('dialog', { name: 'save.saveTitle' });
    expect(saveDialog).toBeInTheDocument();

    const closeButton = within(saveDialog).getByRole('button', { name: 'close' });
    fireEvent.click(closeButton);

    await waitFor(() => {
      expect(onSaveMock).not.toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'save.saveTitle' })).not.toBeInTheDocument();
    });
  });

  it('should close discard dialog when X button is clicked', async () => {
    const onCancelMock = jest.fn();
    render(
      <FormButtons
        onCancel={onCancelMock}
        onSave={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));

    const discardDialog = await screen.findByRole('dialog', { name: 'cancel.cancelTitle' });
    expect(discardDialog).toBeInTheDocument();

    const closeButton = within(discardDialog).getByRole('button', { name: 'close' });
    fireEvent.click(closeButton);

    await waitFor(() => {
      expect(onCancelMock).not.toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'cancel.cancelTitle' })).not.toBeInTheDocument();
    });
  });

  it('should not render close button when isEmbedded is true', () => {
    render(
      <FormButtons
        onCancel={() => {}}
        onSave={() => {}}
        onShowCancel={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
        isReadOnly
        isEmbedded
      />,
    );

    expect(screen.queryByRole('button', { name: 'common.close' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'common.cancel' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'common.save' })).not.toBeInTheDocument();
  });
});

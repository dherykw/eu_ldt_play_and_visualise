// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import FormHeader from '../../../../src/components/Forms/FormHeader';

describe('FormHeader Component', () => {
  it('should render the form title and FormButtons when not read-only', () => {
    const formTitle = 'Test Form Title';
    render(
      <FormHeader
        formTitle={formTitle}
        onCancel={() => {}}
        onSave={() => {}}
        onShowCancel={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
        isReadOnly={false}
      />,
    );

    const title = screen.getByRole('heading', { level: 1, name: formTitle });
    expect(title).toBeInTheDocument();

    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    const saveButton = screen.getByRole('button', { name: 'common.save' });

    expect(cancelButton).toBeInTheDocument();
    expect(saveButton).toBeInTheDocument();
  });

  it('should render the form title and close button when read-only', () => {
    const formTitle = 'Read Only Form';
    render(
      <FormHeader
        formTitle={formTitle}
        onCancel={() => {}}
        onSave={() => {}}
        onShowCancel={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
        isReadOnly
      />,
    );

    const title = screen.getByRole('heading', { level: 1, name: formTitle });
    expect(title).toBeInTheDocument();

    const closeButton = screen.getByRole('button', { name: 'common.close' });
    expect(closeButton).toBeInTheDocument();
  });

  it('should call onSave when save button is clicked and confirmed', async () => {
    const onSaveMock = jest.fn();
    render(
      <FormHeader
        formTitle="Test Form"
        onCancel={() => {}}
        onSave={onSaveMock}
        onShowCancel={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
        isReadOnly={false}
      />,
    );

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    fireEvent.click(saveButton);

    const saveDialog = await screen.findByRole('dialog', { name: 'save.saveTitle' });
    const confirmButton = within(saveDialog).getByRole('button', { name: 'common.save' });
    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(onSaveMock).toHaveBeenCalledTimes(1);
    });
  });

  it('should call onCancel when cancel button is clicked and confirmed', async () => {
    const onCancelMock = jest.fn();
    render(
      <FormHeader
        formTitle="Test Form"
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

    const discardDialog = await screen.findByRole('dialog', { name: 'cancel.cancelTitle' });
    const discardButton = within(discardDialog).getByRole('button', { name: 'common.discard' });
    fireEvent.click(discardButton);

    await waitFor(() => {
      expect(onCancelMock).toHaveBeenCalledTimes(1);
    });
  });

  it('should call onShowCancel when close button is clicked in read-only mode', () => {
    const onShowCancelMock = jest.fn();
    render(
      <FormHeader
        formTitle="Test Form"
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

  it('should disable cancel button when isLoading is true', () => {
    render(
      <FormHeader
        formTitle="Test Form"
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

  it('should show "common.saving" text on save button when isLoading is true', () => {
    render(
      <FormHeader
        formTitle="Test Form"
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

  it('should disable save button when isSubmitDisabled is true', () => {
    render(
      <FormHeader
        formTitle="Test Form"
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

  it('should not call onSave if cancel is clicked in the save dialog', async () => {
    const onSaveMock = jest.fn();
    render(
      <FormHeader
        formTitle="Test Form"
        onCancel={() => {}}
        onSave={onSaveMock}
        onShowCancel={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
        isReadOnly={false}
      />,
    );

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    fireEvent.click(saveButton);

    const saveDialog = await screen.findByRole('dialog', { name: 'save.saveTitle' });
    const cancelButton = within(saveDialog).getByRole('button', { name: 'common.cancel' });
    fireEvent.click(cancelButton);

    await waitFor(() => {
      expect(onSaveMock).not.toHaveBeenCalled();
      expect(screen.queryByRole('dialog', { name: 'save.saveTitle' })).not.toBeInTheDocument();
    });
  });

  it('should not call onCancel if keep editing is clicked in the discard dialog', async () => {
    const onCancelMock = jest.fn();
    render(
      <FormHeader
        formTitle="Test Form"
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

    const discardDialog = await screen.findByRole('dialog', { name: 'cancel.cancelTitle' });
    const keepEditingButton = within(discardDialog).getByRole('button', {
      name: 'common.keep_editing',
    });
    fireEvent.click(keepEditingButton);

    await waitFor(() => {
      expect(onCancelMock).not.toHaveBeenCalled();
      expect(screen.queryByRole('dialog', { name: 'cancel.cancelTitle' })).not.toBeInTheDocument();
    });
  });

  it('should handle multiple form titles correctly', () => {
    const { rerender } = render(
      <FormHeader
        formTitle="First Title"
        onCancel={() => {}}
        onSave={() => {}}
        onShowCancel={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
        isReadOnly={false}
      />,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'First Title' })).toBeInTheDocument();

    rerender(
      <FormHeader
        formTitle="Second Title"
        onCancel={() => {}}
        onSave={() => {}}
        onShowCancel={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
        isReadOnly={false}
      />,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Second Title' })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { level: 1, name: 'First Title' }),
    ).not.toBeInTheDocument();
  });
});

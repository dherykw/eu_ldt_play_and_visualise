import { fireEvent, render, screen } from '@testing-library/react';
import FormButtons from '../../../../src/components/Forms/FormButtons';

describe('FormButtons Component', () => {
  it('should render with default text and enabled buttons when not read-only', () => {
    render(
      <FormButtons
        onCancel={() => {}}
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

  it('should call onCancel when the cancel button is clicked', () => {
    const onCancelMock = jest.fn();
    render(
      <FormButtons
        onCancel={onCancelMock}
        onShowCancel={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
        isReadOnly={false}
      />,
    );

    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    fireEvent.click(cancelButton);

    expect(onCancelMock).toHaveBeenCalledTimes(1);
  });

  it('should disable the cancel button when isLoading is true', () => {
    render(
      <FormButtons
        onCancel={() => {}}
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
        onShowCancel={() => {}}
        isLoading
        isSubmitDisabled={false}
        isReadOnly={false}
      />,
    );

    const saveButton = screen.getByRole('button', { name: 'common.saving' });
    expect(saveButton).toBeInTheDocument();
  });

  it('should have type="submit" on the save button', () => {
    render(
      <FormButtons
        onCancel={() => {}}
        onShowCancel={() => {}}
        isLoading={false}
        isSubmitDisabled={false}
        isReadOnly={false}
      />,
    );

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).toHaveAttribute('type', 'submit');
  });

  it('should render only close button when isReadOnly is true', () => {
    render(
      <FormButtons
        onCancel={() => {}}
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
        onShowCancel={() => {}}
        isLoading
        isSubmitDisabled={false}
        isReadOnly
      />,
    );

    const closeButton = screen.getByRole('button', { name: 'common.close' });
    expect(closeButton).toBeDisabled();
  });
});

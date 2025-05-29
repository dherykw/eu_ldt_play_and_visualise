import { render, screen, fireEvent } from '@testing-library/react';
import FormButtons from '../../../../src/components/Forms/FormButtons';

describe('FormButtons Component', () => {
  it('should render with default text and enabled buttons', () => {
    render(<FormButtons onCancel={() => {}} isLoading={false} isSubmitDisabled={false} />);

    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    const saveButton = screen.getByRole('button', { name: 'common.save' });

    expect(cancelButton).toBeInTheDocument();
    expect(saveButton).toBeInTheDocument();
    expect(cancelButton).toBeEnabled();
    expect(saveButton).toBeEnabled();
  });

  it('should call onCancel when the cancel button is clicked', () => {
    const onCancelMock = jest.fn();
    render(<FormButtons onCancel={onCancelMock} isLoading={false} isSubmitDisabled={false} />);

    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    fireEvent.click(cancelButton);

    expect(onCancelMock).toHaveBeenCalledTimes(1);
  });

  it('should disable the cancel button when isLoading is true', () => {
    render(<FormButtons onCancel={() => {}} isLoading isSubmitDisabled={false} />);

    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    expect(cancelButton).toBeDisabled();
  });

  it('should disable the save button when isSubmitDisabled is true', () => {
    render(<FormButtons onCancel={() => {}} isLoading={false} isSubmitDisabled />);

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).toBeDisabled();
  });

  it('should show "common.saving" text on save button when isLoading is true', () => {
    render(<FormButtons onCancel={() => {}} isLoading isSubmitDisabled={false} />);

    const saveButton = screen.getByRole('button', { name: 'common.saving' });
    expect(saveButton).toBeInTheDocument();
  });

  it('should have type="submit" on the save button', () => {
    render(<FormButtons onCancel={() => {}} isLoading={false} isSubmitDisabled={false} />);

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).toHaveAttribute('type', 'submit');
  });
});

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import PVAutocomplete from '../../../src/components/PVAutocomplete/PVAutocomplete';

const optionsMock = [
  { id: 1, name: 'Option 1', label: 'A' },
  { id: 2, name: 'Option 2', label: 'B' },
];

describe('PVAutocomplete Component', () => {
  it('should render with minimal props', () => {
    render(<PVAutocomplete label="Sample Label" Options={async () => optionsMock} />);
    expect(screen.getByLabelText('Sample Label')).toBeInTheDocument();
  });

  it('should display options when the dropdown is opened', async () => {
    render(
      <PVAutocomplete
        label="Select Options"
        Options={async () => optionsMock}
        getOptionLabelKey="name"
      />,
    );

    fireEvent.mouseDown(screen.getByRole('combobox'));

    await waitFor(() => {
      expect(screen.getByText('Option 1')).toBeInTheDocument();
      expect(screen.getByText('Option 2')).toBeInTheDocument();
    });
  });

  it('should use custom label key when provided', async () => {
    render(
      <PVAutocomplete
        label="Custom Label Key"
        Options={async () => optionsMock}
        getOptionLabelKey="label"
      />,
    );

    fireEvent.mouseDown(screen.getByRole('combobox'));

    await waitFor(() => {
      expect(screen.getByText('A')).toBeInTheDocument();
      expect(screen.getByText('B')).toBeInTheDocument();
    });
  });

  it('should call onChange when an option is selected', async () => {
    const handleChange = jest.fn();

    render(
      <PVAutocomplete
        label="Change Handler"
        Options={async () => optionsMock}
        getOptionLabelKey="name"
        onChange={handleChange}
      />,
    );

    fireEvent.mouseDown(screen.getByRole('combobox'));

    await waitFor(() => {
      expect(screen.getByText('Option 1')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Option 1'));

    expect(handleChange).toHaveBeenCalled();
  });

  it('should handle errors when loading options', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    const failingOptions = async () => {
      throw new Error('Failed to load');
    };

    render(<PVAutocomplete label="Error Test" Options={failingOptions} />);

    fireEvent.mouseDown(screen.getByRole('combobox'));

    await waitFor(() => {
      expect(consoleError).toHaveBeenCalledWith('Error loading options:', expect.any(Error));
    });

    consoleError.mockRestore();
  });

  it('should render helper text and show error state', () => {
    render(
      <PVAutocomplete
        label="With Error"
        Options={async () => optionsMock}
        error
        helperText="This field is required"
      />,
    );

    expect(screen.getByText('This field is required')).toBeInTheDocument();
    const input = screen.getByLabelText('With Error') as HTMLInputElement;
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('should show a loading spinner when loading is true', () => {
    render(<PVAutocomplete label="Loading" Options={async () => optionsMock} loading />);

    const spinner = screen.getByRole('progressbar');
    expect(spinner).toBeInTheDocument();
  });

  it('should be disabled when disabled prop is true', () => {
    render(<PVAutocomplete label="Disabled Field" Options={async () => optionsMock} disabled />);

    const input = screen.getByRole('combobox') as HTMLInputElement;
    expect(input).toBeDisabled();
  });
});

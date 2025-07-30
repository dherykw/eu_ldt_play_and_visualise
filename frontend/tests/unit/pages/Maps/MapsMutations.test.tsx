import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MapsMutations from '../../../../src/pages/Maps/MapsMutations';
import Mutations from '../../../../src/components/Forms/Mutations';
import { MapsFormAdapter } from '../../../../src/pages/Maps/MapsForms/MapsForm';
import { MapsModel } from '../../../../src/models/maps.model';

jest.mock('../../../../src/components/Forms/Mutations', () => ({
  __esModule: true,
  default: jest.fn(
    ({ FormComponent, initialData, onSubmit, isLoading, isOpen, onRequestClose, onChange }) => (
      <div data-testid="mock-mutations">
        {FormComponent && <FormComponent />}
        <div data-testid="initial-data">{JSON.stringify(initialData)}</div>
        <button
          data-testid="submit-button"
          type="button"
          onClick={() => onSubmit({ id: '1', name: 'Test Map' })}
        >
          Submit
        </button>
        <div data-testid="is-loading">{isLoading.toString()}</div>
        <div data-testid="is-open">{isOpen.toString()}</div>
        <button data-testid="close-button" type="button" onClick={onRequestClose}>
          Close
        </button>
        <button
          data-testid="change-button"
          type="button"
          onClick={() => onChange && onChange({ id: '1', name: 'Changed Map' })}
        >
          Change
        </button>
      </div>
    ),
  ),
}));

jest.mock('../../../../src/pages/Maps/MapsForms/MapsForm', () => ({
  MapsFormAdapter: jest.fn(() => <div data-testid="mock-maps-form-adapter" />),
}));

describe('MapsMutations Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the Mutations component with correct props', () => {
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();
    const mockOnFormChange = jest.fn();
    const mockRecord: MapsModel = {
      id: '1',
      name: 'Test Map',
      scope: 'PUBLIC',
      style_url: 'positron',
      description: 'Test Description',
      map_image: 'b64image',
      layers: [],
      plots: [],
    };

    render(
      <MapsMutations
        recordToManage={mockRecord}
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isParentLoading
        onFormChange={mockOnFormChange}
        isFormOpen
      />,
    );

    expect(Mutations).toHaveBeenCalledTimes(1);
    const mutationsProps = (Mutations as jest.MockedFunction<typeof Mutations>).mock.calls[0][0];

    expect(mutationsProps.FormComponent).toBe(MapsFormAdapter);
    expect(mutationsProps.initialData).toEqual(mockRecord);
    expect(mutationsProps.isLoading).toBe(true);
    expect(mutationsProps.isOpen).toBe(true);
    expect(mutationsProps.onRequestClose).toBe(mockOnClosePanel);
    expect(mutationsProps.onChange).toBe(mockOnFormChange);
    expect(typeof mutationsProps.onSubmit).toBe('function');
  });

  it('applies default props when optional props are not provided', () => {
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();

    render(
      <MapsMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen={false}
      />,
    );

    const mutationsProps = (Mutations as jest.MockedFunction<typeof Mutations>).mock.calls[0][0];

    expect(mutationsProps.initialData).toBeUndefined();
    expect(mutationsProps.isLoading).toBe(false);
    expect(typeof mutationsProps.onChange).toBe('function');
  });

  it('calls onFormSubmit when the Mutations component triggers onSubmit', async () => {
    const user = userEvent.setup();
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();

    render(
      <MapsMutations onFormSubmit={mockOnFormSubmit} onClosePanel={mockOnClosePanel} isFormOpen />,
    );

    const submitButton = screen.getByTestId('submit-button');
    await user.click(submitButton);

    expect(mockOnFormSubmit).toHaveBeenCalledTimes(1);
    expect(mockOnFormSubmit).toHaveBeenCalledWith({ id: '1', name: 'Test Map' });
  });

  it('calls onClosePanel when the Mutations component triggers onRequestClose', async () => {
    const user = userEvent.setup();
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();

    render(
      <MapsMutations onFormSubmit={mockOnFormSubmit} onClosePanel={mockOnClosePanel} isFormOpen />,
    );

    const closeButton = screen.getByTestId('close-button');
    await user.click(closeButton);

    expect(mockOnClosePanel).toHaveBeenCalledTimes(1);
  });

  it('calls onFormChange when the Mutations component triggers onChange', async () => {
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();
    const mockOnFormChange = jest.fn();

    render(
      <MapsMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        onFormChange={mockOnFormChange}
        isFormOpen
      />,
    );

    const mutationsProps = (Mutations as jest.MockedFunction<typeof Mutations>).mock.calls[0][0];
    mutationsProps.onChange?.({ id: '1', name: 'Changed Map' });

    expect(mockOnFormChange).toHaveBeenCalledTimes(1);
    expect(mockOnFormChange).toHaveBeenCalledWith({ id: '1', name: 'Changed Map' });
  });

  it('executes the default onFormChange function', async () => {
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();

    const user = userEvent.setup();
    render(
      <MapsMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen={false}
      />,
    );

    await user.click(screen.getByTestId('change-button'));
    expect(Mutations).toHaveBeenCalledWith(
      expect.objectContaining({
        onChange: expect.any(Function),
      }),
      undefined,
    );
  });
});

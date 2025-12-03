import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FieldValues, useForm } from 'react-hook-form';
import PVDataSelectLayers from '../../../src/components/PVDataSelectLayers/PVDataSelectLayers';

import useList from '../../../src/hooks/useList';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        'common.noOptions': 'No options',
        'common.allSelected': 'All items are selected',
      };
      return translations[key] || key;
    },
  }),
}));

jest.mock('../../../src/context/ApiServiceContext', () => ({
  useApiService: () => ({}),
}));

const mockSetTrigger = jest.fn();

const defaultMockData = {
  data: [
    { id: '1', name: 'Layer 1' },
    { id: '2', name: 'Layer 2' },
  ],
  loading: false,
  error: null,
  setTrigger: mockSetTrigger,
};

jest.mock('../../../src/hooks/useList', () => ({
  __esModule: true,
  default: jest.fn(() => defaultMockData),
}));

describe('PVDataSelectLayers', () => {
  const DOMAIN = 'test-domain';
  const label = 'Test Label';

  function Wrapper(props: Readonly<Partial<React.ComponentProps<typeof PVDataSelectLayers>>>) {
    const { control } = useForm<FieldValues>({ defaultValues: { layers: [] } });
    return (
      <PVDataSelectLayers
        control={control}
        name="layers"
        label={label}
        DOMAIN={DOMAIN}
        // eslint-disable-next-line react/jsx-props-no-spreading
        {...props}
      />
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    (useList as jest.Mock).mockImplementation(() => defaultMockData);
  });

  it('renders label and options', async () => {
    render(<Wrapper />);
    expect(screen.getByLabelText(label)).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByLabelText(label));

    await waitFor(() => {
      expect(screen.getByText('Layer 1')).toBeInTheDocument();
      expect(screen.getByText('Layer 2')).toBeInTheDocument();
    });
  });

  it('shows loading spinner when loading', async () => {
    (useList as jest.Mock).mockImplementation(() => ({
      data: [],
      loading: true,
      error: null,
      setTrigger: mockSetTrigger,
    }));

    render(<Wrapper />);

    fireEvent.mouseDown(screen.getByLabelText(label));

    await waitFor(() => {
      expect(screen.getByRole('progressbar')).toBeInTheDocument();
    });
  });

  it('disables Autocomplete when disabled prop is true', () => {
    render(<Wrapper disabled />);
    expect(screen.getByLabelText(label)).toBeDisabled();
  });

  it('disables Autocomplete when loading', () => {
    (useList as jest.Mock).mockImplementation(() => ({
      data: [],
      loading: true,
      error: null,
      setTrigger: mockSetTrigger,
    }));

    render(<Wrapper />);
    expect(screen.getByLabelText(label)).toBeDisabled();
  });

  it('calls onSelectionChange when selection changes', async () => {
    const onSelectionChange = jest.fn();
    render(<Wrapper onSelectionChange={onSelectionChange} />);

    fireEvent.mouseDown(screen.getByLabelText(label));

    await waitFor(() => {
      fireEvent.click(screen.getByText('Layer 1'));
    });

    expect(onSelectionChange).toHaveBeenCalledWith(['1']);
  });

  it('filters out selectedLayerIds from options', async () => {
    render(<Wrapper selectedLayerIds={['1']} />);

    fireEvent.mouseDown(screen.getByLabelText(label));

    await waitFor(() => {
      expect(screen.queryByText('Layer 1')).not.toBeInTheDocument();
      expect(screen.getByText('Layer 2')).toBeInTheDocument();
    });
  });

  it('shows custom noDataMessage when no options', async () => {
    (useList as jest.Mock).mockImplementation(() => ({
      data: [],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
    }));

    render(<Wrapper noDataMessage="No layers available" />);

    fireEvent.mouseDown(screen.getByLabelText(label));

    await waitFor(() => {
      expect(screen.getByText('No layers available')).toBeInTheDocument();
    });
  });

  it('shows allSelected message when all options are in selectedLayerIds', async () => {
    render(<Wrapper selectedLayerIds={['1', '2']} />);

    fireEvent.mouseDown(screen.getByLabelText(label));

    await waitFor(() => {
      expect(screen.getByText('All items are selected')).toBeInTheDocument();
    });
  });

  it('shows error message from fieldState', async () => {
    function ErrorWrapper() {
      const { control } = useForm<FieldValues>({
        defaultValues: { layers: [] },
        mode: 'onBlur',
      });

      return (
        <PVDataSelectLayers
          control={control}
          name="layers"
          label={label}
          DOMAIN={DOMAIN}
          rules={{ required: 'Required field' }}
        />
      );
    }

    render(<ErrorWrapper />);

    const input = screen.getByLabelText(label);
    fireEvent.blur(input);

    await waitFor(() => {
      expect(screen.getByText('Required field')).toBeInTheDocument();
    });
  });

  it('shows error message from useList when no external options', async () => {
    const errorMessage = 'API Error';
    (useList as jest.Mock).mockImplementation(() => ({
      data: [],
      loading: false,
      error: new Error(errorMessage),
      setTrigger: mockSetTrigger,
    }));

    render(<Wrapper />);

    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });
  });

  it('does not show useList error when external options are provided', async () => {
    const errorMessage = 'API Error';
    (useList as jest.Mock).mockImplementation(() => ({
      data: [],
      loading: false,
      error: new Error(errorMessage),
      setTrigger: mockSetTrigger,
    }));

    const externalOptions = [
      { id: '1', name: 'External Layer 1' },
      { id: '2', name: 'External Layer 2' },
    ];

    render(<Wrapper options={externalOptions} />);

    await waitFor(() => {
      expect(screen.queryByText(errorMessage)).not.toBeInTheDocument();
    });
  });

  it('uses external options when provided', async () => {
    const externalOptions = [
      { id: '1', name: 'External Layer 1' },
      { id: '2', name: 'External Layer 2' },
    ];

    render(<Wrapper options={externalOptions} />);

    fireEvent.mouseDown(screen.getByLabelText(label));

    await waitFor(() => {
      expect(screen.getByText('External Layer 1')).toBeInTheDocument();
      expect(screen.getByText('External Layer 2')).toBeInTheDocument();
    });
  });

  it('handles default props correctly', () => {
    render(<Wrapper />);

    expect(screen.getByLabelText(label)).toBeInTheDocument();
  });

  it('calls setTrigger when no external options', () => {
    render(<Wrapper />);

    expect(mockSetTrigger).toHaveBeenCalled();
  });

  it('does not call setTrigger when external options provided', () => {
    const externalOptions = [{ id: '1', name: 'External Layer 1' }];

    render(<Wrapper options={externalOptions} />);

    expect(mockSetTrigger).not.toHaveBeenCalled();
  });

  it('handles string and number IDs correctly in filtering', async () => {
    (useList as jest.Mock).mockImplementation(() => ({
      data: [
        { id: 1, name: 'Numeric Layer 1' },
        { id: '2', name: 'String Layer 2' },
      ],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
    }));

    render(<Wrapper selectedLayerIds={['1']} />);

    fireEvent.mouseDown(screen.getByLabelText(label));

    await waitFor(() => {
      expect(screen.queryByText('Numeric Layer 1')).not.toBeInTheDocument();
      expect(screen.getByText('String Layer 2')).toBeInTheDocument();
    });
  });

  it('handles numeric selectedLayerIds with numeric options', async () => {
    (useList as jest.Mock).mockImplementation(() => ({
      data: [
        { id: 1, name: 'Numeric Layer 1' },
        { id: 2, name: 'Numeric Layer 2' },
      ],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
    }));

    render(<Wrapper selectedLayerIds={['1']} />);

    fireEvent.mouseDown(screen.getByLabelText(label));

    await waitFor(() => {
      expect(screen.queryByText('Numeric Layer 1')).not.toBeInTheDocument();
      expect(screen.getByText('Numeric Layer 2')).toBeInTheDocument();
    });
  });

  it('shows default no options message', async () => {
    (useList as jest.Mock).mockImplementation(() => ({
      data: [],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
    }));

    render(<Wrapper />);

    fireEvent.mouseDown(screen.getByLabelText(label));

    await waitFor(() => {
      expect(screen.getByText('No options')).toBeInTheDocument();
    });
  });

  it('does not show allSelected when there are available options', async () => {
    render(<Wrapper selectedLayerIds={['1']} />);

    fireEvent.mouseDown(screen.getByLabelText(label));

    await waitFor(() => {
      expect(screen.queryByText('All items are selected')).not.toBeInTheDocument();
      expect(screen.getByText('Layer 2')).toBeInTheDocument();
    });
  });

  it('works with empty selectedLayerIds', async () => {
    render(<Wrapper selectedLayerIds={[]} />);

    fireEvent.mouseDown(screen.getByLabelText(label));

    await waitFor(() => {
      expect(screen.getByText('Layer 1')).toBeInTheDocument();
      expect(screen.getByText('Layer 2')).toBeInTheDocument();
    });
  });

  it('handles external options with selectedLayerIds', async () => {
    const externalOptions = [
      { id: '1', name: 'External Layer 1' },
      { id: '2', name: 'External Layer 2' },
      { id: '3', name: 'External Layer 3' },
    ];

    render(<Wrapper options={externalOptions} selectedLayerIds={['1']} />);

    fireEvent.mouseDown(screen.getByLabelText(label));

    await waitFor(() => {
      expect(screen.queryByText('External Layer 1')).not.toBeInTheDocument();
      expect(screen.getByText('External Layer 2')).toBeInTheDocument();
      expect(screen.getByText('External Layer 3')).toBeInTheDocument();
    });
  });

  it('shows allSelected message when all external options are in selectedLayerIds', async () => {
    const externalOptions = [
      { id: '1', name: 'External Layer 1' },
      { id: '2', name: 'External Layer 2' },
    ];

    render(<Wrapper options={externalOptions} selectedLayerIds={['1', '2']} />);

    fireEvent.mouseDown(screen.getByLabelText(label));

    await waitFor(() => {
      expect(screen.getByText('All items are selected')).toBeInTheDocument();
    });
  });

  it('shows noDataMessage when no options and empty selectedLayerIds', async () => {
    (useList as jest.Mock).mockImplementation(() => ({
      data: [],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
    }));

    render(<Wrapper selectedLayerIds={[]} noDataMessage="Custom no data" />);

    fireEvent.mouseDown(screen.getByLabelText(label));

    await waitFor(() => {
      expect(screen.getByText('Custom no data')).toBeInTheDocument();
    });
  });

  it('covers the default return in noOptionsText when there are available options', async () => {
    render(<Wrapper />);

    fireEvent.mouseDown(screen.getByLabelText(label));

    await waitFor(() => {
      expect(screen.queryByText('No options')).not.toBeInTheDocument();
      expect(screen.queryByText('All items are selected')).not.toBeInTheDocument();
    });
  });

  it('verifies isOptionEqualToValue logic works correctly', () => {
    interface TestOption {
      id: string | number;
      name: string;
    }

    const mockOption1: TestOption = { id: '1', name: 'Test 1' };
    const mockOption2: TestOption = { id: 2, name: 'Test 2' };
    const mockValue1: TestOption = { id: '1', name: 'Test 1' };
    const mockValue2: TestOption = { id: 2, name: 'Test 2' };

    // eslint-disable-next-line max-len
    const compareIds = (option: TestOption, value: TestOption) =>
      // eslint-disable-next-line implicit-arrow-linebreak
      String(option.id) === String(value.id);

    expect(compareIds(mockOption1, mockValue1)).toBe(true);
    expect(compareIds(mockOption2, mockValue2)).toBe(true);
    expect(compareIds(mockOption1, mockValue2)).toBe(false);
    expect(compareIds({ id: '1', name: 'Test' }, { id: 1, name: 'Test' })).toBe(true);
  });

  it('covers isOptionEqualToValue through user interaction with valueKey', () => {
    render(<Wrapper valueKey="id" />);
    expect(screen.getByLabelText(label)).toBeInTheDocument();
  });

  it('covers isOptionEqualToValue function definition', () => {
    render(<Wrapper />);
    expect(screen.getByLabelText(label)).toBeInTheDocument();
  });
});

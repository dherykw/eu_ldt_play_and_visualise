// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { arrayMove } from '@dnd-kit/sortable';
import { act, render, screen } from '@testing-library/react';
import { SubmitHandler, useForm, useWatch } from 'react-hook-form';
import { useParams } from 'react-router-dom';
import FormButtons from '../../../../../src/components/Forms/FormButtons';
import { ApiServiceContext } from '../../../../../src/context/ApiServiceContext';
import useValidateUniqueHook from '../../../../../src/hooks/useValidateUnique';
import { ReportsFormData } from '../../../../../src/models/reports.model';
import ReportsForm from '../../../../../src/pages/Report/ReportsForm/ReportsForm';
import ReportsFormGeneral from '../../../../../src/pages/Report/ReportsForm/ReportsFormGeneral';
import ReportsFormLayers from '../../../../../src/pages/Report/ReportsForm/layers/ReportsFormLayers';
import ReportsFormPlots from '../../../../../src/pages/Report/ReportsForm/plots/ReportsFormPlots';
import { IApiService } from '../../../../../src/services/api/IApiService';
import useAvailableMapItems from '../../../../../src/hooks/useAvailableMapItems';
import useSelectedMapItems from '../../../../../src/hooks/useSelectedMapItems';
import * as ReportsUtils from '../../../../../src/utils/reportsUtils';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('react-router-dom', () => ({
  useParams: jest.fn(),
}));

jest.mock('@dnd-kit/sortable', () => ({
  arrayMove: jest.fn(),
}));

jest.mock('react-hook-form', () => ({
  ...jest.requireActual('react-hook-form'),
  useForm: jest.fn(),
  useWatch: jest.fn(),
}));

jest.mock('../../../../../src/hooks/useValidateUnique', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('../../../../../src/components/Forms/FormButtons', () => ({
  __esModule: true,
  default: jest.fn(() => <div data-testid="form-buttons" />),
}));

jest.mock('../../../../../src/pages/Report/ReportsForm/ReportsFormGeneral', () => ({
  __esModule: true,
  default: jest.fn(() => <div data-testid="reports-form-general" />),
}));

jest.mock('../../../../../src/pages/Report/ReportsForm/layers/ReportsFormLayers', () => ({
  __esModule: true,
  default: jest.fn(() => <div data-testid="reports-form-layers" />),
}));

jest.mock('../../../../../src/pages/Report/ReportsForm/plots/ReportsFormPlots', () => ({
  __esModule: true,
  default: jest.fn(() => <div data-testid="reports-form-plots" />),
}));

jest.mock('../../../../../src/pages/Report/ReportsForm/ReportsFormFrequency', () => ({
  __esModule: true,
  default: jest.fn(() => <div data-testid="reports-form-frequency" />),
}));

jest.mock('../../../../../src/hooks/useAvailableMapItems', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('../../../../../src/hooks/useSelectedMapItems', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('../../../../../src/utils/reportsUtils', () => ({
  parseRRULE: jest.fn(),
  generateRRULE: jest.fn((data: ReportsFormData) => `RRULE:${data.frecuency}`),
  transformDataSources: jest.fn((sources) => sources as string[]),
}));

describe('ReportsForm', () => {
  const mockOnSubmit = jest.fn();
  const mockOnCancel = jest.fn();
  const mockOnChange = jest.fn();
  const mockApiService = {} as IApiService;
  const mockValidator = jest.fn();

  const mockAvailableLayers = [
    { id: 'layer-1', name: 'Layer 1 Config' },
    { id: 'layer-2', name: 'Layer 2' },
  ];

  const mockAvailablePlots = [{ id: 'plot-1', name: 'Plot 1 Config' }];

  const mockWatchFn = jest.fn();

  const mockFormMethods = {
    control: {},
    handleSubmit: (fn: SubmitHandler<ReportsFormData>) => async (e: unknown) => {
      if (e && typeof e === 'object' && 'preventDefault' in e) {
        (e as Event).preventDefault();
      }
      await fn(e as ReportsFormData);
    },
    reset: jest.fn(),
    watch: mockWatchFn,
    trigger: jest.fn(),
    getValues: jest.fn(),
    setValue: jest.fn(),
    formState: { isSubmitting: false, dirtyFields: {} },
  };

  beforeEach(() => {
    jest.clearAllMocks();

    (useParams as jest.Mock).mockReturnValue({ mapId: 'map-1' });

    (useAvailableMapItems as jest.Mock).mockReturnValue({
      allMapsLoading: false,
      mapImage: 'base64img',
      availableLayers: mockAvailableLayers,
      availablePlots: mockAvailablePlots,
    });

    (useSelectedMapItems as jest.Mock).mockImplementation(
      (watchedIds: string[] | undefined, availableItems) => {
        const ids = watchedIds ?? [];
        const items = (availableItems as typeof mockAvailableLayers) ?? [];
        return items.filter((item) => ids.includes(item.id));
      },
    );

    mockValidator.mockClear();
    mockValidator.mockResolvedValue(true);
    (useValidateUniqueHook as jest.Mock).mockImplementation(() => ({
      validator: mockValidator,
      isValidating: false,
    }));

    (useForm as jest.Mock).mockReturnValue(mockFormMethods);

    (useWatch as jest.Mock).mockImplementation(({ name }) => {
      if (name === 'layers') return [];
      if (name === 'plots') return [];
      return undefined;
    });

    mockWatchFn.mockImplementation((fieldNameOrCallback?: string | ((value: unknown) => void)) => {
      if (typeof fieldNameOrCallback === 'function') {
        return { unsubscribe: jest.fn() };
      }
      if (fieldNameOrCallback === 'frecuency') return 'ONE_TIME';
      if (fieldNameOrCallback === 'layers') return [];
      if (fieldNameOrCallback === 'plots') return [];
      if (fieldNameOrCallback === 'schedule.startDate') return null;
      if (fieldNameOrCallback === 'schedule.monthDay') return '';
      return undefined;
    });

    (arrayMove as jest.Mock).mockImplementation((array: unknown[], from: number, to: number) => {
      const newArray = [...array];
      const [moved] = newArray.splice(from, 1);
      newArray.splice(to, 0, moved);
      return newArray;
    });

    (ReportsUtils.parseRRULE as jest.Mock).mockImplementation((rrule: string) => {
      if (rrule && rrule.includes('WEEKLY')) {
        return {
          freq: 'WEEKLY',
          schedule: {
            startDate: '20250101T100000Z',
            endDate: null,
            time: '20250101T100000Z',
            daysOfWeek: ['MO', 'FR'],
            monthDay: '',
            monthlyStrategy: 'SKIP',
          },
        };
      }
      if (rrule && rrule.includes('DTSTART') && !rrule.includes('RRULE')) {
        return {
          freq: 'ONE_TIME',
          schedule: {
            startDate: '20250101T100000Z',
            endDate: null,
            time: '20250101T100000Z',
            daysOfWeek: [],
            monthDay: '',
            monthlyStrategy: 'SKIP',
          },
        };
      }
      return {
        freq: 'ONE_TIME',
        schedule: {
          startDate: null,
          endDate: null,
          time: null,
          daysOfWeek: [],
          monthDay: '',
          monthlyStrategy: 'SKIP',
        },
      };
    });
  });

  it('renders correctly', () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    expect(screen.getByTestId('reports-form-general')).toBeInTheDocument();
    expect(screen.getByTestId('reports-form-layers')).toBeInTheDocument();
    expect(screen.getByTestId('reports-form-plots')).toBeInTheDocument();
    expect(screen.getByTestId('reports-form-frequency')).toBeInTheDocument();
    expect(screen.getByTestId('form-buttons')).toBeInTheDocument();
  });

  it('initializes with default values if no initialData is provided', () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    expect(useForm).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultValues: expect.objectContaining({
          name: '',
          scope: 'PRIVATE',
          frecuency: 'ONE_TIME',
        }),
      }),
    );
  });

  it('populates form with initialData and calls parseRRULE', () => {
    const initialData: Partial<ReportsFormData> = {
      name: 'Existing Report',
      description: 'Desc',
      scope: 'PUBLIC',
      layers: ['layer-1'],
      plots: ['plot-1'],
      frecuency: 'RRULE:FREQ=WEEKLY;DTSTART=20250101T100000Z;BYDAY=MO,FR',
    };

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm
          initialData={initialData}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
        />
      </ApiServiceContext.Provider>,
    );

    expect(ReportsUtils.parseRRULE).toHaveBeenCalledWith(initialData.frecuency);

    expect(mockFormMethods.reset).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Existing Report',
        frecuency: 'WEEKLY',
        schedule: expect.objectContaining({
          startDate: '20250101T100000Z',
          daysOfWeek: ['MO', 'FR'],
        }),
      }),
    );
  });

  it('parses simple DTSTART RRULE correctly', () => {
    const initialData: Partial<ReportsFormData> = {
      name: 'One Time Report',
      frecuency: 'DTSTART=20250101T100000Z',
    };

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm
          initialData={initialData}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
        />
      </ApiServiceContext.Provider>,
    );

    expect(mockFormMethods.reset).toHaveBeenCalledWith(
      expect.objectContaining({
        frecuency: 'ONE_TIME',
        schedule: expect.objectContaining({
          startDate: '20250101T100000Z',
          time: '20250101T100000Z',
        }),
      }),
    );
  });

  it('passes available layers and plots to child components using the hook data', () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    expect(useAvailableMapItems).toHaveBeenCalled();
    expect(useSelectedMapItems).toHaveBeenCalledTimes(2);

    expect(useSelectedMapItems).toHaveBeenCalledWith([], mockAvailableLayers);
    expect(useSelectedMapItems).toHaveBeenCalledWith([], mockAvailablePlots);

    expect(ReportsFormLayers).toHaveBeenCalledWith(
      expect.objectContaining({
        availableLayers: mockAvailableLayers,
        selectedLayerItems: expect.any(Array),
        watchedLayers: [],
        control: {},
        initialLayers: [],
        mapErrors: [],
        onSelectionChange: expect.any(Function),
        onReorderLayers: expect.any(Function),
        onRemoveLayer: expect.any(Function),
      }),
      undefined,
    );

    expect(ReportsFormPlots).toHaveBeenCalledWith(
      expect.objectContaining({
        availablePlots: mockAvailablePlots,
        selectedPlotItems: expect.any(Array),
        watchedPlots: [],
        control: {},
        initialPlots: [],
        mapErrors: [],
        onSelectionChange: expect.any(Function),
        onReorderPlots: expect.any(Function),
        onRemovePlot: expect.any(Function),
      }),
      undefined,
    );
  });

  it('handles layer selection change and updates form value', () => {
    let onSelectionChange: ((ids: (string | number)[]) => void) | undefined;
    (ReportsFormLayers as jest.Mock).mockImplementation(({ onSelectionChange: cb }) => {
      onSelectionChange = cb;
      return <div data-testid="reports-form-layers" />;
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    act(() => {
      if (onSelectionChange) onSelectionChange(['layer-1', 'layer-2']);
    });

    expect(mockFormMethods.setValue).toHaveBeenCalledWith('layers', ['layer-1', 'layer-2'], {
      shouldDirty: true,
    });
  });

  it('handles plot selection change and updates form value', () => {
    let onSelectionChange: ((ids: (string | number)[]) => void) | undefined;
    (ReportsFormPlots as jest.Mock).mockImplementation(({ onSelectionChange: cb }) => {
      onSelectionChange = cb;
      return <div data-testid="reports-form-plots" />;
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    act(() => {
      if (onSelectionChange) onSelectionChange(['plot-1']);
    });

    expect(mockFormMethods.setValue).toHaveBeenCalledWith('plots', ['plot-1'], {
      shouldDirty: true,
    });
  });

  it('handles layer removal', () => {
    mockFormMethods.getValues.mockImplementation((field: string) => {
      if (field === 'layers') return ['layer-1', 'layer-2'];
      return undefined;
    });

    let onRemoveLayer: ((id: string) => void) | undefined;
    (ReportsFormLayers as jest.Mock).mockImplementation(({ onRemoveLayer: cb }) => {
      onRemoveLayer = cb;
      return <div data-testid="reports-form-layers" />;
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    act(() => {
      if (onRemoveLayer) onRemoveLayer('layer-1');
    });

    expect(mockFormMethods.setValue).toHaveBeenCalledWith('layers', ['layer-2'], {
      shouldDirty: true,
    });
  });

  it('handles plot removal', () => {
    mockFormMethods.getValues.mockImplementation((field: string) => {
      if (field === 'plots') return ['plot-1'];
      return undefined;
    });

    let onRemovePlot: ((id: string) => void) | undefined;
    (ReportsFormPlots as jest.Mock).mockImplementation(({ onRemovePlot: cb }) => {
      onRemovePlot = cb;
      return <div data-testid="reports-form-plots" />;
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    act(() => {
      if (onRemovePlot) onRemovePlot('plot-1');
    });

    expect(mockFormMethods.setValue).toHaveBeenCalledWith('plots', [], { shouldDirty: true });
  });

  it('handles layer reorder', () => {
    mockFormMethods.getValues.mockImplementation((field: string) => {
      if (field === 'layers') return ['layer-1', 'layer-2'];
      return undefined;
    });

    let onReorderLayers: ((active: string, over: string) => void) | undefined;
    (ReportsFormLayers as jest.Mock).mockImplementation(({ onReorderLayers: cb }) => {
      onReorderLayers = cb;
      return <div data-testid="reports-form-layers" />;
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    act(() => {
      if (onReorderLayers) onReorderLayers('layer-1', 'layer-2');
    });

    expect(arrayMove).toHaveBeenCalled();
    expect(mockFormMethods.setValue).toHaveBeenCalledWith('layers', expect.any(Array), {
      shouldDirty: true,
    });
  });

  it('handles plot reorder', () => {
    mockFormMethods.getValues.mockImplementation((field: string) => {
      if (field === 'plots') return ['plot-1', 'plot-2'];
      return undefined;
    });

    let onReorderPlots: ((active: string, over: string) => void) | undefined;
    (ReportsFormPlots as jest.Mock).mockImplementation(({ onReorderPlots: cb }) => {
      onReorderPlots = cb;
      return <div data-testid="reports-form-plots" />;
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    act(() => {
      if (onReorderPlots) onReorderPlots('plot-1', 'plot-2');
    });

    expect(arrayMove).toHaveBeenCalled();
    expect(mockFormMethods.setValue).toHaveBeenCalledWith('plots', expect.any(Array), {
      shouldDirty: true,
    });
  });

  it('triggers validation and submits valid data, calling generateRRULE', async () => {
    mockFormMethods.trigger.mockResolvedValue(true);
    const formData = {
      name: 'Test Report',
      description: 'Test Desc',
      scope: 'PRIVATE' as const,
      frecuency: 'ONE_TIME',
      layers: ['layer-1'],
      plots: [],
      schedule: {
        startDate: '2025-01-01',
        endDate: null,
        time: '2025-01-01T10:00:00',
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      },
    };

    mockFormMethods.handleSubmit = (fn: SubmitHandler<ReportsFormData>) => async () => {
      await fn(formData);
    };

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    const formButtonsMock = FormButtons as unknown as jest.Mock;
    const lastCallProps = formButtonsMock.mock.calls.at(-1)?.[0];
    const onSubmitCallback = lastCallProps.onSave;

    await act(async () => {
      onSubmitCallback();
    });

    expect(ReportsUtils.generateRRULE).toHaveBeenCalledWith(formData);

    expect(mockOnSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        ...formData,
        frecuency: `RRULE:${formData.frecuency}`,
      }),
    );
  });

  it('propagates onChange events', () => {
    let watchCallback: ((value: Partial<ReportsFormData>) => void) | undefined;

    mockWatchFn.mockImplementation((fieldNameOrCallback) => {
      if (typeof fieldNameOrCallback === 'function') {
        watchCallback = fieldNameOrCallback as (value: Partial<ReportsFormData>) => void;
        return { unsubscribe: jest.fn() };
      }
      return undefined;
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          onChange={mockOnChange}
        />
      </ApiServiceContext.Provider>,
    );

    act(() => {
      if (watchCallback) watchCallback({ name: 'New Name' } as Partial<ReportsFormData>);
    });

    expect(mockOnChange).toHaveBeenCalledWith({ name: 'New Name' });
  });

  it('validates unique name successfully', async () => {
    interface ReportsFormGeneralProps {
      validateName: (value: string) => Promise<boolean | string>;
    }
    let validateName: ((value: string) => Promise<boolean | string>) | undefined;

    (ReportsFormGeneral as jest.Mock).mockImplementation((props: ReportsFormGeneralProps) => {
      validateName = props.validateName;
      return <div data-testid="reports-form-general" />;
    });

    mockValidator.mockResolvedValue(true);

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    let result;
    await act(async () => {
      if (validateName) result = await validateName('New Report Name');
    });

    expect(result).toBe(true);
    expect(mockValidator).toHaveBeenCalledWith('New Report Name');
  });

  it('returns error message when name is not unique', async () => {
    interface ReportsFormGeneralProps {
      validateName: (value: string) => Promise<boolean | string>;
    }
    let validateName: ((value: string) => Promise<boolean | string>) | undefined;

    (ReportsFormGeneral as jest.Mock).mockImplementation((props: ReportsFormGeneralProps) => {
      validateName = props.validateName;
      return <div data-testid="reports-form-general" />;
    });

    mockValidator.mockResolvedValue(false);

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    let result;
    await act(async () => {
      if (validateName) result = await validateName('Existing Name');
    });

    expect(result).toBe('domains.reports.errors.nameExists');
  });

  it('handles API error during name validation', async () => {
    interface ReportsFormGeneralProps {
      validateName: (value: string) => Promise<boolean | string>;
    }
    let validateName: ((value: string) => Promise<boolean | string>) | undefined;

    (ReportsFormGeneral as jest.Mock).mockImplementation((props: ReportsFormGeneralProps) => {
      validateName = props.validateName;
      return <div data-testid="reports-form-general" />;
    });

    mockValidator.mockRejectedValue(new Error('API_CONNECTION_ERROR'));

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    let result;
    await act(async () => {
      if (validateName) result = await validateName('Name');
    });

    expect(result).toBe('common.apiConnectionError');
  });

  it('calls onCancel when cancel button is triggered', () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    const formButtonsMock = FormButtons as unknown as jest.Mock;
    const lastCallProps = formButtonsMock.mock.calls.at(-1)?.[0];
    const onCancelCallback = lastCallProps.onCancel;

    act(() => {
      onCancelCallback();
    });

    expect(mockOnCancel).toHaveBeenCalled();
  });

  it('handles form submission errors gracefully', async () => {
    const mockFormData = {
      name: '',
      description: 'Test description',
      scope: 'PRIVATE',
      layers: [],
      plots: [],
      frecuency: 'ONE_TIME',
      schedule: {
        startDate: null,
        endDate: null,
        time: null,
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP',
      },
    } as ReportsFormData;

    mockFormMethods.handleSubmit = jest
      .fn()
      .mockImplementation((fn: SubmitHandler<ReportsFormData>) => async () => {
        await fn(mockFormData);
      });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    const formButtonsMock = FormButtons as unknown as jest.Mock;
    const lastCallProps = formButtonsMock.mock.calls.at(-1)?.[0];
    const onSaveCallback = lastCallProps.onSave;

    await expect(onSaveCallback()).rejects.toThrow('Name is required');
  });

  it('handles form submission error when no layers or plots selected', async () => {
    const mockFormData = {
      name: 'Test Report',
      description: 'Test description',
      scope: 'PRIVATE',
      layers: [],
      plots: [],
      frecuency: 'ONE_TIME',
      schedule: {
        startDate: '2025-01-15',
        endDate: null,
        time: '10:00:00',
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP',
      },
    } as ReportsFormData;

    mockFormMethods.handleSubmit = jest
      .fn()
      .mockImplementation((fn: SubmitHandler<ReportsFormData>) => async () => {
        await fn(mockFormData);
      });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    const formButtonsMock = FormButtons as unknown as jest.Mock;
    const lastCallProps = formButtonsMock.mock.calls.at(-1)?.[0];
    const onSaveCallback = lastCallProps.onSave;

    await expect(onSaveCallback()).rejects.toThrow('At least one layer or plot must be selected');
  });

  it('handles form submission error when no start date provided', async () => {
    const mockFormData = {
      name: 'Test Report',
      description: 'Test description',
      scope: 'PRIVATE',
      layers: ['layer-1'],
      plots: [],
      frecuency: 'ONE_TIME',
      schedule: {
        startDate: null,
        endDate: null,
        time: '10:00:00',
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP',
      },
    } as ReportsFormData;

    mockFormMethods.handleSubmit = jest
      .fn()
      .mockImplementation((fn: SubmitHandler<ReportsFormData>) => async () => {
        await fn(mockFormData);
      });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    const formButtonsMock = FormButtons as unknown as jest.Mock;
    const lastCallProps = formButtonsMock.mock.calls.at(-1)?.[0];
    const onSaveCallback = lastCallProps.onSave;

    await expect(onSaveCallback()).rejects.toThrow('Start date is required');
  });

  it('handles API connection error during name validation', async () => {
    mockValidator.mockRejectedValue(new Error('API_CONNECTION_ERROR'));

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    const generalMock = ReportsFormGeneral as unknown as jest.Mock;
    const lastCallProps = generalMock.mock.calls.at(-1)?.[0];
    const { validateName } = lastCallProps;

    const result = await validateName('test-name');
    expect(result).toBe('common.apiConnectionError');
  });

  it('handles generic API error during name validation', async () => {
    mockValidator.mockRejectedValue(new Error('Some other error'));

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />
      </ApiServiceContext.Provider>,
    );

    const generalMock = ReportsFormGeneral as unknown as jest.Mock;
    const lastCallProps = generalMock.mock.calls.at(-1)?.[0];
    const { validateName } = lastCallProps;

    const result = await validateName('test-name');
    expect(result).toBe('common.apiError');
  });

  it('handles convertUuidsToIds with empty available items', () => {
    const initialData: Partial<ReportsFormData> = {
      name: 'Test Report',
      layers: ['layer-1'],
      plots: ['plot-1'],
    };

    (useAvailableMapItems as jest.Mock).mockReturnValue({
      allMapsLoading: false,
      mapImage: 'base64img',
      availableLayers: [],
      availablePlots: [],
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <ReportsForm
          initialData={initialData}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
        />
      </ApiServiceContext.Provider>,
    );

    expect(screen.getByTestId('reports-form')).toBeInTheDocument();
  });
});

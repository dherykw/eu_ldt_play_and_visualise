// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmitHandler, useForm, useWatch } from 'react-hook-form';
import { MapStyleInfo } from '../../../../../../src/components/Maps/maps.interfaces';
import { ApiServiceContext } from '../../../../../../src/context/ApiServiceContext';
import useList from '../../../../../../src/hooks/useList';
import { LayerFormData } from '../../../../../../src/models/maps.model';
import MapsFormLayer from '../../../../../../src/pages/Maps/MapsForms/layers/MapsFormLayer';
import { IApiService } from '../../../../../../src/services/api';

jest.mock('react-hook-form', () => ({
  ...jest.requireActual('react-hook-form'),
  useForm: jest.fn(),
  useWatch: jest.fn(),
}));
jest.mock('../../../../../../src/hooks/useList');

const mockMapStyleInfo: MapStyleInfo = {
  fonts: ['Open Sans', 'Roboto'],
};

jest.mock('../../../../../../src/components/Forms/PVTextField', () => ({
  __esModule: true,
  default: ({ label, name }: { label: string; name: string }) => (
    <input data-testid={`mock-textfield-${name}`} aria-label={label} />
  ),
}));

jest.mock('@uiw/react-color', () => ({
  Sketch: () => <div data-testid="mock-sketch" />,
  __esModule: true,
  default: { Sketch: () => <div data-testid="mock-sketch" /> },
}));

jest.mock('../../../../../../src/components/Forms/PVColor', () => ({
  __esModule: true,
  default: ({ label, name }: { label: string; name: string }) => (
    <input data-testid={`mock-color-${name}`} aria-label={label} />
  ),
}));

jest.mock('../../../../../../src/components/PVDataSelect/PVDataSelect', () => ({
  __esModule: true,
  default: ({
    label,
    name,
    noDataMessage,
  }: {
    label: string;
    name: string;
    noDataMessage?: string;
  }) => (
    <select data-testid={`mock-dataselect-${name}`} aria-label={label}>
      {noDataMessage && <option value="">{noDataMessage}</option>}
    </select>
  ),
}));

jest.mock('../../../../../../src/components/Forms/PVSelect', () => ({
  __esModule: true,
  default: ({ label, name }: { label: string; name: string }) => (
    <select data-testid={`mock-select-${name}`} aria-label={label} />
  ),
}));

jest.mock('../../../../../../src/components/Forms/PVSwitch', () => ({
  __esModule: true,
  default: ({ label, name }: { label: string; name: string }) => (
    <input type="checkbox" data-testid={`mock-switch-${name}`} aria-label={label} />
  ),
}));

jest.mock('../../../../../../src/pages/Maps/MapsForms/layers/LayerColorFields', () => ({
  __esModule: true,
  default: ({ label, name }: { label: string; name: string }) => (
    <div data-testid={`mock-pvlayercolor-${name}`} aria-label={label} />
  ),
}));

describe('MapsFormLayer Component', () => {
  const mockOnSubmit = jest.fn();
  const mockOnCancel = jest.fn();
  const mockValidateName: (value: string) => string | true = jest.fn(() => true);
  const mockValidateKey: (
    id: string,
    type: string,
    currentLayerIndex: number | null,
  ) => Promise<true | string> = jest.fn(() => Promise.resolve(true));
  const user = userEvent.setup();

  const TRANSLATION_PREFIX = 'domains.maps';

  const mockApiService: IApiService = {
    getAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    request: jest.fn(),
    subscribeToSse: jest.fn(),
  };

  let mockControl: any;
  let mockHandleSubmit: any;
  let mockFormState: any;
  let mockGetValues: any;
  let mockSetValue: any;
  let mockWatch: any;
  let mockReset: any;
  let mockTrigger: any;
  let mockGetFieldState: any;
  let mockSetError: any;
  let mockClearErrors: any;
  let mockUnregister: any;
  let mockSetFocus: any;

  beforeEach(() => {
    mockOnSubmit.mockClear();
    mockOnCancel.mockClear();

    mockControl = {
      register: jest.fn(),
      unregister: jest.fn(),
      getFieldState: jest.fn(),
      _formState: {
        isDirty: false,
        isValidating: false,
        dirtyFields: {},
        touchedFields: {},
        errors: {},
      },
      _fields: {},
      _names: { mount: new Set(), unMount: new Set(), array: new Set() },
    };

    mockHandleSubmit = jest.fn((cb: SubmitHandler<LayerFormData>) => async (e: React.FormEvent) => {
      e?.preventDefault();
      await cb(mockGetValues());
    });

    mockFormState = {
      errors: {},
      isSubmitting: false,
      isValid: true,
    };
    mockGetValues = jest.fn(() => ({}) as LayerFormData);
    mockSetValue = jest.fn();
    mockWatch = jest.fn();
    mockReset = jest.fn();
    mockTrigger = jest.fn();
    mockGetFieldState = jest.fn();
    mockSetError = jest.fn();
    mockClearErrors = jest.fn();
    mockUnregister = jest.fn();
    mockSetFocus = jest.fn();

    (useForm as jest.Mock).mockImplementation(() => ({
      control: mockControl,
      handleSubmit: mockHandleSubmit,
      formState: mockFormState,
      getValues: mockGetValues,
      setValue: mockSetValue,
      watch: mockWatch,
      reset: mockReset,
      trigger: mockTrigger,
      getFieldState: mockGetFieldState,
      setError: mockSetError,
      clearErrors: mockClearErrors,
      unregister: mockUnregister,
      setFocus: mockSetFocus,
    }));

    (useWatch as jest.Mock).mockImplementation(({ name, defaultValue }) => {
      if (name === 'configuration.type') {
        return mockWatch();
      }
      return defaultValue;
    });

    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
  });

  it('should render without crashing', () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapsFormLayer
          onCancel={mockOnCancel}
          control={mockControl}
          onSubmit={mockOnSubmit}
          validateName={mockValidateName}
          validateKey={mockValidateKey}
          mapStyleInfo={mockMapStyleInfo}
          setValue={mockSetValue}
        />
      </ApiServiceContext.Provider>,
    );

    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`)).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.type *`)).toBeInTheDocument();
    expect(screen.getByTestId('mock-pvlayercolor-configuration.color')).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.dataLayers *`)).toBeInTheDocument();
    expect(
      screen.queryByLabelText(`${TRANSLATION_PREFIX}.fields.mapFonts`),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.confirm' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeInTheDocument();
  });

  it('should pass the correct noDataMessage to PVDataSelect', () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapsFormLayer
          onCancel={mockOnCancel}
          control={mockControl}
          onSubmit={mockOnSubmit}
          validateName={mockValidateName}
          validateKey={mockValidateKey}
          mapStyleInfo={mockMapStyleInfo}
          setValue={mockSetValue}
        />
      </ApiServiceContext.Provider>,
    );

    const dataSelect = screen.getByTestId('mock-dataselect-id');
    expect(dataSelect).toBeInTheDocument();
    expect(screen.getByText('domains.maps.noAdditionalDataLayers')).toBeInTheDocument();
  });

  it('should call onCancel when cancel button is clicked', () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapsFormLayer
          onCancel={mockOnCancel}
          control={mockControl}
          onSubmit={mockOnSubmit}
          validateName={mockValidateName}
          validateKey={mockValidateKey}
          mapStyleInfo={mockMapStyleInfo}
          setValue={mockSetValue}
        />
      </ApiServiceContext.Provider>,
    );

    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    fireEvent.click(cancelButton);
    expect(mockOnCancel).toHaveBeenCalledTimes(1);
  });

  it('should call onSubmit when OK button is clicked with valid data', async () => {
    const mockData: LayerFormData = {
      configuration: {
        name: 'Test Layer',
        type: 'circle',
        color: '#FFFFFF',
        opacity: 100,
        visibility: true,
        key: 'layer-id-123-circle',
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
      id: 'layer-id-123',
    };

    mockHandleSubmit.mockImplementation((cb: SubmitHandler<LayerFormData>) => async () => {
      await cb(mockGetValues());
    });
    mockFormState.isValid = true;
    mockGetValues.mockReturnValue(mockData);

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapsFormLayer
          onCancel={mockOnCancel}
          control={mockControl}
          onSubmit={mockOnSubmit}
          validateName={mockValidateName}
          validateKey={mockValidateKey}
          mapStyleInfo={mockMapStyleInfo}
          setValue={mockSetValue}
        />
      </ApiServiceContext.Provider>,
    );

    const okButton = screen.getByRole('button', { name: 'common.confirm' });
    await user.click(okButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledTimes(1);
    });
  });

  it('should show configuration.propField when layer type is symbol', () => {
    mockWatch.mockReturnValue('symbol');
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapsFormLayer
          onCancel={mockOnCancel}
          control={mockControl}
          onSubmit={mockOnSubmit}
          validateName={mockValidateName}
          validateKey={mockValidateKey}
          mapStyleInfo={mockMapStyleInfo}
          setValue={mockSetValue}
        />
      </ApiServiceContext.Provider>,
    );
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.propField`)).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.mapFonts`)).toBeInTheDocument();
  });

  it('should hide configuration.propField and configuration.mapFonts when layer type is not in LAYER_TYPES_WITH_TEXT_FIELD', () => {
    mockWatch.mockReturnValue('circle');
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapsFormLayer
          onCancel={mockOnCancel}
          control={mockControl}
          onSubmit={mockOnSubmit}
          validateName={mockValidateName}
          validateKey={mockValidateKey}
          mapStyleInfo={mockMapStyleInfo}
          setValue={mockSetValue}
        />
      </ApiServiceContext.Provider>,
    );
    expect(
      screen.queryByLabelText(`${TRANSLATION_PREFIX}.fields.propField`),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(`${TRANSLATION_PREFIX}.fields.mapFonts`),
    ).not.toBeInTheDocument();
  });
});

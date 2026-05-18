// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, act, waitFor } from '@testing-library/react';
import { TFunction } from 'i18next';
import { IApiService } from '../../../../../src/services/api';
import {
  MapLayer,
  MapPlot,
  MapsFormData,
  MapScopeEnum,
} from '../../../../../src/models/maps.model';
import { useMapMainForm } from '../../../../../src/pages/Maps/hooks/useMapMainForm';
import * as useValidateUniqueModule from '../../../../../src/hooks/useValidateUnique';

jest.mock('../../../../../src/hooks/useValidateUnique');

const mockUseValidateUnique = jest.mocked(useValidateUniqueModule.useValidateUnique);

describe('useMapMainForm', () => {
  let mockApiService: jest.Mocked<IApiService>;
  let mockT: TFunction;
  let mockOnSubmit: jest.Mock;
  let mockOnChange: jest.Mock;
  let mockValidator: jest.Mock;
  let mockErrorUniqueSnackbar: jest.Mock;

  beforeEach(() => {
    mockApiService = {
      request: jest.fn(),
    } as unknown as jest.Mocked<IApiService>;

    mockT = jest.fn((key) => key) as unknown as TFunction;
    mockOnSubmit = jest.fn();
    mockOnChange = jest.fn();
    mockValidator = jest.fn().mockResolvedValue(true);
    mockErrorUniqueSnackbar = jest.fn().mockReturnValue(null);

    mockUseValidateUnique.mockReturnValue({
      validator: mockValidator,
      isValidating: false,
      ErrorUniqueSnackbar: mockErrorUniqueSnackbar,
      currentErrorMessage: '',
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const createMockLayer = (overrides: Partial<MapLayer> = {}): MapLayer => ({
    id: 'layer-1',
    configuration: {
      key: 'layer-1-key',
      name: 'Test Layer',
      type: 'circle',
      opacity: 1,
      beforeKey: null,
      visibility: true,
      interactive: false,
      height: 0,
      unit: 'm',
      color: '#FF0000',
    },
    ...overrides,
  });

  const createMockPlot = (overrides: Partial<MapPlot> = {}): MapPlot => ({
    id: 'plot-1',
    configuration: {
      key: 'plot-1-key',
      name: 'Test Plot',
      visibility: true,
      dataLayerId: 'layer-1',
    },
    ...overrides,
  });

  const renderUseMapMainForm = (
    initialData?: Partial<MapsFormData>,
    onChange?: (formData: MapsFormData) => void,
    isLoading = false,
  ) => {
    return renderHook(
      ({ initialData, onChange, isLoading }) =>
        useMapMainForm({
          initialData,
          onChange,
          onSubmit: mockOnSubmit,
          isLoading,
          apiService: mockApiService,
          t: mockT,
        }),
      {
        initialProps: { initialData, onChange, isLoading },
      },
    );
  };

  describe('Context Detection', () => {
    it('should detect create context when no initialData id is provided', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(result.current.isEditContext).toBe(false);
      });
    });

    it('should detect edit context when initialData has id', async () => {
      const { result } = renderUseMapMainForm({ id: 'map-123' });

      await waitFor(() => {
        expect(result.current.isEditContext).toBe(true);
      });
    });

    it('should detect create context when initialData is undefined', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(result.current.isEditContext).toBe(false);
      });
    });
  });

  describe('Initial Values', () => {
    it('should initialize with empty default values when no initialData provided', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        const values = result.current.getValues();
        expect(values.name).toBe('');
        expect(values.description).toBe('');
        expect(values.map_image).toBe('');
        expect(values.scope).toBe('PRIVATE');
        expect(values.style_url).toBeUndefined();
        expect(values.layers).toEqual([]);
        expect(values.plots).toEqual([]);
        expect(values.municipalities).toEqual([]);
      });
    });

    it('should initialize with provided initialData', async () => {
      const initialData: Partial<MapsFormData> = {
        id: 'map-1',
        name: 'Test Map',
        description: 'Test Description',
        map_image: 'test-image.png',
        scope: 'PUBLIC',
        style_url: 'https://example.com/style',
        municipalities: ['mun-1', 'mun-2'],
      };

      const { result } = renderUseMapMainForm(initialData);

      await waitFor(() => {
        const values = result.current.getValues();
        expect(values.name).toBe('Test Map');
        expect(values.description).toBe('Test Description');
        expect(values.map_image).toBe('test-image.png');
        expect(values.scope).toBe('PUBLIC');
        expect(values.style_url).toBe('https://example.com/style');
        expect(values.municipalities).toEqual(['mun-1', 'mun-2']);
      });
    });

    it('should extract ids from municipality objects', async () => {
      const initialData: Partial<MapsFormData> = {
        municipalities: [
          { id: 'mun-1', name: 'Municipality 1' },
          { id: 'mun-2', name: 'Municipality 2' },
        ] as unknown as string[],
      };

      const { result } = renderUseMapMainForm(initialData);

      await waitFor(() => {
        const values = result.current.getValues();
        expect(values.municipalities).toEqual(['mun-1', 'mun-2']);
      });
    });

    it('should handle mixed municipality formats', async () => {
      const initialData: Partial<MapsFormData> = {
        municipalities: ['mun-1', { id: 'mun-2', name: 'Municipality 2' }] as unknown as string[],
      };

      const { result } = renderUseMapMainForm(initialData);

      await waitFor(() => {
        const values = result.current.getValues();
        expect(values.municipalities).toEqual(['mun-1', 'mun-2']);
      });
    });

    it('should initialize layers and plots from initialData', async () => {
      const layer = createMockLayer();
      const plot = createMockPlot();
      const initialData: Partial<MapsFormData> = {
        layers: [layer],
        plots: [plot],
      };

      const { result } = renderUseMapMainForm(initialData);

      await waitFor(() => {
        const values = result.current.getValues();
        expect(values.layers).toHaveLength(1);
        expect(values.plots).toHaveLength(1);
      });
    });
  });

  describe('useValidateUnique Integration', () => {
    it('should initialize useValidateUnique with correct parameters in create mode', async () => {
      renderUseMapMainForm();

      await waitFor(() => {
        expect(mockUseValidateUnique).toHaveBeenCalledWith({
          apiService: mockApiService,
          resourceName: 'maps',
          fieldName: 'name',
          initialValue: undefined,
          isEditContext: false,
          serverErrorMessage: 'common.serverError',
          connectionErrorMessage: 'common.fetchError',
        });
      });
    });

    it('should initialize useValidateUnique with initial name in edit mode', async () => {
      renderUseMapMainForm({ id: 'map-1', name: 'Initial Map Name' });

      await waitFor(() => {
        expect(mockUseValidateUnique).toHaveBeenCalledWith({
          apiService: mockApiService,
          resourceName: 'maps',
          fieldName: 'name',
          initialValue: 'Initial Map Name',
          isEditContext: true,
          serverErrorMessage: 'common.serverError',
          connectionErrorMessage: 'common.fetchError',
        });
      });
    });

    it('should expose ErrorUniqueSnackbar component', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(result.current.ErrorUniqueSnackbar).toBe(mockErrorUniqueSnackbar);
      });
    });

    it('should expose isValidating state', async () => {
      mockUseValidateUnique.mockReturnValue({
        validator: mockValidator,
        isValidating: true,
        ErrorUniqueSnackbar: mockErrorUniqueSnackbar,
        currentErrorMessage: '',
      });

      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(result.current.isValidating).toBe(true);
      });
    });
  });

  describe('Name Validation', () => {
    it('should validate unique names successfully', async () => {
      mockValidator.mockResolvedValue(true);
      const { result } = renderUseMapMainForm();

      await waitFor(async () => {
        const validationResult = await result.current.validateName('Unique Name');

        expect(validationResult).toBe(true);
        expect(mockValidator).toHaveBeenCalledWith('Unique Name');
      });
    });

    it('should return error message for duplicate names', async () => {
      mockValidator.mockResolvedValue(false);
      const { result } = renderUseMapMainForm();

      await waitFor(async () => {
        const validationResult = await result.current.validateName('Duplicate Name');

        expect(validationResult).toBe('domains.maps.errors.nameExists');
        expect(mockValidator).toHaveBeenCalledWith('Duplicate Name');
      });
    });

    it('should return error message on validation failure', async () => {
      const errorMessage = 'common.serverError';
      mockValidator.mockRejectedValue(new Error(errorMessage));
      mockUseValidateUnique.mockReturnValue({
        validator: mockValidator,
        isValidating: false,
        ErrorUniqueSnackbar: mockErrorUniqueSnackbar,
        currentErrorMessage: errorMessage,
      });

      const { result } = renderUseMapMainForm();

      await waitFor(async () => {
        const validationResult = await result.current.validateName('Test Name');
        expect(validationResult).toBe(errorMessage);
      });
    });

    it('should use currentErrorMessage from useValidateUnique when validator throws', async () => {
      const customErrorMessage = 'Custom validation error message';
      mockValidator.mockRejectedValue({});
      mockUseValidateUnique.mockReturnValue({
        validator: mockValidator,
        isValidating: false,
        ErrorUniqueSnackbar: mockErrorUniqueSnackbar,
        currentErrorMessage: customErrorMessage,
      });

      const { result } = renderUseMapMainForm();

      await waitFor(async () => {
        const validationResult = await result.current.validateName('Test Name');
        expect(validationResult).toBe(customErrorMessage);
      });
    });

    it('should handle empty string validation', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(async () => {
        const validationResult = await result.current.validateName('');

        expect(validationResult).toBe(true);
      });
    });

    it('should always return a promise from validateName', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        const validationResult = result.current.validateName('Test');

        expect(validationResult).toBeInstanceOf(Promise);
      });
    });
  });

  describe('Form Change Watching', () => {
    it('should call onChange callback when form values change', async () => {
      const { result } = renderUseMapMainForm(undefined, mockOnChange);

      await waitFor(async () => {
        await act(async () => {
          result.current.setValue('name', 'New Map Name');
        });
        expect(mockOnChange).toHaveBeenCalled();
      });
    });

    it('should not call onChange when callback is not provided', async () => {
      const { result } = renderUseMapMainForm();

      await act(async () => {
        result.current.setValue('name', 'New Map Name');
      });

      expect(mockOnChange).not.toHaveBeenCalled();
    });

    it('should pass complete form data to onChange callback', async () => {
      const { result } = renderUseMapMainForm(undefined, mockOnChange);

      await waitFor(async () => {
        await act(async () => {
          result.current.setValue('name', 'Test Name');
          result.current.setValue('description', 'Test Description');
        });
        expect(mockOnChange).toHaveBeenCalled();
        const lastCall = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1];
        expect(lastCall[0]).toMatchObject({
          name: 'Test Name',
          description: 'Test Description',
        });
      });
    });
  });

  describe('Form Reset', () => {
    it('should reset form when initialData changes', async () => {
      const { result, rerender } = renderHook(
        ({ initialData }) =>
          useMapMainForm({
            initialData,
            onSubmit: mockOnSubmit,
            isLoading: false,
            apiService: mockApiService,
            t: mockT,
          }),
        {
          initialProps: {
            initialData: { name: 'Original Name' },
          },
        },
      );

      await waitFor(() => {
        expect(result.current.getValues().name).toBe('Original Name');
      });

      rerender({
        initialData: { name: 'Updated Name' },
      });

      await waitFor(() => {
        expect(result.current.getValues().name).toBe('Updated Name');
      });
    });

    it('should sort and normalize layers on reset', async () => {
      const layer1 = createMockLayer({
        id: 'layer-1',
        configuration: {
          ...createMockLayer().configuration,
          key: 'layer-1',
          beforeKey: 'layer-2',
        },
      });
      const layer2 = createMockLayer({
        id: 'layer-2',
        configuration: {
          ...createMockLayer().configuration,
          key: 'layer-2',
          beforeKey: null,
        },
      });

      const initialData: Partial<MapsFormData> = {
        layers: [layer1, layer2],
      };

      const { result } = renderUseMapMainForm(initialData);

      await waitFor(() => {
        const layers = result.current.getValues().layers;
        expect(layers).toHaveLength(2);
        expect(layers[0].configuration.beforeKey).toBeNull();
        expect(layers[1].configuration.beforeKey).toBe(layers[0].configuration.key);
      });
    });

    it('should handle empty layers array on reset', async () => {
      const initialData: Partial<MapsFormData> = {
        name: 'Test Map',
        layers: [],
      };

      const { result } = renderUseMapMainForm(initialData);

      await waitFor(() => {
        expect(result.current.getValues().layers).toEqual([]);
      });
    });

    it('should reset all form fields to default values', async () => {
      const { result, rerender } = renderHook<
        ReturnType<typeof useMapMainForm>,
        { initialData?: Partial<MapsFormData> }
      >(
        ({ initialData }) =>
          useMapMainForm({
            initialData,
            onSubmit: mockOnSubmit,
            isLoading: false,
            apiService: mockApiService,
            t: mockT,
          }),
        {
          initialProps: {
            initialData: {
              name: 'Test',
              description: 'Desc',
              scope: MapScopeEnum.PUBLIC,
            },
          },
        },
      );

      rerender({ initialData: undefined });

      await waitFor(() => {
        const values = result.current.getValues();
        expect(values.name).toBe('');
        expect(values.description).toBe('');
        expect(values.scope).toBe('PRIVATE');
      });
    });
  });

  describe('Form Submit', () => {
    it('should submit form with cleaned data', async () => {
      const layer = createMockLayer({ rhfId: 'temp-id' });
      const plot = createMockPlot();

      const { result } = renderUseMapMainForm({
        name: 'Test Map',
        description: 'Test Description',
        layers: [layer],
        plots: [plot],
      });

      await act(async () => {
        result.current.setValue('name', 'Test Map');
        result.current.setValue('description', 'Test Description');
      });

      await waitFor(async () => {
        await act(async () => {
          result.current.handleFormSubmit();
        });
        expect(mockOnSubmit).toHaveBeenCalled();
      });

      const submittedData = mockOnSubmit.mock.calls[0][0];
      expect(submittedData).not.toHaveProperty('map_image');
      expect(submittedData.name).toBe('Test Map');
      expect(submittedData.description).toBe('Test Description');
    });

    it('should remove rhfId from layers before submit', async () => {
      const layer = createMockLayer({ rhfId: 'temp-rhf-id' });

      const { result } = renderUseMapMainForm({
        name: 'Test Map',
        layers: [layer],
      });

      await act(async () => {
        result.current.setValue('name', 'Test Map');
      });

      await waitFor(async () => {
        await act(async () => {
          result.current.handleFormSubmit();
        });
        expect(mockOnSubmit).toHaveBeenCalled();
      });

      const submittedData = mockOnSubmit.mock.calls[0][0];
      submittedData.layers.forEach((l: MapLayer) => {
        expect(l).not.toHaveProperty('rhfId');
      });
    });

    it('should exclude map_image from submitted payload', async () => {
      const { result } = renderUseMapMainForm({
        name: 'Test Map',
        map_image: 'image.png',
      });

      await act(async () => {
        result.current.setValue('name', 'Test Map');
      });

      await waitFor(async () => {
        await act(async () => {
          result.current.handleFormSubmit();
        });
        expect(mockOnSubmit).toHaveBeenCalled();
      });

      const submittedData = mockOnSubmit.mock.calls[0][0];
      expect(submittedData).not.toHaveProperty('map_image');
    });

    it('should include municipalities in submit payload', async () => {
      const { result } = renderUseMapMainForm({
        name: 'Test Map',
        municipalities: ['mun-1', 'mun-2'],
      });

      await act(async () => {
        result.current.setValue('name', 'Test Map');
      });

      await waitFor(async () => {
        await act(async () => {
          result.current.handleFormSubmit();
        });
        expect(mockOnSubmit).toHaveBeenCalled();
      });

      const submittedData = mockOnSubmit.mock.calls[0][0];
      expect(submittedData.municipalities).toEqual(['mun-1', 'mun-2']);
    });

    it('should handle empty layers and plots on submit', async () => {
      const { result } = renderUseMapMainForm({
        name: 'Test Map',
        layers: [],
        plots: [],
      });

      await act(async () => {
        result.current.setValue('name', 'Test Map');
      });

      await waitFor(async () => {
        await act(async () => {
          result.current.handleFormSubmit();
        });
        expect(mockOnSubmit).toHaveBeenCalled();
      });

      const submittedData = mockOnSubmit.mock.calls[0][0];
      expect(submittedData.layers).toEqual([]);
      expect(submittedData.plots).toEqual([]);
    });
  });

  describe('Submit Disabled State', () => {
    it('should disable submit when form is submitting', async () => {
      mockUseValidateUnique.mockReturnValue({
        validator: mockValidator,
        isValidating: false,
        ErrorUniqueSnackbar: mockErrorUniqueSnackbar,
        currentErrorMessage: '',
      });

      const { result, rerender } = renderHook(
        ({ isLoading }) =>
          useMapMainForm({
            initialData: { name: 'Test' },
            onSubmit: mockOnSubmit,
            isLoading,
            apiService: mockApiService,
            t: mockT,
          }),
        { initialProps: { isLoading: false } },
      );

      await waitFor(() => {
        expect(result.current.isSubmitDisabled).toBe(true);
      });

      rerender({ isLoading: true });

      await waitFor(() => {
        expect(result.current.isSubmitDisabled).toBe(true);
      });
    });

    it('should disable submit when validating', async () => {
      mockUseValidateUnique.mockReturnValue({
        validator: mockValidator,
        isValidating: true,
        ErrorUniqueSnackbar: mockErrorUniqueSnackbar,
        currentErrorMessage: '',
      });

      const { result } = renderUseMapMainForm({ name: 'Test' });

      await waitFor(() => {
        expect(result.current.isSubmitDisabled).toBe(true);
      });
    });

    it('should disable submit when form is empty in create mode', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(result.current.isSubmitDisabled).toBe(true);
      });
    });

    it('should enable submit when form has valid data in create mode', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(async () => {
        await act(async () => {
          result.current.setValue('name', 'Valid Map Name');
        });
        expect(result.current.isSubmitDisabled).toBe(false);
      });
    });

    it('should disable submit when no fields are dirty in edit mode', async () => {
      const { result } = renderUseMapMainForm({
        id: 'map-1',
        name: 'Existing Map',
      });

      await waitFor(() => {
        expect(result.current.isSubmitDisabled).toBe(true);
      });
    });

    it('should enable submit when fields are dirty in edit mode', async () => {
      const { result } = renderUseMapMainForm({
        id: 'map-1',
        name: 'Existing Map',
      });

      await waitFor(async () => {
        await act(async () => {
          result.current.setValue('name', 'Updated Map Name', { shouldDirty: true });
        });
        expect(result.current.isSubmitDisabled).toBe(false);
      });
    });

    it('should consider description field for empty check', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(async () => {
        await act(async () => {
          result.current.setValue('description', 'Some description');
        });
        expect(result.current.isSubmitDisabled).toBe(false);
      });
    });

    it('should consider style_url field for empty check', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(async () => {
        await act(async () => {
          result.current.setValue('style_url', 'https://example.com/style');
        });
        expect(result.current.isSubmitDisabled).toBe(false);
      });
    });

    it('should consider map_image field for empty check', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(async () => {
        await act(async () => {
          result.current.setValue('map_image', 'image.png');
        });
        expect(result.current.isSubmitDisabled).toBe(false);
      });
    });
  });

  describe('Returned Properties', () => {
    it('should provide control for form integration', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(result.current.control).toBeDefined();
      });
    });

    it('should provide handleSubmit function', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(typeof result.current.handleSubmit).toBe('function');
      });
    });

    it('should provide getValues function', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(typeof result.current.getValues).toBe('function');
      });
    });

    it('should provide setValue function', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(typeof result.current.setValue).toBe('function');
      });
    });

    it('should provide trigger function', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(typeof result.current.trigger).toBe('function');
      });
    });

    it('should provide reset function', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(typeof result.current.reset).toBe('function');
      });
    });

    it('should provide isSubmitting state', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(typeof result.current.isSubmitting).toBe('boolean');
      });
    });

    it('should provide dirtyFields object', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(result.current.dirtyFields).toBeDefined();
      });
    });

    it('should provide isValid state', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(typeof result.current.isValid).toBe('boolean');
      });
    });

    it('should provide validateName function', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(typeof result.current.validateName).toBe('function');
      });
    });

    it('should provide isValidating state', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(typeof result.current.isValidating).toBe('boolean');
      });
    });

    it('should provide isSubmitDisabled state', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(typeof result.current.isSubmitDisabled).toBe('boolean');
      });
    });

    it('should provide handleFormSubmit function', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(typeof result.current.handleFormSubmit).toBe('function');
      });
    });

    it('should provide ErrorUniqueSnackbar component', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(result.current.ErrorUniqueSnackbar).toBeDefined();
      });
    });

    it('should provide isEditContext flag', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(typeof result.current.isEditContext).toBe('boolean');
      });
    });
  });

  describe('Loading State Integration', () => {
    it('should reflect isLoading in isSubmitting', async () => {
      const { result } = renderUseMapMainForm(undefined, undefined, true);

      await waitFor(() => {
        expect(result.current.isSubmitting).toBe(true);
      });
    });

    it('should combine form submitting and isLoading states', async () => {
      const { result } = renderUseMapMainForm({ name: 'Test' }, undefined, true);

      await act(async () => {
        result.current.setValue('name', 'Test Map');
      });

      await waitFor(() => {
        expect(result.current.isSubmitting).toBe(true);
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle undefined initialData gracefully', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(result.current.getValues()).toBeDefined();
      });
    });

    it('should handle empty object as initialData', async () => {
      const { result } = renderUseMapMainForm({});

      await waitFor(() => {
        const values = result.current.getValues();
        expect(values.scope).toBe('PRIVATE');
      });
    });

    it('should handle null municipalities', async () => {
      const initialData = {
        municipalities: null as unknown as string[],
      };

      const { result } = renderUseMapMainForm(initialData);

      await waitFor(() => {
        expect(result.current.getValues().municipalities).toEqual([]);
      });
    });

    it('should handle undefined layers and plots', async () => {
      const initialData = {
        layers: undefined,
        plots: undefined,
      };

      const { result } = renderUseMapMainForm(initialData);

      await waitFor(() => {
        expect(result.current.getValues().layers).toEqual([]);
        expect(result.current.getValues().plots).toEqual([]);
      });
    });

    it('should handle style_url as empty string', async () => {
      const { result } = renderUseMapMainForm({ style_url: '' });

      await waitFor(() => {
        expect(result.current.getValues().style_url).toBe('');
      });
    });
  });

  describe('Dirty Fields Tracking', () => {
    it('should track dirty fields when values change', async () => {
      const { result } = renderUseMapMainForm({ id: 'map-1', name: 'Original' });

      await waitFor(() => {
        expect(Object.keys(result.current.dirtyFields)).toHaveLength(0);
      });

      await waitFor(async () => {
        await act(async () => {
          result.current.setValue('name', 'Updated', { shouldDirty: true });
        });
        expect(result.current.dirtyFields.name).toBe(true);
      });
    });

    it('should not mark fields as dirty on initial render', async () => {
      const { result } = renderUseMapMainForm({
        name: 'Initial Name',
        description: 'Initial Description',
      });

      await waitFor(() => {
        expect(Object.keys(result.current.dirtyFields)).toHaveLength(0);
      });
    });
  });

  describe('Form Validation Mode', () => {
    it('should use "all" validation mode', async () => {
      const { result } = renderUseMapMainForm();

      await waitFor(() => {
        expect(result.current.control._options.mode).toBe('all');
      });
    });
  });
});

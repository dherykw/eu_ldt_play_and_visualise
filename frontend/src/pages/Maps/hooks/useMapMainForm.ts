// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { TFunction } from 'i18next';
import { useEffect, useMemo, useRef } from 'react';
import {
  Control,
  FieldNamesMarkedBoolean,
  SubmitHandler,
  useForm,
  UseFormGetValues,
  UseFormHandleSubmit,
  UseFormReset,
  UseFormSetValue,
  UseFormTrigger,
} from 'react-hook-form';
import { getIdFromObjectOrString } from '../../../components/Forms/utils/formUtils';
import { createUniqueNameValidator } from '../../../components/Forms/validations/useUniqueNameValidator';
import { useValidateUnique } from '../../../hooks/useValidateUnique';
import {
  MapLayer,
  MapPlot,
  MapsFormData,
  MapsModel,
  MapScopeEnum,
} from '../../../models/maps.model';
import { IApiService } from '../../../services/api/IApiService';
import { sortByBeforeKey, withBeforeKeysFromOrder } from '../../../utils/layerOrder';
import { getFormLayersToDB } from '../../../utils/mapLayerUtils';

interface UseMapMainFormParams {
  initialData?: Partial<MapsFormData>;
  onChange?: (formData: MapsFormData) => void;
  onSubmit: SubmitHandler<MapsFormData>;
  isLoading: boolean;
  apiService: IApiService;
  t: TFunction;
}

interface UseMapMainFormReturn {
  control: Control<MapsFormData>;
  handleSubmit: UseFormHandleSubmit<MapsFormData>;
  getValues: UseFormGetValues<MapsFormData>;
  setValue: UseFormSetValue<MapsFormData>;
  trigger: UseFormTrigger<MapsFormData>;
  reset: UseFormReset<MapsFormData>;

  isSubmitting: boolean;
  dirtyFields: Partial<Readonly<FieldNamesMarkedBoolean<MapsFormData>>>;
  isDirty: boolean;
  isValid: boolean;

  validateName: (value: string) => Promise<string | boolean>;
  isValidating: boolean;
  isSubmitDisabled: boolean;
  handleFormSubmit: () => Promise<void>;

  ErrorUniqueSnackbar: React.ComponentType;

  isEditContext: boolean;
}

export function useMapMainForm({
  initialData,
  onChange,
  onSubmit,
  isLoading,
  apiService,
  t,
}: UseMapMainFormParams): UseMapMainFormReturn {
  const isEditContext = !!initialData?.id;

  const {
    control,
    handleSubmit,
    reset,
    watch,
    getValues,
    setValue,
    trigger,
    formState: { isSubmitting, dirtyFields, isValid },
  } = useForm<MapsFormData>({
    mode: 'all',
    defaultValues: {
      name: initialData?.name ?? '',
      description: initialData?.description ?? '',
      map_image: initialData?.map_image ?? '',
      scope: initialData?.scope ?? 'PRIVATE',
      style_url: initialData?.style_url ?? undefined,
      layers: initialData?.layers ?? [],
      plots: initialData?.plots ?? [],
      municipalities: initialData?.municipalities?.map((m) => getIdFromObjectOrString(m)) ?? [],
      restricted_read: initialData?.restricted_read ?? [],
      restricted_write: initialData?.restricted_write ?? [],
    },
  });

  const { validator, isValidating, ErrorUniqueSnackbar, currentErrorMessage } =
    useValidateUnique<MapsModel>({
      apiService,
      resourceName: 'maps',
      fieldName: 'name',
      initialValue: initialData?.name,
      isEditContext,
      serverErrorMessage: t('common.serverError'),
      connectionErrorMessage: t('common.fetchError'),
    });

  const baseValidateName = useMemo(
    () =>
      createUniqueNameValidator(
        validator,
        t('domains.maps.errors.nameExists'),
        () => currentErrorMessage,
      ),
    [validator, t, currentErrorMessage],
  );

  const validateName = useMemo(
    () =>
      async (value: string): Promise<string | boolean> => {
        return baseValidateName(value);
      },
    [baseValidateName],
  );

  useEffect(() => {
    const subscription = watch((value) => {
      if (onChange) {
        onChange(value as MapsFormData);
      }
    });
    return () => subscription.unsubscribe();
  }, [onChange, watch]);

  const prevInitialDataRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    const currentData = JSON.stringify(initialData);

    if (prevInitialDataRef.current === currentData) {
      return;
    }

    prevInitialDataRef.current = currentData;

    const ordered = sortByBeforeKey(initialData?.layers ?? []);
    const normalized = withBeforeKeysFromOrder(ordered);
    reset({
      name: initialData?.name ?? '',
      description: initialData?.description ?? '',
      map_image: initialData?.map_image ?? '',
      scope: initialData?.scope ?? 'PRIVATE',
      style_url: initialData?.style_url ?? '',
      layers: normalized,
      plots: initialData?.plots ?? [],
      municipalities: initialData?.municipalities?.map((m) => getIdFromObjectOrString(m)) ?? [],
      restricted_read: initialData?.restricted_read ?? [],
      restricted_write: initialData?.restricted_write ?? [],
    });
  }, [initialData]);

  const handleActualSubmit: SubmitHandler<MapsFormData> = async (formData) => {
    const rawLayers = (getValues('layers') ?? []).map(({ rhfId, ...rest }) => rest as MapLayer);
    const cleanLayers = getFormLayersToDB(rawLayers);

    const updatedFormData = {
      ...formData,
      layers: cleanLayers,
      plots: (getValues('plots') ?? []).map(({ rhfId, ...rest }) => rest as MapPlot),
      municipalities: getValues('municipalities'),
    };
    const { map_image: _image, ...payload } = updatedFormData;

    if (payload.scope !== MapScopeEnum.RESTRICTED) {
      delete payload.restricted_read;
      delete payload.restricted_write;
    }

    onSubmit(payload);
  };

  const actualIsSubmitting = isSubmitting || isLoading;
  const mainFields: Array<keyof MapsFormData> = ['name', 'description', 'map_image', 'style_url'];
  const isFormEmpty = mainFields.every((field) => {
    const value = getValues(field);
    return value === '' || value === undefined || (Array.isArray(value) && value.length === 0);
  });
  const isDirty = Object.keys(dirtyFields).length > 0;
  const isDisabledByEditState = isEditContext ? !isDirty : isFormEmpty;
  const isSubmitDisabled = actualIsSubmitting || isDisabledByEditState || isValidating || !isValid;

  return {
    control,
    handleSubmit,
    getValues,
    setValue,
    trigger,
    reset,
    isSubmitting: actualIsSubmitting,
    dirtyFields,
    isDirty,
    isValid,
    validateName,
    isValidating,
    isSubmitDisabled,
    handleFormSubmit: handleSubmit(handleActualSubmit),
    ErrorUniqueSnackbar,
    isEditContext,
  };
}

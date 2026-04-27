// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {
  Accordion,
  AccordionSummary,
  Box,
  SxProps,
  Theme,
  Typography,
  useTheme,
} from '@mui/material';
import React, { useContext, useEffect } from 'react';
import { Control, SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  accordionStyleSx,
  inputStyleSx,
  numberInputStyleSx,
} from '../../assets/styles/ComponentStyles';
import FormHeader from '../../components/Forms/FormHeader';
import { FormComponentRenderProps } from '../../components/Forms/FormManager';
import PVNumberField from '../../components/Forms/PVNumberField';
import PVTextField from '../../components/Forms/PVTextField';
import UnsavedChangesGuard from '../../components/Forms/UnsavedChangesGuard';
import isLessThan from '../../components/Forms/validations/isLessThan';
import { isValidNumber } from '../../components/Forms/validations/isValidNumber';
import usePairedValidation from '../../components/Forms/validations/usePairedValidation';
import { createUniqueNameValidator } from '../../components/Forms/validations/useUniqueNameValidator';
import { MAX_LENGTH_FIELDS } from '../../config/config.const';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { useValidateUnique } from '../../hooks/useValidateUnique';
import { MunicipalitiesModel } from '../../models/municipalities.model';
import { IApiService } from '../../services/api/IApiService';

export interface MunicipalitiesFormData {
  name: string;
  region: string;
  geographicalBoundary: {
    minLatitude: number;
    minLongitude: number;
    maxLatitude: number;
    maxLongitude: number;
  };
}

interface MunicipalitiesFormProps {
  readonly initialData?: Partial<MunicipalitiesFormData>;
  readonly onSubmit: SubmitHandler<MunicipalitiesFormData>;
  readonly onCancel: () => void;
  readonly isLoading: boolean;
  readonly onChange?: (formData: MunicipalitiesFormData) => void;
  readonly formTitle: string;
}

function MunicipalitiesForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
  formTitle,
}: MunicipalitiesFormProps): React.ReactElement {
  const { t } = useTranslation();
  const apiService: IApiService = useContext(ApiServiceContext)!;
  const theme = useTheme();
  const TRANSLATION_PREFIX = 'domains.municipalities';

  const isEditContext: boolean = !!initialData && 'name' in initialData;

  const { validator, isValidating, ErrorUniqueSnackbar, currentErrorMessage } =
    useValidateUnique<MunicipalitiesModel>({
      apiService,
      resourceName: 'municipalities',
      fieldName: 'name',
      initialValue: initialData?.name,
      isEditContext,
      serverErrorMessage: t('common.serverError'),
      connectionErrorMessage: t('common.fetchError'),
    });

  const {
    control,
    handleSubmit,
    reset,
    watch,
    getValues,
    trigger,
    formState: { isSubmitting, dirtyFields, isValid },
  } = useForm<MunicipalitiesFormData>({
    mode: 'all',
    defaultValues: {
      name: initialData?.name ?? '',
      region: initialData?.region ?? '',
      geographicalBoundary: {
        minLatitude: initialData?.geographicalBoundary?.minLatitude ?? 0,
        minLongitude: initialData?.geographicalBoundary?.minLongitude ?? 0,
        maxLatitude: initialData?.geographicalBoundary?.maxLatitude ?? 0,
        maxLongitude: initialData?.geographicalBoundary?.maxLongitude ?? 0,
      },
    },
  });

  useEffect(() => {
    const subscription = watch((value) => {
      if (onChange) {
        onChange(value as MunicipalitiesFormData);
      }
    });
    return () => subscription.unsubscribe();
  }, [onChange, watch]);

  useEffect(() => {
    reset({
      name: initialData?.name ?? '',
      region: initialData?.region ?? '',
      geographicalBoundary: {
        minLatitude: initialData?.geographicalBoundary?.minLatitude ?? undefined,
        minLongitude: initialData?.geographicalBoundary?.minLongitude ?? undefined,
        maxLatitude: initialData?.geographicalBoundary?.maxLatitude ?? undefined,
        maxLongitude: initialData?.geographicalBoundary?.maxLongitude ?? undefined,
      },
    });
  }, [initialData, reset]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean =
    actualIsSubmitting || isDisabledByEditState || isValidating || !isValid;

  const latErrorMsg = t('common.max_must_be_greater_than_min');
  const validationHooks = usePairedValidation({
    leftFieldName: 'geographicalBoundary.minLatitude',
    rightFieldName: 'geographicalBoundary.maxLatitude',
    comparisonFn: isLessThan,
    errorMessage: latErrorMsg,
    getValues,
  });
  const { validateLeft: validateMinLatitude, validateRight: validateMaxLatitude } = validationHooks;

  const longErrorMsg = t('common.max_must_be_greater_than_min');
  const longValidationHooks = usePairedValidation({
    leftFieldName: 'geographicalBoundary.minLongitude',
    rightFieldName: 'geographicalBoundary.maxLongitude',
    comparisonFn: isLessThan,
    errorMessage: longErrorMsg,
    getValues,
  });
  const { validateLeft: validateMinLong, validateRight: validateMaxLong } = longValidationHooks;

  const handleValidateBeforeSave = async (): Promise<boolean> => {
    const isValid = await trigger();
    return isValid;
  };

  const handleActualSubmit: SubmitHandler<MunicipalitiesFormData> = (data) => {
    const transformedData = {
      name: data.name,
      region: data.region,
      geographicalBoundary: {
        minLatitude: Number(data.geographicalBoundary.minLatitude),
        minLongitude: Number(data.geographicalBoundary.minLongitude),
        maxLatitude: Number(data.geographicalBoundary.maxLatitude),
        maxLongitude: Number(data.geographicalBoundary.maxLongitude),
      },
    };
    onSubmit(transformedData);
  };

  const handleFormSubmit: SubmitHandler<MunicipalitiesFormData> = (data) => {
    handleActualSubmit(data);
  };

  return (
    <Box component="form" data-testid="municipality-form">
      <ErrorUniqueSnackbar />
      <FormHeader
        formTitle={formTitle}
        onCancel={onCancel}
        onSave={handleSubmit(handleFormSubmit)}
        isLoading={actualIsSubmitting}
        isSubmitDisabled={isSubmitDisabled}
        onValidate={handleValidateBeforeSave}
      />

      <Accordion sx={accordionStyleSx} defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography sx={{ ...theme.typography.labelLarge }}>
            {t(`${TRANSLATION_PREFIX}.sections.municipalityInformation`)}
          </Typography>
        </AccordionSummary>

        <Box
          sx={{
            maxWidth: '402px',
            paddingLeft: '16px',
            paddingBottom: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <PVTextField
            name="name"
            control={control as Control<MunicipalitiesFormData>}
            label={t(`${TRANSLATION_PREFIX}.fields.name`) + ' *'}
            placeholder={t(`${TRANSLATION_PREFIX}.placeholders.name`)}
            validateSpecialCharacters
            rules={{
              required: t('common.required_field'),
              validate: createUniqueNameValidator(
                validator,
                t(`${TRANSLATION_PREFIX}.errors.nameExists`),
                () => currentErrorMessage,
              ),
              maxLength: {
                value: MAX_LENGTH_FIELDS.MEDIUM,
                message: t('common.max_length_field', { value: MAX_LENGTH_FIELDS.MEDIUM }),
              },
            }}
            muiProps={{
              InputProps: {
                sx: inputStyleSx,
                inputProps: { maxLength: MAX_LENGTH_FIELDS.MEDIUM + 1 },
              },
            }}
          />
          <PVTextField
            name="region"
            control={control as Control<MunicipalitiesFormData>}
            label={t(`${TRANSLATION_PREFIX}.fields.region`) + ' *'}
            placeholder={t(`${TRANSLATION_PREFIX}.placeholders.region`)}
            validateSpecialCharacters
            rules={{
              required: t('common.required_field'),
              maxLength: {
                value: MAX_LENGTH_FIELDS.MEDIUM,
                message: t('common.max_length_field', { value: MAX_LENGTH_FIELDS.MEDIUM }),
              },
            }}
            muiProps={{
              InputProps: {
                sx: inputStyleSx,
                inputProps: { maxLength: MAX_LENGTH_FIELDS.MEDIUM + 1 },
              },
            }}
          />
        </Box>
      </Accordion>

      <Accordion sx={accordionStyleSx} defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography sx={{ ...theme.typography.labelLarge }}>
            {t(`${TRANSLATION_PREFIX}.sections.geographicalBoundary`)}
          </Typography>
        </AccordionSummary>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, paddingLeft: '16px' }}>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVNumberField
              name="geographicalBoundary.minLatitude"
              control={control as Control<MunicipalitiesFormData>}
              label={t(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`) + ' *'}
              placeholder={t(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`)}
              rules={{
                required: t('common.required_field'),
                min: { value: -90, message: t('common.invalid') },
                max: { value: 90, message: t('common.invalid') },
                validate: {
                  paired: validateMinLatitude,
                  valid: (value) => isValidNumber(value, 6, true) || t('common.invalid'),
                },
              }}
              muiProps={{
                InputProps: {
                  sx: { ...inputStyleSx, ...numberInputStyleSx } as SxProps<Theme>,
                },
                sx: {
                  marginBottom: '16px',
                  '& .MuiFormHelperText-root': { backgroundColor: 'transparent' },
                },
              }}
              onChange={() => trigger('geographicalBoundary.maxLatitude')}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVNumberField
              name="geographicalBoundary.maxLatitude"
              control={control as Control<MunicipalitiesFormData>}
              label={t(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`) + ' *'}
              placeholder={t(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`)}
              rules={{
                required: t('common.required_field'),
                min: { value: -90, message: t('common.invalid') },
                max: { value: 90, message: t('common.invalid') },
                validate: {
                  paired: validateMaxLatitude,
                  valid: (value) => isValidNumber(value, 6, true) || t('common.invalid'),
                },
              }}
              muiProps={{
                InputProps: {
                  sx: { ...inputStyleSx, ...numberInputStyleSx } as SxProps<Theme>,
                },
                sx: {
                  marginBottom: '16px',
                  '& .MuiFormHelperText-root': { backgroundColor: 'transparent' },
                },
              }}
              onChange={() => trigger('geographicalBoundary.minLatitude')}
            />
          </Box>
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, paddingLeft: '16px' }}>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVNumberField
              name="geographicalBoundary.minLongitude"
              control={control as Control<MunicipalitiesFormData>}
              label={t(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`) + ' *'}
              placeholder={t(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`)}
              rules={{
                required: t('common.required_field'),
                min: { value: -180, message: t('common.invalid') },
                max: { value: 180, message: t('common.invalid') },
                validate: {
                  paired: validateMinLong,
                  valid: (value) => isValidNumber(value, 6, true) || t('common.invalid'),
                },
              }}
              muiProps={{
                InputProps: {
                  sx: { ...inputStyleSx, ...numberInputStyleSx } as SxProps<Theme>,
                },
                sx: {
                  marginBottom: '16px',
                  '& .MuiFormHelperText-root': { backgroundColor: 'transparent' },
                },
              }}
              onChange={() => trigger('geographicalBoundary.maxLongitude')}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVNumberField
              name="geographicalBoundary.maxLongitude"
              control={control as Control<MunicipalitiesFormData>}
              label={t(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`) + ' *'}
              placeholder={t(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`)}
              rules={{
                required: t('common.required_field'),
                min: { value: -180, message: t('common.invalid') },
                max: { value: 180, message: t('common.invalid') },
                validate: {
                  paired: validateMaxLong,
                  valid: (value) => isValidNumber(value, 6, true) || t('common.invalid'),
                },
              }}
              muiProps={{
                InputProps: {
                  sx: { ...inputStyleSx, ...numberInputStyleSx } as SxProps<Theme>,
                },
                sx: { '& .MuiFormHelperText-root': { backgroundColor: 'transparent' } },
              }}
              onChange={() => trigger('geographicalBoundary.minLongitude')}
            />
          </Box>
        </Box>
      </Accordion>
      <UnsavedChangesGuard isDirty={Object.keys(dirtyFields).length > 0} />
    </Box>
  );
}

MunicipalitiesForm.defaultProps = {
  initialData: {
    name: '',
    region: '',
    geographicalBoundary: { minLatitude: 0, minLongitude: 0, maxLatitude: 0, maxLongitude: 0 },
  },
  onChange: () => {},
};

export function MunicipalitiesFormAdapter({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
  formTitle,
}: Readonly<FormComponentRenderProps<MunicipalitiesFormData>>): React.ReactElement {
  return (
    <MunicipalitiesForm
      initialData={initialData}
      onSubmit={onSubmit}
      onCancel={onCancel}
      isLoading={isLoading}
      onChange={onChange}
      formTitle={formTitle}
    />
  );
}

export default MunicipalitiesForm;

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 *   Pablo Bruixola
 */
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, Typography, useTheme } from '@mui/material';
import React, { useContext, useEffect } from 'react';
import { Control, SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { accordionStyleSx, inputStyleSx } from '../../assets/styles/ComponentStyles';
import FormHeader from '../../components/Forms/FormHeader';
import { FormComponentRenderProps } from '../../components/Forms/FormManager';
import PVNumberField from '../../components/Forms/PVNumberField';
import PVSelect from '../../components/Forms/PVSelect';
import PVTextField from '../../components/Forms/PVTextField';
import UnsavedChangesGuard from '../../components/Forms/UnsavedChangesGuard';
import { getIdFromObjectOrString } from '../../components/Forms/utils/formUtils';
import { createUniqueNameValidator } from '../../components/Forms/validations/useUniqueNameValidator';
import PVDataSelect from '../../components/PVDataSelect/PVDataSelect';
import { MAX_LENGTH_FIELDS } from '../../config/config.const';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { useAppConfigContext } from '../../context/AppConfigContext';
import { useValidateUnique } from '../../hooks/useValidateUnique';
import { DataLayerModel, DataLayersFormData } from '../../models/dataLayers.model';
import { IApiService } from '../../services/api/IApiService';

interface DataLayersFormProps {
  readonly initialData?: Partial<DataLayersFormData>;
  readonly onSubmit: SubmitHandler<DataLayersFormData>;
  readonly onCancel: () => void;
  readonly isLoading: boolean;
  readonly onChange?: (formData: DataLayersFormData) => void;
  readonly formTitle: string;
}

function generateSecureApiKey(): string {
  const randomBytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(randomBytes);
  return Array.from(randomBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function DataLayersForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
  formTitle,
}: DataLayersFormProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.dataLayers';
  const apiService: IApiService = useContext(ApiServiceContext)!;
  const { config: appConfig } = useAppConfigContext();
  const theme = useTheme();
  const isEditContext: boolean = !!initialData && 'name' in initialData;
  const dataLayerId = initialData?.id;

  const { validator, isValidating, ErrorUniqueSnackbar, currentErrorMessage } =
    useValidateUnique<DataLayerModel>({
      apiService,
      resourceName: 'dataLayers',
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
    trigger,
    setValue,
    getValues,
    formState: { isSubmitting, dirtyFields, isValid },
  } = useForm<DataLayersFormData>({
    mode: 'all',
    defaultValues: {
      name: initialData?.name ?? '',
      dataSource: getIdFromObjectOrString(initialData?.dataSource),
      type: initialData?.type ?? 'BASE',
      configuration: {
        ...initialData?.configuration,
        ...(initialData?.type === 'SCHEDULED' && {
          scheduled_interval: initialData?.configuration?.scheduled_interval ?? '',
        }),
        ...(initialData?.type === 'REAL_TIME' && {
          api_key: initialData?.configuration?.api_key ?? '',
        }),
      },
    },
  });

  const dataLayerType = watch('type');

  useEffect(() => {
    const subscription = watch((value) => {
      if (onChange) {
        onChange(value as DataLayersFormData);
      }
    });
    return () => subscription.unsubscribe();
  }, [onChange, watch]);

  useEffect(() => {
    reset({
      name: initialData?.name ?? '',
      dataSource: getIdFromObjectOrString(initialData?.dataSource),
      type: initialData?.type ?? 'BASE',
      configuration: {
        ...initialData?.configuration,
        ...(initialData?.type === 'SCHEDULED' && {
          scheduled_interval: initialData?.configuration?.scheduled_interval ?? '',
        }),
        ...(initialData?.type === 'REAL_TIME' && {
          api_key: initialData?.configuration?.api_key ?? '',
        }),
      },
    });
  }, [initialData, reset]);

  useEffect(() => {
    if (dataLayerType === 'REAL_TIME') {
      if (!initialData?.configuration?.api_key) {
        const newApiKey = generateSecureApiKey();
        setValue('configuration.api_key', newApiKey, { shouldDirty: true });
      }
    }
  }, [dataLayerType, initialData, setValue]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean =
    actualIsSubmitting || isDisabledByEditState || isValidating || !isValid;

  const handleActualSubmit: SubmitHandler<DataLayersFormData> = (data) => {
    onSubmit(data);
  };

  const handleFormSubmit: SubmitHandler<DataLayersFormData> = (data) => {
    const dataToSubmit = { ...data };
    dataToSubmit.configuration = {};

    const currentScheduledInterval = getValues('configuration.scheduled_interval');
    const currentApiKey = getValues('configuration.api_key');

    if (dataLayerType === 'SCHEDULED' && currentScheduledInterval) {
      dataToSubmit.configuration.scheduled_interval = currentScheduledInterval;
    } else if (dataLayerType === 'REAL_TIME' && currentApiKey) {
      dataToSubmit.configuration.api_key = currentApiKey;
    }

    handleActualSubmit(dataToSubmit);
  };

  const handleValidateBeforeSave = async (): Promise<boolean> => {
    const isValid = await trigger();
    return isValid;
  };

  return (
    <Box component="form" data-testid="data-layer-form">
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
            {t(`${TRANSLATION_PREFIX}.sections.dataLayerInformation`)}
          </Typography>
        </AccordionSummary>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 2,
            padding: '0px 16px 16px 16px',
          }}
        >
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVTextField
              name="name"
              control={control as Control<DataLayersFormData>}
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
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVSelect
              name="type"
              control={control as Control<DataLayersFormData>}
              label={t(`${TRANSLATION_PREFIX}.fields.type`) + ' *'}
              options={[
                { label: t(`${TRANSLATION_PREFIX}.dataLayerTypes.BASE`), value: 'BASE' },
                { label: t(`${TRANSLATION_PREFIX}.dataLayerTypes.STATIC`), value: 'STATIC' },
                { label: t(`${TRANSLATION_PREFIX}.dataLayerTypes.SCHEDULED`), value: 'SCHEDULED' },
                { label: t(`${TRANSLATION_PREFIX}.dataLayerTypes.REAL_TIME`), value: 'REAL_TIME' },
              ]}
              rules={{ required: t('common.required_field') }}
              textFieldProps={{
                fullWidth: true,
                InputProps: { sx: inputStyleSx },
                placeholder: t(`${TRANSLATION_PREFIX}.placeholders.type`),
              }}
            />
          </Box>
        </Box>
      </Accordion>
      <Accordion sx={accordionStyleSx} defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography sx={{ ...theme.typography.labelLarge }}>
            {t(`${TRANSLATION_PREFIX}.sections.dataSourceInformation`)}
          </Typography>
        </AccordionSummary>
        <Box sx={{ maxWidth: '402px', paddingLeft: '16px', paddingBottom: '16px' }}>
          <PVDataSelect
            name="dataSource"
            control={control as Control<DataLayersFormData>}
            label={t(`${TRANSLATION_PREFIX}.fields.dataSource`) + ' *'}
            placeholder={t(`${TRANSLATION_PREFIX}.placeholders.dataSource`)}
            DOMAIN="dataSources"
            width="100%"
            rules={{
              required: t('common.required_field'),
            }}
            multiple={false}
          />
        </Box>
      </Accordion>
      {(dataLayerType === 'SCHEDULED' || dataLayerType === 'REAL_TIME') && (
        <Accordion sx={accordionStyleSx} defaultExpanded>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography sx={{ ...theme.typography.labelLarge }}>
              {t(`${TRANSLATION_PREFIX}.sections.configurationInformation`)}
            </Typography>
          </AccordionSummary>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 2,
              padding: '0px 16px 16px 16px',
            }}
          >
            {dataLayerType === 'SCHEDULED' && (
              <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
                <PVNumberField
                  name="configuration.scheduled_interval"
                  control={control as Control<DataLayersFormData>}
                  label={t(`${TRANSLATION_PREFIX}.fields.scheduledInterval`) + ' *'}
                  placeholder={t(`${TRANSLATION_PREFIX}.fields.scheduledInterval`)}
                  rules={{
                    required: t('common.required_field'),
                    validate: {
                      positive: (value) => {
                        const num = Number(value);
                        return (
                          (Number.isFinite(num) && num >= 1) || t('common.positive_number_required')
                        );
                      },
                      integer: (value) => {
                        const num = Number(value);
                        return (
                          (Number.isFinite(num) && Number.isInteger(num)) ||
                          t('common.only_integers')
                        );
                      },
                    },
                  }}
                  muiProps={{
                    InputProps: {
                      sx: inputStyleSx,
                    },
                  }}
                />
              </Box>
            )}
            {dataLayerType === 'REAL_TIME' && (
              <Box sx={{ flex: '1 1 100%' }}>
                {!dataLayerId && (
                  <Typography sx={{ fontWeight: 'bold' }}>
                    {t(`${TRANSLATION_PREFIX}.saveToGenerateUrl`)}
                  </Typography>
                )}
                {dataLayerId && appConfig?.apiBaseUrl && (
                  <Typography>
                    {t(`${TRANSLATION_PREFIX}.systemUpdateTrigger`)}{' '}
                    <Typography component="span" sx={{ userSelect: 'all', fontWeight: 'bold' }}>
                      {`${appConfig.apiBaseUrl}/notifications/${dataLayerId}/${watch('configuration.api_key')}`}
                    </Typography>
                  </Typography>
                )}
              </Box>
            )}
          </Box>
        </Accordion>
      )}
      <UnsavedChangesGuard isDirty={Object.keys(dirtyFields).length > 0} />
    </Box>
  );
}

DataLayersForm.defaultProps = {
  initialData: {
    name: '',
    dataSource: '',
    scope: {
      type: 'UNIVERSAL',
      municipality: '',
    },
    type: 'BASE',
    configuration: {},
  },
  onChange: () => {},
};

export function DataLayersFormAdapter({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
  formTitle,
}: Readonly<FormComponentRenderProps<DataLayersFormData>>): React.ReactElement {
  return (
    <DataLayersForm
      initialData={initialData}
      onSubmit={onSubmit}
      onCancel={onCancel}
      isLoading={isLoading}
      onChange={onChange}
      formTitle={formTitle}
    />
  );
}

export default DataLayersForm;

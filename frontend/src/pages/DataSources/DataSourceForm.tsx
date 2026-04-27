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
import { Accordion, AccordionSummary, Box, Typography, useTheme } from '@mui/material';
import React, { useContext, useEffect } from 'react';
import { Control, SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { accordionStyleSx, inputStyleSx } from '../../assets/styles/ComponentStyles';
import FormHeader from '../../components/Forms/FormHeader';
import { FormComponentRenderProps } from '../../components/Forms/FormManager';
import KeyValueArrayField from '../../components/Forms/KeyValueArrayField';
import PVPasswordField from '../../components/Forms/PVPasswordField';
import PVSelect from '../../components/Forms/PVSelect';
import PVTextField from '../../components/Forms/PVTextField';
import UnsavedChangesGuard from '../../components/Forms/UnsavedChangesGuard';
import { createUniqueNameValidator } from '../../components/Forms/validations/useUniqueNameValidator';
import { MAX_LENGTH_FIELDS, SecurityType, SourceType } from '../../config/config.const';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { useValidateUnique } from '../../hooks/useValidateUnique';
import { IApiService } from '../../services/api/IApiService';

export interface DataSourceFormData {
  name: string;
  sourceConfiguration: {
    type: SourceType;
    url: string;
    headers?: { key: string; value: string }[];
  };
  securityConfiguration: {
    type: SecurityType;
    authServer?: string;
    clientId?: string;
    clientSecret?: string;
    headers?: { key: string; value: string }[];
  };
  attribution?: string;
}

interface DataSourceFormProps {
  readonly initialData?: Partial<DataSourceFormData>;
  readonly onSubmit: SubmitHandler<DataSourceFormData>;
  readonly onCancel: () => void;
  readonly isLoading: boolean;
  readonly onChange?: (formData: DataSourceFormData) => void;
  readonly formTitle: string;
}

function DataSourceForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
  formTitle,
}: DataSourceFormProps): React.ReactElement {
  const { t } = useTranslation();
  const apiService: IApiService = useContext(ApiServiceContext)!;
  const theme = useTheme();
  const DATA_SOURCES_PREFIX = 'domains.dataSources';
  const isEditContext: boolean = !!initialData && 'name' in initialData;
  const initialSecurityTypeWasOAuth =
    isEditContext && initialData?.securityConfiguration?.type === SecurityType.EXTERNAL_OAUTH2;

  const SOURCE_TYPE_OPTIONS = Object.entries(SourceType).map(([, value]) => ({
    label: t(`${DATA_SOURCES_PREFIX}.sourceType.${value}`),
    value,
  }));

  const SECURITY_TYPE_OPTIONS = Object.entries(SecurityType).map(([, value]) => ({
    label: t(`${DATA_SOURCES_PREFIX}.securityType.${value}`),
    value,
  }));

  const { validator, isValidating, ErrorUniqueSnackbar, currentErrorMessage } = useValidateUnique({
    apiService,
    resourceName: 'dataSources',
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
    setValue,
    trigger,
    formState: { isSubmitting, dirtyFields, isValid },
  } = useForm<DataSourceFormData>({
    mode: 'all',
    defaultValues: {
      name: initialData?.name ?? '',
      sourceConfiguration: {
        type: initialData?.sourceConfiguration?.type,
        url: initialData?.sourceConfiguration?.url ?? '',
        headers: initialData?.sourceConfiguration?.headers ?? [],
      },
      securityConfiguration: {
        type: initialData?.securityConfiguration?.type,
        authServer: initialData?.securityConfiguration?.authServer,
        clientId: initialData?.securityConfiguration?.clientId,
        headers: initialData?.securityConfiguration?.headers ?? [],
      },
      attribution: initialData?.attribution ?? '',
    },
  });

  const securityType = watch('securityConfiguration.type');

  useEffect(() => {
    if (securityType !== SecurityType.EXTERNAL_OAUTH2) {
      setValue('securityConfiguration.authServer', undefined);
      setValue('securityConfiguration.clientId', undefined);
      setValue('securityConfiguration.clientSecret', undefined);
    }
    if (securityType === SecurityType.OTHER) {
      setValue('securityConfiguration.headers', []);
    }
  }, [securityType, setValue]);

  useEffect(() => {
    const subscription = watch((value) => {
      if (onChange) {
        onChange(value as DataSourceFormData);
      }
    });
    return () => subscription.unsubscribe();
  }, [onChange, watch]);

  useEffect(() => {
    reset({
      name: initialData?.name ?? '',
      sourceConfiguration: {
        type: initialData?.sourceConfiguration?.type,
        url: initialData?.sourceConfiguration?.url ?? '',
        headers: initialData?.sourceConfiguration?.headers ?? [],
      },
      securityConfiguration: {
        type: initialData?.securityConfiguration?.type,
        authServer: initialData?.securityConfiguration?.authServer,
        clientId: initialData?.securityConfiguration?.clientId,
        headers: initialData?.securityConfiguration?.headers ?? [],
      },
      attribution: initialData?.attribution ?? '',
    });
  }, [initialData, reset]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean =
    actualIsSubmitting || isDisabledByEditState || isValidating || !isValid;

  const handleFormSubmit: SubmitHandler<DataSourceFormData> = (data) => {
    const securityConfiguration: DataSourceFormData['securityConfiguration'] = {
      type: data.securityConfiguration.type,
    };

    if (data.securityConfiguration.type === SecurityType.EXTERNAL_OAUTH2) {
      securityConfiguration.authServer = data.securityConfiguration.authServer;
      securityConfiguration.clientId = data.securityConfiguration.clientId;
      if (data.securityConfiguration.clientSecret) {
        securityConfiguration.clientSecret = data.securityConfiguration.clientSecret;
      }
    }

    if (data.securityConfiguration.type !== SecurityType.OTHER) {
      securityConfiguration.headers = data.securityConfiguration.headers;
    }

    const transformedData = {
      name: data.name,
      sourceConfiguration: {
        type: data.sourceConfiguration.type,
        url: data.sourceConfiguration.url,
        headers: data.sourceConfiguration.headers,
      },
      securityConfiguration,
      attribution: data.attribution,
    };
    onSubmit(transformedData);
  };

  const handleValidateBeforeSave = async (): Promise<boolean> => {
    const isValid = await trigger();
    return isValid;
  };

  const accordionContentStyles = {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '16px',
    paddingLeft: '16px',
    paddingRight: '16px',
    paddingBottom: '16px',
  };

  return (
    <Box component="form" data-testid="data-source-form">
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
            {t(`${DATA_SOURCES_PREFIX}.sections.dataSourceInformation`)}
          </Typography>
        </AccordionSummary>

        <Box
          sx={{
            width: '50%',
            paddingLeft: { xs: '8px', sm: '16px' },
            paddingRight: { xs: '8px', sm: '16px' },
            marginBottom: '16px',
          }}
        >
          <PVTextField
            name="name"
            control={control as Control<DataSourceFormData>}
            label={t(`${DATA_SOURCES_PREFIX}.fields.name`) + ' *'}
            placeholder={t(`${DATA_SOURCES_PREFIX}.placeholders.name`)}
            validateSpecialCharacters
            rules={{
              required: t('common.required_field'),
              validate: createUniqueNameValidator(
                validator,
                t(`${DATA_SOURCES_PREFIX}.errors.nameExists`),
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
      </Accordion>
      <Accordion sx={accordionStyleSx} defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography sx={{ ...theme.typography.labelLarge }}>
            {t(`${DATA_SOURCES_PREFIX}.sections.sourceConfiguration`)}
          </Typography>
        </AccordionSummary>
        <Box sx={{ paddingRight: '16px', paddingLeft: '16px' }}>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'row',
              gap: 2,
            }}
          >
            <Box sx={{ width: '50%' }}>
              <PVSelect
                name="sourceConfiguration.type"
                control={control}
                label={t(`${DATA_SOURCES_PREFIX}.fields.sourceConfiguration.type`) + ' *'}
                options={SOURCE_TYPE_OPTIONS}
                rules={{ required: t('common.required_field') }}
                textFieldProps={{
                  fullWidth: true,
                  InputProps: { sx: inputStyleSx },
                  placeholder: t(`${DATA_SOURCES_PREFIX}.placeholders.sourceConfiguration.type`),
                }}
              />
            </Box>
            <Box sx={{ width: '50%' }}>
              <PVTextField
                name="sourceConfiguration.url"
                control={control as Control<DataSourceFormData>}
                label={t(`${DATA_SOURCES_PREFIX}.fields.sourceConfiguration.url`) + ' *'}
                placeholder={t(`${DATA_SOURCES_PREFIX}.placeholders.sourceConfiguration.url`)}
                rules={{
                  required: t('common.required_field'),
                  pattern: {
                    value: /^(https?:\/\/)[^\s/$.?#].[^\s]*$/i,
                    message: t('common.invalidUrl'),
                  },
                }}
                muiProps={{
                  InputProps: { sx: inputStyleSx },
                }}
              />
            </Box>
          </Box>

          <Box sx={{ width: 'calc(50% - 8px)', paddingTop: '16px' }}>
            <PVTextField
              name="attribution"
              control={control as Control<DataSourceFormData>}
              label={t(`${DATA_SOURCES_PREFIX}.fields.attribution`)}
              placeholder={t(`${DATA_SOURCES_PREFIX}.fields.attribution`)}
              rules={{
                maxLength: {
                  value: MAX_LENGTH_FIELDS.LONG,
                  message: t('common.max_length_field', { value: MAX_LENGTH_FIELDS.LONG }),
                },
              }}
              muiProps={{
                InputProps: {
                  sx: inputStyleSx,
                  inputProps: { maxLength: MAX_LENGTH_FIELDS.LONG + 1 },
                },
              }}
            />
          </Box>
          <Box sx={{ paddingBottom: '16px' }}>
            <KeyValueArrayField
              name="sourceConfiguration.headers"
              control={control as Control<DataSourceFormData>}
              label={t(`${DATA_SOURCES_PREFIX}.fields.sourceConfiguration.headers`)}
            />
          </Box>
        </Box>
      </Accordion>
      <Accordion sx={accordionStyleSx} defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography sx={{ ...theme.typography.labelLarge }}>
            {t(`${DATA_SOURCES_PREFIX}.sections.securityConfiguration`)}
          </Typography>
        </AccordionSummary>
        <Box sx={accordionContentStyles}>
          <Box sx={{ flex: '1 1 48%', maxWidth: '619px' }}>
            <PVSelect
              name="securityConfiguration.type"
              control={control}
              label={t(`${DATA_SOURCES_PREFIX}.fields.securityConfiguration.type`) + ' *'}
              options={SECURITY_TYPE_OPTIONS}
              rules={{ required: t('common.required_field') }}
              textFieldProps={{
                fullWidth: true,
                InputProps: { sx: inputStyleSx },
                placeholder: t(`${DATA_SOURCES_PREFIX}.placeholders.securityConfiguration.type`),
              }}
            />
          </Box>
          {securityType === SecurityType.EXTERNAL_OAUTH2 && (
            <>
              <Box sx={{ flex: '1 1 100%' }}>
                <PVTextField
                  name="securityConfiguration.authServer"
                  control={control as Control<DataSourceFormData>}
                  label={t(`${DATA_SOURCES_PREFIX}.fields.securityConfiguration.authServer`) + ' *'}
                  placeholder={t(`${DATA_SOURCES_PREFIX}.fields.securityConfiguration.authServer`)}
                  rules={{
                    required: t('common.required_field'),
                    pattern: {
                      value: /^(https?:\/\/)[^\s/$.?#].[^\s]*$/i,
                      message: t('common.invalidUrl'),
                    },
                  }}
                  muiProps={{
                    InputProps: { sx: inputStyleSx },
                  }}
                />
              </Box>
              <Box sx={{ flex: '1 1 48%', maxWidth: '619px' }}>
                <PVTextField
                  name="securityConfiguration.clientId"
                  control={control as Control<DataSourceFormData>}
                  label={t(`${DATA_SOURCES_PREFIX}.fields.securityConfiguration.clientId`) + ' *'}
                  placeholder={t(`${DATA_SOURCES_PREFIX}.fields.securityConfiguration.clientId`)}
                  rules={{ required: t('common.required_field') }}
                  muiProps={{
                    InputProps: { sx: inputStyleSx },
                  }}
                />
              </Box>
              <Box sx={{ flex: '1 1 48%', maxWidth: '619px' }}>
                <PVPasswordField
                  name="securityConfiguration.clientSecret"
                  control={control as Control<DataSourceFormData>}
                  label={
                    t(`${DATA_SOURCES_PREFIX}.fields.securityConfiguration.clientSecret`) +
                    (initialSecurityTypeWasOAuth ? '' : ' *')
                  }
                  placeholder={
                    initialSecurityTypeWasOAuth
                      ? '***'
                      : t(`${DATA_SOURCES_PREFIX}.fields.securityConfiguration.clientSecret`)
                  }
                  rules={
                    initialSecurityTypeWasOAuth ? {} : { required: t('common.required_field') }
                  }
                  muiProps={{
                    sx: inputStyleSx,
                  }}
                />
              </Box>
            </>
          )}
        </Box>
        {securityType !== SecurityType.OTHER && (
          <Box sx={{ paddingLeft: '16px', paddingRight: '16px', paddingBottom: '16px' }}>
            <KeyValueArrayField
              name="securityConfiguration.headers"
              control={control as Control<DataSourceFormData>}
              label={t(`${DATA_SOURCES_PREFIX}.fields.securityConfiguration.headers`)}
            />
          </Box>
        )}
      </Accordion>
      <UnsavedChangesGuard isDirty={Object.keys(dirtyFields).length > 0} />
    </Box>
  );
}

DataSourceForm.defaultProps = {
  initialData: {
    name: '',
    sourceConfiguration: { type: '', url: '', headers: [] },
    securityConfiguration: {
      type: '' as SecurityType,
      headers: [],
    },
    attribution: '',
  },
  onChange: () => {},
};

export function DataSourceFormAdapter({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
  formTitle,
}: Readonly<FormComponentRenderProps<DataSourceFormData>>): React.ReactElement {
  return (
    <DataSourceForm
      initialData={initialData}
      onSubmit={onSubmit}
      onCancel={onCancel}
      isLoading={isLoading}
      onChange={onChange}
      formTitle={formTitle}
    />
  );
}

export default DataSourceForm;

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, Typography } from '@mui/material';
import React, { useEffect, useContext } from 'react';
import { Control, SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import PVTextField from '../../components/Forms/PVTextField';
import FormButtons from '../../components/Forms/FormButtons';
import { FormComponentRenderProps } from '../../components/Forms/FormManager';
import PVSelect from '../../components/Forms/PVSelect';
import { SecurityType, SourceType } from '../../config/config.const';
import { IApiService } from '../../services/api/IApiService';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { useValidateUnique } from '../../hooks/useValidateUnique';

export interface DataSourceFormData {
  name: string;
  sourceConfiguration: {
    type: SourceType;
    url: string;
  };
  securityConfiguration: {
    type: SecurityType;
    authServer: string;
    clientId: string;
    clientSecret: string;
  };
}

interface DataSourceFormProps {
  initialData?: Partial<DataSourceFormData>;
  onSubmit: SubmitHandler<DataSourceFormData>;
  onCancel: () => void;
  isLoading: boolean;
  onChange?: (formData: DataSourceFormData) => void;
}

const SOURCE_TYPE_OPTIONS = Object.entries(SourceType).map(([, value]) => ({
  label: value.replace(/_/g, ' '),
  value,
}));

const SECURITY_TYPE_OPTIONS = Object.entries(SecurityType).map(([, value]) => ({
  label: value.replace(/_/g, ' '),
  value,
}));

function DataSourceForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
}: DataSourceFormProps): React.ReactElement {
  const { t } = useTranslation();
  const apiService: IApiService = useContext(ApiServiceContext)!;

  const DATA_SOURCES_PREFIX = 'domains.dataSources';

  const isEditContext: boolean = !!initialData && 'name' in initialData;

  const { validator, isValidating } = useValidateUnique({
    apiService,
    resourceName: 'dataSources',
    fieldName: 'name',
    initialValue: initialData?.name,
    isEditContext,
  });

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting, dirtyFields },
  } = useForm<DataSourceFormData>({
    mode: 'onBlur',
    defaultValues: {
      name: initialData?.name || '',
      sourceConfiguration: {
        type: initialData?.sourceConfiguration?.type,
        url: initialData?.sourceConfiguration?.url || '',
      },
      securityConfiguration: {
        type: initialData?.securityConfiguration?.type,
        authServer: initialData?.securityConfiguration?.authServer || '',
        clientId: initialData?.securityConfiguration?.clientId || '',
        clientSecret: initialData?.securityConfiguration?.clientSecret || '',
      },
    },
  });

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
      name: initialData?.name || '',
      sourceConfiguration: {
        type: initialData?.sourceConfiguration?.type,
        url: initialData?.sourceConfiguration?.url || '',
      },
      securityConfiguration: {
        type: initialData?.securityConfiguration?.type,
        authServer: initialData?.securityConfiguration?.authServer || '',
        clientId: initialData?.securityConfiguration?.clientId || '',
        clientSecret: initialData?.securityConfiguration?.clientSecret || '',
      },
    });
  }, [initialData, reset]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = isEditContext && !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState || isValidating;

  const handleFormSubmit: SubmitHandler<DataSourceFormData> = (data) => {
    const transformedData = {
      name: data.name,
      sourceConfiguration: {
        type: data.sourceConfiguration.type,
        url: data.sourceConfiguration.url,
      },
      securityConfiguration: {
        type: data.securityConfiguration.type,
        authServer: data.securityConfiguration.authServer,
        clientId: data.securityConfiguration.clientId,
        clientSecret: data.securityConfiguration.clientSecret,
      },
    };
    onSubmit(transformedData);
  };

  const inputStyles = {
    height: '44px',
    padding: '0 14px',
    backgroundColor: 'white',

    '& .MuiInputBase-input': {
      padding: '0',
      lineHeight: '44px',
      backgroundColor: 'white',
    },
  };

  const accordionStyles = {
    backgroundColor: '#F6F8FA',
    marginBottom: 2,
    borderRadius: '8px',
    overflow: 'hidden',
    boxShadow: 0,
  };

  return (
    <Box component="form" onSubmit={handleSubmit(handleFormSubmit)} data-testid="data-source-form">
      <Accordion sx={accordionStyles} defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>{t(`${DATA_SOURCES_PREFIX}.sections.dataSourceInformation`)}</Typography>
        </AccordionSummary>

        <Box sx={{ maxWidth: '402px', paddingLeft: '16px' }}>
          <PVTextField
            name="name"
            control={control as Control<DataSourceFormData>}
            label={t(`${DATA_SOURCES_PREFIX}.fields.name`)}
            rules={{
              required: t('common.required_field'),
              validate: async (value) => {
                try {
                  const isUnique = await validator(value);
                  return isUnique || t(`${DATA_SOURCES_PREFIX}.errors.nameExists`);
                } catch (error) {
                  return t('common.apiError');
                }
              },
            }}
            muiProps={{
              InputProps: { sx: inputStyles },
            }}
          />
        </Box>
      </Accordion>

      <Accordion sx={accordionStyles} defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>{t(`${DATA_SOURCES_PREFIX}.sections.sourceConfiguration`)}</Typography>
        </AccordionSummary>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, paddingLeft: '16px' }}>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVSelect
              name="sourceConfiguration.type"
              control={control}
              label={t(`${DATA_SOURCES_PREFIX}.fields.sourceConfiguration.type`)}
              options={SOURCE_TYPE_OPTIONS}
              rules={{ required: t('common.required_field') }}
              textFieldProps={{
                fullWidth: true,
                InputProps: { sx: inputStyles },
                placeholder: t(`${DATA_SOURCES_PREFIX}.placeholders.sourceConfiguration.type`),
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVTextField
              name="sourceConfiguration.url"
              control={control as Control<DataSourceFormData>}
              label={t(`${DATA_SOURCES_PREFIX}.fields.sourceConfiguration.url`)}
              rules={{
                required: t('common.required_field'),
                pattern: {
                  value: /^(https?:\/\/)[^\s/$.?#].[^\s]*$/i,
                  message: t('common.invalidUrl'),
                },
              }}
              muiProps={{
                InputProps: { sx: inputStyles },
              }}
            />
          </Box>
        </Box>
      </Accordion>

      <Accordion sx={accordionStyles} defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>{t(`${DATA_SOURCES_PREFIX}.sections.securityConfiguration`)}</Typography>
        </AccordionSummary>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, paddingLeft: '16px' }}>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVSelect
              name="securityConfiguration.type"
              control={control}
              label={t(`${DATA_SOURCES_PREFIX}.fields.securityConfiguration.type`)}
              options={SECURITY_TYPE_OPTIONS}
              rules={{ required: t('common.required_field') }}
              textFieldProps={{
                fullWidth: true,
                InputProps: { sx: inputStyles },
                placeholder: t(`${DATA_SOURCES_PREFIX}.placeholders.securityConfiguration.type`),
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVTextField
              name="securityConfiguration.authServer"
              control={control as Control<DataSourceFormData>}
              label={t(`${DATA_SOURCES_PREFIX}.fields.securityConfiguration.authServer`)}
              rules={{
                required: t('common.required_field'),
                pattern: {
                  value: /^(https?:\/\/)[^\s/$.?#].[^\s]*$/i,
                  message: t('common.invalidUrl'),
                },
              }}
              muiProps={{
                InputProps: { sx: inputStyles },
              }}
            />
          </Box>
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, paddingLeft: '16px' }}>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVTextField
              name="securityConfiguration.clientId"
              control={control as Control<DataSourceFormData>}
              label={t(`${DATA_SOURCES_PREFIX}.fields.securityConfiguration.clientId`)}
              rules={{ required: t('common.required_field') }}
              muiProps={{
                InputProps: { sx: inputStyles },
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVTextField
              name="securityConfiguration.clientSecret"
              control={control as Control<DataSourceFormData>}
              label={t(`${DATA_SOURCES_PREFIX}.fields.securityConfiguration.clientSecret`)}
              rules={{ required: t('common.required_field') }}
              muiProps={{
                InputProps: { sx: inputStyles },
              }}
            />
          </Box>
        </Box>
      </Accordion>

      <FormButtons
        onCancel={onCancel}
        isLoading={actualIsSubmitting}
        isSubmitDisabled={isSubmitDisabled}
      />
    </Box>
  );
}

DataSourceForm.defaultProps = {
  initialData: {
    name: '',
    sourceConfiguration: { type: '', url: '' },
    securityConfiguration: { type: '', authServer: '', clientId: '', clientSecret: '' },
  },
  onChange: () => {},
};

export function DataSourceFormAdapter({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
}: FormComponentRenderProps<DataSourceFormData>): React.ReactElement {
  return (
    <DataSourceForm
      initialData={initialData}
      onSubmit={onSubmit}
      onCancel={onCancel}
      isLoading={isLoading}
      onChange={onChange}
    />
  );
}

export default DataSourceForm;

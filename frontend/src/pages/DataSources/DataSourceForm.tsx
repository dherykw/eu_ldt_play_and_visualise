import React, { useEffect } from 'react';
import { useForm, SubmitHandler, Control } from 'react-hook-form';
import { Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import FormButtons from '../../components/Forms/FormButtons';
import { FormComponentRenderProps } from '../../components/Forms/FormManager';
import ControlledTextField from '../../components/Forms/ControlledTextField';
import { SecurityType, SourceType } from '../../config/config.const';
import PVSelect from '../../components/Forms/PVSelect';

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

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting, dirtyFields },
  } = useForm<DataSourceFormData>({
    mode: 'onChange',
    defaultValues: {
      name: initialData?.name || '',
      sourceConfiguration: {
        type: initialData?.sourceConfiguration?.type || SourceType.EU_LDT_DATA_PLATFORM,
        url: initialData?.sourceConfiguration?.url || '',
      },
      securityConfiguration: {
        type: initialData?.securityConfiguration?.type || SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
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
        type: initialData?.securityConfiguration?.type || SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
        authServer: initialData?.securityConfiguration?.authServer || '',
        clientId: initialData?.securityConfiguration?.clientId || '',
        clientSecret: initialData?.securityConfiguration?.clientSecret || '',
      },
    });
  }, [initialData, reset]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isEditContext: boolean = !!initialData && 'name' in initialData;
  const isDisabledByEditState: boolean = isEditContext && !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState;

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

  return (
    <Box component="form" onSubmit={handleSubmit(handleFormSubmit)} data-testid="data-source-form">
      <Box sx={{ backgroundColor: '#f5f5f5', p: 2 }}>
        <p>Data Source Information</p>
        <Box sx={{ mb: 2 }}>
          <ControlledTextField
            name="name"
            control={control as Control<DataSourceFormData>}
            label={t('domains.datasources.fields.name')}
            rules={{ required: t('common.required_field') }}
          />
        </Box>
      </Box>
      <Box sx={{ backgroundColor: '#f5f5f5', p: 2 }}>
        <p>Source Configuration</p>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ flex: '1 1 48%' }}>
            <PVSelect
              name="sourceConfiguration.type"
              control={control}
              label={t('domains.datasources.fields.sourceConfiguration.type')}
              options={SOURCE_TYPE_OPTIONS}
              rules={{ required: t('common.required_field') }}
              textFieldProps={{ fullWidth: true }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%' }}>
            <ControlledTextField
              name="sourceConfiguration.url"
              control={control as Control<DataSourceFormData>}
              label={t('domains.datasources.fields.sourceConfiguration.url')}
              rules={{ required: t('common.required_field') }}
            />
          </Box>
        </Box>
      </Box>
      <Box sx={{ backgroundColor: '#f5f5f5', p: 2 }}>
        <p>Security Configuration</p>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ flex: '1 1 48%' }}>
            <PVSelect
              name="securityConfiguration.type"
              control={control}
              label={t('domains.datasources.fields.securityConfiguration.type')}
              options={SECURITY_TYPE_OPTIONS}
              rules={{ required: t('common.required_field') }}
              textFieldProps={{ fullWidth: true }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%' }}>
            <ControlledTextField
              name="securityConfiguration.authServer"
              control={control as Control<DataSourceFormData>}
              label={t('domains.datasources.fields.securityConfiguration.authServer')}
              rules={{ required: t('common.required_field') }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%' }}>
            <ControlledTextField
              name="securityConfiguration.clientId"
              control={control as Control<DataSourceFormData>}
              label={t('domains.datasources.fields.securityConfiguration.clientId')}
              rules={{ required: t('common.required_field') }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%' }}>
            <ControlledTextField
              name="securityConfiguration.clientSecret"
              control={control as Control<DataSourceFormData>}
              label={t('domains.datasources.fields.securityConfiguration.clientSecret')}
              rules={{ required: t('common.required_field') }}
            />
          </Box>
        </Box>
      </Box>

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

import { Box, Button } from '@mui/material';
import React, { useEffect } from 'react';
import { Control, SubmitHandler, useForm } from 'react-hook-form';
import ControlledTextField from '../../components/Forms/ControlledTextField';
import { FormComponentRenderProps } from '../../components/Forms/FormManager';
import PVSelect from '../../components/Forms/PVSelect';
import { SecurityType, SourceType } from '../../config/config.const';

export interface DataSourceFormData {
  name: string;
  sourceConfiguration: {
    type: SourceType;
    url: string;
  };
  securityConfiguration: {
    type: string;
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
}

const SOURCE_TYPE_OPTIONS = Object.entries(SourceType).map(([key, value]) => ({
  label: value.replace(/_/g, ' '), 
  value,
}));

const SECURITY_TYPE_OPTIONS = Object.entries(SecurityType).map(([key, value]) => ({
  label: value.replace(/_/g, ' '), 
  value,
}));

function DataSourceForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
}: DataSourceFormProps): React.ReactElement {
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, dirtyFields },
  } = useForm<DataSourceFormData>({
    mode: 'onChange',
    defaultValues: {
      name: initialData?.name || '',
      sourceConfiguration: {
        type: initialData?.sourceConfiguration?.type,
        url: initialData?.sourceConfiguration?.url || '',
      },
      securityConfiguration: {
        type: initialData?.securityConfiguration?.type || '',
        authServer: initialData?.securityConfiguration?.authServer || '',
        clientId: initialData?.securityConfiguration?.clientId || '',
        clientSecret: initialData?.securityConfiguration?.clientSecret || '',
      },
    },
  });

  useEffect(() => {
    reset({
      name: initialData?.name || '',
      sourceConfiguration: {
        type: initialData?.sourceConfiguration?.type,
        url: initialData?.sourceConfiguration?.url || '',
      },
      securityConfiguration: {
        type: initialData?.securityConfiguration?.type || '',
        authServer: initialData?.securityConfiguration?.authServer || '',
        clientId: initialData?.securityConfiguration?.clientId || '',
        clientSecret: initialData?.securityConfiguration?.clientSecret || '',
      },
    });
  }, [initialData, reset]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isEditContext: boolean = !!initialData && ('name' in initialData || 'category' in initialData);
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
    <Box component="form" onSubmit={handleSubmit(handleFormSubmit)}>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, backgroundColor: '#f5f5f5' }}>
        <p>Data Source Information</p>
        <Box>
          <ControlledTextField
            name="name"
            control={control as Control<DataSourceFormData>}
            label="Name"
            rules={{ required: 'Name is required' }}
          />
        </Box>
      </Box>
      <Box sx={{ backgroundColor: '#f5f5f5' }}>
        <p>Source Configuration</p>
        <Box>
          <PVSelect
            name="sourceConfiguration.type"
            control={control}
            label="Source Type"
            options={SOURCE_TYPE_OPTIONS}
            rules={{ required: 'Source Type is required' }}
          />
        </Box>
        <Box>
          <ControlledTextField
            name="sourceConfiguration.url"
            control={control as Control<DataSourceFormData>}
            label="Source URL"
            rules={{ required: 'Source URL is required' }}
          />
        </Box>
      </Box>
      <Box sx={{ backgroundColor: '#f5f5f5' }}>
        <p>Security Configuration</p>
        <Box>
          <PVSelect
            name="securityConfiguration.type"
            control={control}
            label="Security Type"
            options={SECURITY_TYPE_OPTIONS}
            rules={{ required: 'Security Type is required' }}
          />
        </Box>
        <Box>
          <ControlledTextField
            name="securityConfiguration.authServer"
            control={control as Control<DataSourceFormData>}
            label="Auth Server"
            rules={{ required: 'Auth Server is required' }}
          />
        </Box>
        <Box>
          <ControlledTextField
            name="securityConfiguration.clientId"
            control={control as Control<DataSourceFormData>}
            label="Client ID"
            rules={{ required: 'Client ID is required' }}
          />
        </Box>
        <Box>
          <ControlledTextField
            name="securityConfiguration.clientSecret"
            control={control as Control<DataSourceFormData>}
            label="Client Secret"
            rules={{ required: 'Client Secret is required' }}
          />
        </Box>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3, gap: 1 }}>
        <Button onClick={onCancel} disabled={actualIsSubmitting} variant="outlined">
          Cancel
        </Button>
        <Button type="submit" variant="contained" color="primary" disabled={isSubmitDisabled}>
          {actualIsSubmitting ? 'Saving...' : 'Save'}
        </Button>
      </Box>
    </Box>
  );
}

DataSourceForm.defaultProps = {
  initialData: {
    name: '',
    category: '',
    sourceConfiguration: { type: '', url: '' },
    securityConfiguration: { type: '', authServer: '', clientId: '', clientSecret: '' },
  },
};

export function DataSourceFormAdapter({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
}: FormComponentRenderProps<DataSourceFormData>): React.ReactElement {
  return (
    <DataSourceForm
      initialData={initialData}
      onSubmit={onSubmit}
      onCancel={onCancel}
      isLoading={isLoading}
    />
  );
}

export default DataSourceForm;

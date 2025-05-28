import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, Typography } from '@mui/material';
import React, { useEffect } from 'react';
import { Control, SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import ControlledTextField from '../../components/Forms/ControlledTextField';
import FormButtons from '../../components/Forms/FormButtons';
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
      <Accordion sx={accordionStyles} defaultExpanded={true}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>Data Source Information</Typography>
        </AccordionSummary>

        <Box sx={{ maxWidth: '402px', paddingLeft: '16px' }}>
          <ControlledTextField
            name="name"
            control={control as Control<DataSourceFormData>}
            label={t('domains.datasources.fields.name')}
            rules={{ required: t('common.required_field') }}
            muiProps={{
              InputProps: { sx: inputStyles },
              placeholder: t('domains.datasources.placeholders.name'),
            }}
          />
        </Box>
      </Accordion>

      <Accordion sx={accordionStyles} defaultExpanded={true}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>Source Configuration</Typography>
        </AccordionSummary>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, paddingLeft: '16px' }}>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVSelect
              name="sourceConfiguration.type"
              control={control}
              label={t('domains.datasources.fields.sourceConfiguration.type')}
              options={SOURCE_TYPE_OPTIONS}
              rules={{ required: t('common.required_field') }}
              textFieldProps={{
                fullWidth: true,
                InputProps: { sx: inputStyles },
                placeholder: t('domains.datasources.placeholders.sourceConfiguration.type'),
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <ControlledTextField
              name="sourceConfiguration.url"
              control={control as Control<DataSourceFormData>}
              label={t('domains.datasources.fields.sourceConfiguration.url')}
              rules={{ required: t('common.required_field') }}
              muiProps={{
                InputProps: { sx: inputStyles },
                placeholder: t('domains.datasources.placeholders.sourceConfiguration.url'),
              }}
            />
          </Box>
        </Box>
      </Accordion>

      <Accordion sx={accordionStyles} defaultExpanded={true}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>Security Configuration</Typography>
        </AccordionSummary>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, paddingLeft: '16px' }}>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVSelect
              name="securityConfiguration.type"
              control={control}
              label={t('domains.datasources.fields.securityConfiguration.type')}
              options={SECURITY_TYPE_OPTIONS}
              rules={{ required: t('common.required_field') }}
              textFieldProps={{
                fullWidth: true,
                InputProps: { sx: inputStyles },
                placeholder: t('domains.datasources.placeholders.securityConfiguration.type'),
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <ControlledTextField
              name="securityConfiguration.authServer"
              control={control as Control<DataSourceFormData>}
              label={t('domains.datasources.fields.securityConfiguration.authServer')}
              rules={{ required: t('common.required_field') }}
              muiProps={{
                InputProps: { sx: inputStyles },
                placeholder: t('domains.datasources.placeholders.securityConfiguration.authServer'),
              }}
            />
          </Box>
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, paddingLeft: '16px' }}>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <ControlledTextField
              name="securityConfiguration.clientId"
              control={control as Control<DataSourceFormData>}
              label={t('domains.datasources.fields.securityConfiguration.clientId')}
              rules={{ required: t('common.required_field') }}
              muiProps={{
                InputProps: { sx: inputStyles },
                placeholder: t('domains.datasources.placeholders.securityConfiguration.clientId'),
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <ControlledTextField
              name="securityConfiguration.clientSecret"
              control={control as Control<DataSourceFormData>}
              label={t('domains.datasources.fields.securityConfiguration.clientSecret')}
              rules={{ required: t('common.required_field') }}
              muiProps={{
                InputProps: { sx: inputStyles },
                placeholder: t(
                  'domains.datasources.placeholders.securityConfiguration.clientSecret',
                ),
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

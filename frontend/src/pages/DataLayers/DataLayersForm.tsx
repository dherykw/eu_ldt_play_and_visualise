import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, Typography } from '@mui/material';
import React, { useEffect } from 'react';
import { Control, SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ConfigurationModel, DataLayerType, ScopeType } from '../../models/dataLayers.model';
import PVDataSelect from '../../components/PVDataSelect/PVDataSelect';
import PVTextField from '../../components/Forms/PVTextField';
import FormButtons from '../../components/Forms/FormButtons';
import { FormComponentRenderProps } from '../../components/Forms/FormManager';
import PVSelect from '../../components/Forms/PVSelect';

export interface DataLayersFormData {
  name: string;
  owner: string; // UUID
  dataSource: string; // UUID
  scope: {
    type: ScopeType;
    municipality: string; // UUID
  };
  type: DataLayerType;
  configuration: ConfigurationModel;
}

interface DataLayersFormProps {
  initialData?: Partial<DataLayersFormData>;
  onSubmit: SubmitHandler<DataLayersFormData>;
  onCancel: () => void;
  isLoading: boolean;
  onChange?: (formData: DataLayersFormData) => void;
}

function DataLayersForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
}: DataLayersFormProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.dataLayers';

  const isEditContext: boolean = !!initialData && 'name' in initialData;

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting, dirtyFields },
  } = useForm<DataLayersFormData>({
    mode: 'onBlur',
    defaultValues: {
      name: initialData?.name || '',
      owner: initialData?.owner || '',
      dataSource: initialData?.dataSource || '',
      scope: {
        type: initialData?.scope?.type || 'UNIVERSAL',
        municipality: initialData?.scope?.municipality || '',
      },
      type: initialData?.type || 'BASE',
      configuration: initialData?.configuration || {},
    },
  });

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
      name: initialData?.name || '',
      owner: initialData?.owner || '',
      dataSource: initialData?.dataSource || '',
      scope: {
        type: initialData?.scope?.type || 'UNIVERSAL',
        municipality: initialData?.scope?.municipality || '',
      },
      type: initialData?.type || 'BASE',
      configuration: initialData?.configuration || {},
    });
  }, [initialData, reset]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = isEditContext && !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState;

  const handleActualSubmit: SubmitHandler<DataLayersFormData> = (data) => {
    onSubmit(data);
  };

  const handleFormSubmit: SubmitHandler<DataLayersFormData> = (data) => {
    handleActualSubmit(data);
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
    <Box component="form" onSubmit={handleSubmit(handleFormSubmit)} data-testid="municipality-form">
      <Accordion sx={accordionStyles} defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>{t(`${TRANSLATION_PREFIX}.sections.dataLayerInformation`)}</Typography>
        </AccordionSummary>

        <Box sx={{ maxWidth: '402px', paddingLeft: '16px' }}>
          <PVTextField
            name="name"
            control={control as Control<DataLayersFormData>}
            label={t(`${TRANSLATION_PREFIX}.fields.name`)}
            rules={{
              required: t('common.required_field'),
              // Temporarily disabled validation
              // validate: async (value) => {
              //   try {
              //     const isUnique = await validator(value);
              //     return isUnique || t(`${TRANSLATION_PREFIX}.errors.nameExists`);
              //   } catch (error) {
              //     return t('common.apiError');
              //   }
              // },
            }}
            muiProps={{
              InputProps: { sx: inputStyles },
            }}
          />
          <PVTextField
            name="owner"
            control={control as Control<DataLayersFormData>}
            label={t(`${TRANSLATION_PREFIX}.fields.owner`)}
            rules={{
              required: t('common.required_field'),
            }}
            muiProps={{
              InputProps: { sx: inputStyles },
            }}
          />
          <PVDataSelect
            name="dataSource"
            control={control as Control<DataLayersFormData>}
            label={t(`${TRANSLATION_PREFIX}.fields.dataSource`)}
            DOMAIN="dataSources"
            width="100%"
            placeholder={t(`${TRANSLATION_PREFIX}.placeholders.dataSource`)}
            rules={{
              required: t('common.required_field'),
            }}
            multiple={false}
          />
          <PVSelect
            name="scope.type"
            control={control as Control<DataLayersFormData>}
            label={t(`${TRANSLATION_PREFIX}.fields.scopeType`)}
            options={[
              { label: 'UNIVERSAL', value: 'UNIVERSAL' },
              { label: 'MUNICIPALITY', value: 'MUNICIPALITY' },
              { label: 'PRIVATE', value: 'PRIVATE' },
            ]}
            rules={{ required: t('common.required_field') }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { sx: inputStyles },
              placeholder: t(`${TRANSLATION_PREFIX}.placeholders.scopeType`),
            }}
          />
          <PVDataSelect
            name="scope.municipality"
            control={control as Control<DataLayersFormData>}
            label={t(`${TRANSLATION_PREFIX}.fields.municipality`)}
            DOMAIN="municipalities"
            width="100%"
            placeholder={t(`${TRANSLATION_PREFIX}.placeholders.municipality`)}
            rules={{
              required: t('common.required_field'),
            }}
            multiple={false}
          />
          <PVSelect
            name="type"
            control={control as Control<DataLayersFormData>}
            label={t(`${TRANSLATION_PREFIX}.fields.type`)}
            options={[
              { label: 'BASE', value: 'BASE' },
              { label: 'STATIC', value: 'STATIC' },
              { label: 'SCHEDULED', value: 'SCHEDULED' },
              { label: 'SCENARIO', value: 'SCENARIO' },
              { label: 'REAL_TIME', value: 'REAL_TIME' },
            ]}
            rules={{ required: t('common.required_field') }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { sx: inputStyles },
              placeholder: t(`${TRANSLATION_PREFIX}.placeholders.type`),
            }}
          />
          <Box sx={{ marginBottom: 2, paddingLeft: '16px' }}>
            <Typography variant="subtitle1" color="textSecondary" fontStyle="italic">
              Configuration: Under Construction
            </Typography>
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

DataLayersForm.defaultProps = {
  initialData: {
    name: '',
    owner: '',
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
}: FormComponentRenderProps<DataLayersFormData>): React.ReactElement {
  return (
    <DataLayersForm
      initialData={initialData}
      onSubmit={onSubmit}
      onCancel={onCancel}
      isLoading={isLoading}
      onChange={onChange}
    />
  );
}

export default DataLayersForm;

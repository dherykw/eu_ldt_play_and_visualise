import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, Typography } from '@mui/material';
import React, { useEffect, useContext } from 'react';
import { Control, SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  ConfigurationModel,
  DataLayerModel,
  DataLayerType,
  ScopeType,
} from '../../models/dataLayers.model';
import { IApiService } from '../../services/api/IApiService';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { useValidateUnique } from '../../hooks/useValidateUnique';
import PVDataSelect from '../../components/PVDataSelect/PVDataSelect';
import PVTextField from '../../components/Forms/PVTextField';
import FormButtons from '../../components/Forms/FormButtons';
import { FormComponentRenderProps } from '../../components/Forms/FormManager';
import PVSelect from '../../components/Forms/PVSelect';

export interface DataLayersFormData {
  name: string;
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
  const apiService: IApiService = useContext(ApiServiceContext)!;
  const TRANSLATION_PREFIX = 'domains.dataLayers';

  const isEditContext: boolean = !!initialData && 'name' in initialData;

  const { validator, isValidating } = useValidateUnique<DataLayerModel>({
    apiService,
    resourceName: 'dataLayers',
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
  } = useForm<DataLayersFormData>({
    mode: 'onBlur',
    defaultValues: {
      name: initialData?.name || '',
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
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState || isValidating;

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
              validate: async (value) => {
                try {
                  const isUnique = await validator(value);
                  return isUnique || t(`${TRANSLATION_PREFIX}.errors.nameExists`);
                } catch (error) {
                  return t('common.apiError');
                }
              },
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
              { label: t(`${TRANSLATION_PREFIX}.scopeTypes.UNIVERSAL`), value: 'UNIVERSAL' },
              { label: t(`${TRANSLATION_PREFIX}.scopeTypes.MUNICIPALITY`), value: 'MUNICIPALITY' },
              { label: t(`${TRANSLATION_PREFIX}.scopeTypes.PRIVATE`), value: 'PRIVATE' },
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
              { label: t(`${TRANSLATION_PREFIX}.dataLayerTypes.BASE`), value: 'BASE' },
              { label: t(`${TRANSLATION_PREFIX}.dataLayerTypes.STATIC`), value: 'STATIC' },
              { label: t(`${TRANSLATION_PREFIX}.dataLayerTypes.SCHEDULED`), value: 'SCHEDULED' },
              { label: t(`${TRANSLATION_PREFIX}.dataLayerTypes.SCENARIO`), value: 'SCENARIO' },
              { label: t(`${TRANSLATION_PREFIX}.dataLayerTypes.REAL_TIME`), value: 'REAL_TIME' },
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

/* eslint-disable operator-linebreak */
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, Typography } from '@mui/material';
import React, { useContext, useEffect } from 'react';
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
import '../../assets/styles/components.scss';

export interface DataLayersFormData {
  name: string;
  owner: string;
  dataSource: string;
  scope: {
    type: ScopeType;
    municipality: string;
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
  const apiService: IApiService = useContext(ApiServiceContext)!;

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

  return (
    <Box component="form" onSubmit={handleSubmit(handleFormSubmit)} data-testid="data-layer-form">
      <Accordion className="accordion-style" defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>{t(`${TRANSLATION_PREFIX}.sections.dataLayerInformation`)}</Typography>
        </AccordionSummary>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, paddingLeft: '16px' }}>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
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
                InputProps: { className: 'input-style' },
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVTextField
              name="owner"
              control={control as Control<DataLayersFormData>}
              label={t(`${TRANSLATION_PREFIX}.fields.owner`)}
              rules={{
                required: t('common.required_field'),
                validate: (value) => {
                  const uuidRegex =
                    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
                  return uuidRegex.test(value) || t('common.invalid_uuid');
                },
              }}
              muiProps={{
                InputProps: { className: 'input-style' },
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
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
                InputProps: { className: 'input-style' },
                placeholder: t(`${TRANSLATION_PREFIX}.placeholders.type`),
              }}
            />
          </Box>
        </Box>
      </Accordion>
      <Accordion className="accordion-style" defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>{t(`${TRANSLATION_PREFIX}.sections.dataSourceInformation`)}</Typography>
        </AccordionSummary>
        <Box sx={{ maxWidth: '402px', paddingLeft: '16px' }}>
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
        </Box>
      </Accordion>
      <Accordion className="accordion-style" defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>{t(`${TRANSLATION_PREFIX}.sections.dataScopeInformation`)}</Typography>
        </AccordionSummary>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, paddingLeft: '16px' }}>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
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
                InputProps: { className: 'input-style' },
                placeholder: t(`${TRANSLATION_PREFIX}.placeholders.scopeType`),
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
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
          </Box>
        </Box>
      </Accordion>
      <Accordion className="accordion-style" defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>{t(`${TRANSLATION_PREFIX}.sections.configurationInformation`)}</Typography>
        </AccordionSummary>
        <Box sx={{ marginBottom: 2, paddingLeft: '16px' }}>
          <Typography variant="subtitle1" color="textSecondary" fontStyle="italic">
            Configuration: Under Construction
          </Typography>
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

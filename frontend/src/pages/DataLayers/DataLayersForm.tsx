import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, Typography } from '@mui/material';
import React, { useContext, useEffect } from 'react';
import { Control, SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import '../../assets/styles/components.scss';
import FormButtons from '../../components/Forms/FormButtons';
import { FormComponentRenderProps } from '../../components/Forms/FormManager';
import PVSelect from '../../components/Forms/PVSelect';
import PVTextField from '../../components/Forms/PVTextField';
import { getIdFromObjectOrString } from '../../components/Forms/utils/formUtils';
import PVDataSelect from '../../components/PVDataSelect/PVDataSelect';
import { MAX_LENGTH_FIELDS } from '../../config/config.const';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { DataLayerIdProvider } from '../../context/DataLayerIdContext';
import { useValidateUnique } from '../../hooks/useValidateUnique';
import { DataLayerModel, DataLayersFormData } from '../../models/dataLayers.model';
import { IApiService } from '../../services/api/IApiService';
import Plots from '../Plots/Plots';

interface DataLayersFormProps {
  readonly initialData?: Partial<DataLayersFormData>;
  readonly onSubmit: SubmitHandler<DataLayersFormData>;
  readonly onCancel: () => void;
  readonly isLoading: boolean;
  readonly onChange?: (formData: DataLayersFormData) => void;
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
    trigger,
    formState: { isSubmitting, dirtyFields },
  } = useForm<DataLayersFormData>({
    mode: 'onBlur',
    defaultValues: {
      name: initialData?.name ?? '',
      dataSource: getIdFromObjectOrString(initialData?.dataSource),
      scope: {
        type: initialData?.scope?.type ?? 'UNIVERSAL',
        municipality: getIdFromObjectOrString(initialData?.scope?.municipality),
      },
      type: initialData?.type ?? 'BASE',
      configuration: initialData?.configuration ?? {},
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
      name: initialData?.name ?? '',
      dataSource: getIdFromObjectOrString(initialData?.dataSource),
      scope: {
        type: initialData?.scope?.type ?? 'UNIVERSAL',
        municipality: getIdFromObjectOrString(initialData?.scope?.municipality),
      },
      type: initialData?.type ?? 'BASE',
      configuration: initialData?.configuration ?? {},
    });
  }, [initialData, reset]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState || isValidating;

  const handleActualSubmit: SubmitHandler<DataLayersFormData> = (data) => {
    onSubmit(data);
  };

  const handleFormSubmit: SubmitHandler<DataLayersFormData> = (data) => {
    handleActualSubmit(data);
  };

  const handleValidateBeforeSave = async (): Promise<boolean> => {
    const isValid = await trigger();
    return isValid;
  };

  return (
    <Box component="form" data-testid="data-layer-form">
      <Accordion className="accordion-style" defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>{t(`${TRANSLATION_PREFIX}.sections.dataLayerInformation`)}</Typography>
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
              label={t(`${TRANSLATION_PREFIX}.fields.name`)}
              rules={{
                required: t('common.required_field'),
                validate: async (value) => {
                  try {
                    const isUnique = await validator(value);
                    return isUnique || t(`${TRANSLATION_PREFIX}.errors.nameExists`);
                  } catch {
                    return t('common.apiError');
                  }
                },
                maxLength: {
                  value: MAX_LENGTH_FIELDS.MEDIUM,
                  message: t('common.max_length_field', { value: MAX_LENGTH_FIELDS.MEDIUM }),
                },
              }}
              muiProps={{
                InputProps: {
                  className: 'input-style',
                  inputProps: { maxLength: MAX_LENGTH_FIELDS.MEDIUM + 1 },
                },
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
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
        <Box sx={{ maxWidth: '402px', paddingLeft: '16px', paddingBottom: '16px' }}>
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
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 2,
            paddingLeft: '16px',
            paddingRight: '16px',
          }}
        >
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVSelect
              name="scope.type"
              control={control as Control<DataLayersFormData>}
              label={t(`${TRANSLATION_PREFIX}.fields.scopeType`)}
              options={[
                { label: t(`${TRANSLATION_PREFIX}.scopeTypes.UNIVERSAL`), value: 'UNIVERSAL' },
                {
                  label: t(`${TRANSLATION_PREFIX}.scopeTypes.MUNICIPALITY`),
                  value: 'MUNICIPALITY',
                },
                { label: t(`${TRANSLATION_PREFIX}.scopeTypes.PRIVATE`), value: 'PRIVATE' },
              ]}
              rules={{ required: t('common.required_field') }}
              textFieldProps={{
                fullWidth: true,
                InputProps: { className: 'input-style' },
                placeholder: t(`${TRANSLATION_PREFIX}.placeholders.scopeType`),
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px', paddingBottom: '16px' }}>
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
        onSave={handleSubmit(handleFormSubmit)}
        isLoading={actualIsSubmitting}
        isSubmitDisabled={isSubmitDisabled}
        onValidate={handleValidateBeforeSave}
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
}: Readonly<FormComponentRenderProps<DataLayersFormData>>): React.ReactElement {
  const isEditContext: boolean = !!initialData && 'name' in initialData;
  return (
    <>
      <DataLayersForm
        initialData={initialData}
        onSubmit={onSubmit}
        onCancel={onCancel}
        isLoading={isLoading}
        onChange={onChange}
      />
      <Accordion className="accordion-style" defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>Managing Plots</AccordionSummary>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: 2,
            padding: '16px',
          }}
        >
          {isEditContext && (
            <Box sx={{ flex: 1, marginBottom: 2 }}>
              <DataLayerIdProvider initialDataLayerId={initialData?.id ?? null}>
                <Plots />
              </DataLayerIdProvider>
            </Box>
          )}
        </Box>
      </Accordion>
    </>
  );
}

export default DataLayersForm;

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, Typography } from '@mui/material';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { Control, SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import '../../assets/styles/components.scss';
import FormButtons from '../../components/Forms/FormButtons';
import { FormComponentRenderProps } from '../../components/Forms/FormManager';
import PVSelect from '../../components/Forms/PVSelect';
import PVTextField from '../../components/Forms/PVTextField';
import PVDialog from '../../components/PVDialog/PVDialog';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { useDataLayerId } from '../../context/DataLayerIdContext';
import { useValidateUnique } from '../../hooks/useValidateUnique';
import { PlotsFormData, PlotsModel } from '../../models/plots.model';
import { IApiService } from '../../services/api/IApiService';

interface PlotsFormProps {
  initialData?: Partial<PlotsFormData>;
  onSubmit: SubmitHandler<PlotsFormData>;
  onCancel: () => void;
  isLoading: boolean;
  onChange?: (formData: PlotsFormData) => void;
}

function transformDataSources(sources: (string | { id: string | number })[] | undefined): string[] {
  return (
    sources?.map((source) => {
      if (typeof source === 'object' && source !== null && 'id' in source) {
        return String(source.id);
      }
      return String(source);
    }) || []
  );
}

function PlotsForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
}: PlotsFormProps): React.ReactElement {
  const { t } = useTranslation();
  const apiService: IApiService = useContext(ApiServiceContext)!;
  const { dataLayerId } = useDataLayerId();

  const TRANSLATION_PREFIX = 'domains.plots';

  const isEditContext: boolean = !!initialData && 'name' in initialData;

  const { validator, isValidating } = useValidateUnique<PlotsModel>({
    apiService,
    resourceName: `dataLayers/${dataLayerId}/plots`,
    fieldName: 'name',
    initialValue: initialData?.name,
    isEditContext,
  });

  const {
    control,
    handleSubmit,
    reset,
    watch,
    getValues,
    trigger,
    formState: { isSubmitting, dirtyFields },
  } = useForm<PlotsFormData>({
    mode: 'onBlur',
    defaultValues: {
      name: initialData?.name || '',
      associationType: initialData?.associationType || 'ELEMENT',
      plotType: initialData?.plotType || 'BAR_DIAGRAM',
      configuration: initialData?.configuration || {},
    },
  });

  useEffect(() => {
    const subscription = watch((value) => {
      if (onChange) {
        onChange(value as PlotsFormData);
      }
    });
    return () => subscription.unsubscribe();
  }, [onChange, watch]);

  useEffect(() => {
    reset({
      name: initialData?.name || '',
      associationType: initialData?.associationType || 'ELEMENT',
      plotType: initialData?.plotType || 'BAR_DIAGRAM',
      configuration: initialData?.configuration || {},
    });
  }, [initialData, reset]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = isEditContext && !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState || isValidating;

  const [showConfirmationDialog, setShowConfirmationDialog] = useState<boolean>(false);
  const originalDataSourcesRef = useRef<string[]>([]);

  const handleActualSubmit: SubmitHandler<PlotsFormData> = (data) => {
    const transformedData = {
      name: data.name,
      associationType: data.associationType,
      plotType: data.plotType,
      configuration: data.configuration,
    };
    onSubmit(transformedData);
  };

  const handleFormSubmit: SubmitHandler<PlotsFormData> = (data) => {
    const currentDataSources = transformDataSources(data.dataSources);
    const lenghtChange = currentDataSources.length !== originalDataSourcesRef.current.length;
    const hasNewSources = currentDataSources.some(
      (source) => !originalDataSourcesRef.current.includes(source),
    );
    const hasRemoved = originalDataSourcesRef.current.some(
      (source) => !currentDataSources.includes(source),
    );

    const hasDataSourcesChanged = isEditContext && (lenghtChange || hasNewSources || hasRemoved);

    if (hasDataSourcesChanged) {
      setShowConfirmationDialog(true);
    } else {
      handleActualSubmit(data);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit(handleFormSubmit)} data-testid="plot-form">
      <Accordion className="accordion-style" defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>{t(`${TRANSLATION_PREFIX}.sections.plotInformation`)}</Typography>
        </AccordionSummary>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, paddingLeft: '16px' }}>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVTextField
              name="name"
              control={control as Control<PlotsFormData>}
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
            <PVSelect
              name="associationType"
              control={control as Control<PlotsFormData>}
              label={t(`${TRANSLATION_PREFIX}.fields.associationType`)}
              options={[
                { label: t(`${TRANSLATION_PREFIX}.associationTypes.ELEMENT`), value: 'ELEMENT' },
                { label: t(`${TRANSLATION_PREFIX}.associationTypes.LAYER`), value: 'LAYER' },
                { label: t(`${TRANSLATION_PREFIX}.associationTypes.SCENARIO`), value: 'SCENARIO' },
              ]}
              rules={{ required: t('common.required_field') }}
              textFieldProps={{
                fullWidth: true,
                InputProps: { className: 'input-style' },
                placeholder: t(`${TRANSLATION_PREFIX}.placeholders.associationType`),
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVSelect
              name="plotType"
              control={control as Control<PlotsFormData>}
              label={t(`${TRANSLATION_PREFIX}.fields.plotType`)}
              options={[
                { label: t(`${TRANSLATION_PREFIX}.plotTypes.BAR_DIAGRAM`), value: 'BAR_DIAGRAM' },
                { label: t(`${TRANSLATION_PREFIX}.plotTypes.PIE_CHART`), value: 'PIE_CHART' },
                { label: t(`${TRANSLATION_PREFIX}.plotTypes.HISTOGRAM`), value: 'HISTOGRAM' },
                { label: t(`${TRANSLATION_PREFIX}.plotTypes.SCATTERPLOT`), value: 'SCATTERPLOT' },
                {
                  label: t(`${TRANSLATION_PREFIX}.plotTypes.TIME_SERIES_PLOT`),
                  value: 'TIME_SERIES_PLOT',
                },
              ]}
              rules={{ required: t('common.required_field') }}
              textFieldProps={{
                fullWidth: true,
                InputProps: { className: 'input-style' },
                placeholder: t(`${TRANSLATION_PREFIX}.placeholders.plotType`),
              }}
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

      <PVDialog
        open={showConfirmationDialog}
        title={t('common.confirmation')}
        content={t('domains.plots.confirmation.dataSourcesModified')}
        buttons={[
          {
            text: t('common.cancel'),
            onClick: () => setShowConfirmationDialog(false),
            variant: 'outlined',
          },
          {
            text: t('common.save'),
            onClick: () => {
              handleActualSubmit(getValues());
              setShowConfirmationDialog(false);
            },
            variant: 'contained',
          },
        ]}
      />
    </Box>
  );
}

PlotsForm.defaultProps = {
  initialData: {
    name: '',
    region: '',
    geographicalBoundary: { minLatitude: 0, minLongitude: 0, maxLatitude: 0, maxLongitude: 0 },
    dataSources: [],
  },
  onChange: () => {},
};

export function PlotsFormAdapter({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
}: FormComponentRenderProps<PlotsFormData>): React.ReactElement {
  return (
    <PlotsForm
      initialData={initialData}
      onSubmit={onSubmit}
      onCancel={onCancel}
      isLoading={isLoading}
      onChange={onChange}
    />
  );
}

export default PlotsForm;

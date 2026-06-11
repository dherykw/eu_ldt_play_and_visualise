// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import {
  Accordion,
  AccordionSummary,
  Box,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { Control, SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { accordionStyleSx, inputStyleSx } from '../../assets/styles/ComponentStyles';
import FormHeader from '../../components/Forms/FormHeader';
import { FormComponentRenderProps } from '../../components/Forms/FormManager';
import PVSelect from '../../components/Forms/PVSelect';
import PVTextField from '../../components/Forms/PVTextField';
import UnsavedChangesGuard from '../../components/Forms/UnsavedChangesGuard';
import { createUniqueNameValidator } from '../../components/Forms/validations/useUniqueNameValidator';
import PVDataGrid from '../../components/PVDataGrid/PVDataGrid';
import { MAX_LENGTH_FIELDS } from '../../config/config.const';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { useDataLayerId } from '../../context/DataLayerIdContext';
import { useValidateUnique } from '../../hooks/useValidateUnique';
import { ConfigurationModel, PlotsFormData, PlotsModel } from '../../models/plots.model';
import { IApiService } from '../../services/api/IApiService';
import fetchLayersData from '../../utils/fetchLayersData';
import formatString from '../../utils/formatString';
import PlotPreview from './PlotPreview';
import renderPlotForm from './utils/renderPlotForm';
import {
  DataItem,
  isConfigurationComplete,
  normalizeConfiguration,
  PlotType,
} from './utils/shared';

interface PlotsFormProps {
  readonly initialData?: Partial<PlotsFormData>;
  readonly onSubmit: SubmitHandler<PlotsFormData>;
  readonly onCancel: () => void;
  readonly isLoading: boolean;
  readonly onChange?: (formData: PlotsFormData) => void;
  readonly formTitle: string;
}

function PlotsForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
  formTitle,
}: PlotsFormProps): React.ReactElement {
  const { t } = useTranslation();
  const apiService: IApiService = useContext(ApiServiceContext)!;
  const { dataLayerId } = useDataLayerId();

  const TRANSLATION_PREFIX = 'domains.plots';

  const theme = useTheme();

  const isEditContext: boolean = !!initialData && 'name' in initialData;

  const isTablet = useMediaQuery('(min-width: 768px) and (max-width: 1200px)');

  const { validator, isValidating, ErrorUniqueSnackbar, currentErrorMessage } =
    useValidateUnique<PlotsModel>({
      apiService,
      resourceName: `dataLayers/${dataLayerId}/plots`,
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
    trigger,
    setValue,
    formState: { isSubmitting, dirtyFields, isValid },
  } = useForm<PlotsFormData>({
    mode: 'all',
    defaultValues: {
      name: initialData?.name ?? '',
      plotType: initialData?.plotType ?? 'BAR_DIAGRAM',
      configuration:
        initialData?.plotType === PlotType.HISTOGRAM
          ? normalizeConfiguration(initialData?.configuration)
          : (initialData?.configuration ?? {}),
    },
  });

  const plotTypeOptions = Object.values(PlotType).map((value) => ({
    label: t(`${TRANSLATION_PREFIX}.plotTypes.${value}`),
    value,
  }));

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
      name: initialData?.name ?? '',
      plotType: initialData?.plotType,
      configuration:
        initialData?.plotType === PlotType.HISTOGRAM
          ? normalizeConfiguration(initialData?.configuration)
          : (initialData?.configuration ?? {}),
    });
  }, [initialData, reset]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean =
    actualIsSubmitting || isDisabledByEditState || isValidating || !isValid;

  const handleValidateBeforeSave = async (): Promise<boolean> => {
    const isValid = await trigger();
    return isValid;
  };

  const handleActualSubmit: SubmitHandler<PlotsFormData> = (data) => {
    const configFieldsByPlotType: Record<string, string[]> = {
      [PlotType.BAR_DIAGRAM]: [
        'xAxisTitle',
        'yAxisTitle',
        'categories',
        'values',
        'barStyle',
        'hasBatch',
      ],
      [PlotType.PIE_CHART]: ['categories', 'values', 'hasBatch'],
      [PlotType.HISTOGRAM]: [
        'xAxisTitle',
        'yAxisTitle',
        'values',
        'histogramStyle',
        'frequencyType',
        'interval',
        'minValue',
        'maxValue',
        'hasBatch',
      ],
      [PlotType.SCATTERPLOT]: ['xAxisTitle', 'yAxisTitle', 'xAxis', 'yAxis', 'hasBatch'],
      [PlotType.TIME_SERIES_PLOT]: ['xAxisTitle', 'yAxisTitle', 'categories', 'values'],
    };

    const allowedFields = configFieldsByPlotType[data.plotType] ?? [];
    const filteredConfiguration = Object.fromEntries(
      Object.entries(data.configuration).filter(
        ([key, value]) => allowedFields.includes(key) && value !== '',
      ),
    );

    const transformedData = {
      name: data.name,
      plotType: data.plotType,
      configuration: filteredConfiguration,
    };
    onSubmit(transformedData);
  };

  const plotType = watch('plotType') || 'BAR_DIAGRAM';

  const previousPlotTypeRef = useRef(plotType);

  const [plotData, setPlotData] = useState<DataItem[] | null>(null);
  const [properties, setProperties] = useState<string[]>([]);
  const [plotErrors, setPlotErrors] = useState<string[]>([]);
  const [hasBatch, setHasBatch] = useState<string>('false');

  useEffect(() => {
    if (previousPlotTypeRef.current !== plotType) {
      previousPlotTypeRef.current = plotType;
      const opts = { shouldDirty: true, shouldValidate: false };
      setValue('configuration', {}, opts);
      setValue('configuration.xAxisTitle', '', opts);
      setValue('configuration.yAxisTitle', '', opts);
      setValue('configuration.categories', '', opts);
      setValue('configuration.values', '', opts);
      setValue('configuration.barStyle', '', opts);
      setValue('configuration.histogramStyle', '', opts);
      setValue('configuration.frequencyType', '', opts);
      setValue('configuration.interval', '', opts);
      setValue('configuration.minValue', '', opts);
      setValue('configuration.maxValue', '', opts);
      setValue('configuration.xAxis', '', opts);
      setValue('configuration.yAxis', '', opts);
      setValue('configuration.hasBatch', hasBatch, opts);
    }
  }, [plotType, setValue, hasBatch]);

  useEffect(() => {
    if (dataLayerId) {
      const fetchData = async () => {
        try {
          const result = await fetchLayersData(apiService, dataLayerId);
          const batchValue = result.batch ? 'true' : 'false';
          setHasBatch(batchValue);
          setValue('configuration.hasBatch', batchValue, {
            shouldDirty: true,
          });
          setPlotData(result.data);
          setProperties(result.properties);
          setPlotErrors(result.errors);
        } catch {
          // Silently fail
        }
      };

      fetchData();
    }
  }, [dataLayerId, apiService]);

  const configuration: ConfigurationModel = {
    title: watch('name'),
    categories: watch('configuration.categories') || '',
    values: watch('configuration.values') || '',
    barStyle: watch('configuration.barStyle') || 'VERTICAL',
    interval: watch('configuration.interval'),
    minValue: watch('configuration.minValue'),
    maxValue: watch('configuration.maxValue'),
    histogramStyle: watch('configuration.histogramStyle') || 'VERTICAL',
    frequencyType: watch('configuration.frequencyType') || 'ABSOLUTE',
    xAxis: watch('configuration.xAxis'),
    yAxis: watch('configuration.yAxis'),
    yAxisTitle: watch('configuration.yAxisTitle'),
    xAxisTitle: watch('configuration.xAxisTitle'),
  };

  const calculateColumnWidth = (property: string, data: DataItem[]) => {
    const headerLength = formatString(property).length;
    const maxContentLength = Math.max(
      ...data.map((row) => {
        const value = row[property];
        return value ? String(value).length : 0;
      }),
      headerLength,
    );
    const calculatedWidth = Math.max(60, Math.min(maxContentLength * 8 + 40, 600));
    return calculatedWidth;
  };

  const columns = properties.map((property) => ({
    field: property,
    headerName: formatString(property),
    width: plotData ? calculateColumnWidth(property, plotData) : 150,
    sortable: true,
    disableColumnMenu: true,
    resizable: true,
  }));

  const customAlignedColumns = columns.map((column) => ({
    ...column,
    align: column.field === 'property' ? ('left' as const) : ('center' as const),
    headerAlign: 'center' as const,
  }));

  const hasErrors = plotErrors && plotErrors.length > 0;
  const isEmpty = plotData?.length === 0;
  const isConfigComplete = isConfigurationComplete(plotType as PlotType, configuration);

  return (
    <Box
      component="form"
      sx={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
      data-testid="plot-form"
    >
      <ErrorUniqueSnackbar />
      <FormHeader
        formTitle={formTitle}
        onCancel={onCancel}
        onSave={handleSubmit(handleActualSubmit)}
        isLoading={actualIsSubmitting}
        isSubmitDisabled={isSubmitDisabled}
        onValidate={handleValidateBeforeSave}
      />

      <Box
        key={isTablet ? 'tablet' : 'desktop'}
        sx={{
          display: 'flex',
          flexDirection: isTablet ? 'column' : 'row',
          width: '100%',
          gap: '24px',
        }}
      >
        {/* Left Side - Form Fields */}
        <Box
          sx={{
            flex: isTablet ? '1 1 100%' : '1 1 50%',
            display: 'flex',
            flexDirection: 'column',
            gap: '24px',
          }}
        >
          <Box>
            <Accordion
              sx={accordionStyleSx}
              defaultExpanded
              data-testid="plot-information-accordion"
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography sx={{ margin: '0px', ...theme.typography.labelLarge }}>
                  {t(`${TRANSLATION_PREFIX}.sections.plotInformation`)}
                </Typography>
              </AccordionSummary>
              <Box sx={{ padding: '0px 16px 16px 16px' }}>
                <PVTextField
                  name="name"
                  control={control as Control<PlotsFormData>}
                  label={t(`${TRANSLATION_PREFIX}.fields.name`) + ' *'}
                  placeholder={t(`${TRANSLATION_PREFIX}.fields.name`)}
                  validateSpecialCharacters
                  rules={{
                    required: t('common.required_field'),
                    validate: createUniqueNameValidator(
                      validator,
                      t(`${TRANSLATION_PREFIX}.errors.nameExists`),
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
          </Box>
          <Box>
            <Accordion
              sx={accordionStyleSx}
              defaultExpanded
              data-testid="plot-configuration-accordion"
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography sx={{ ...theme.typography.labelLarge }}>
                  {t(`${TRANSLATION_PREFIX}.sections.configurationInformation`)}
                </Typography>
              </AccordionSummary>
              <Box sx={{ padding: '0px 16px 16px 16px' }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Box width="100%">
                    <PVSelect
                      name="plotType"
                      control={control as Control<PlotsFormData>}
                      label={t(`${TRANSLATION_PREFIX}.fields.plotType`) + ' *'}
                      options={plotTypeOptions}
                      rules={{ required: t('common.required_field') }}
                      textFieldProps={{
                        fullWidth: true,
                        InputProps: { sx: inputStyleSx },
                        placeholder: t(`${TRANSLATION_PREFIX}.placeholders.plotType`),
                      }}
                    />
                  </Box>
                  {plotType !== PlotType.PIE_CHART && (
                    <Box sx={{ display: 'flex', gap: 2 }} data-testid="plot-axis-titles">
                      <Box width="50%">
                        <PVTextField
                          name="configuration.xAxisTitle"
                          control={control as Control<PlotsFormData>}
                          label={t(`${TRANSLATION_PREFIX}.fields.xAxisTitle`) + ' *'}
                          placeholder={t(`${TRANSLATION_PREFIX}.fields.xAxisTitle`)}
                          rules={{
                            required: t('common.required_field'),
                          }}
                          muiProps={{
                            InputProps: { sx: inputStyleSx },
                          }}
                        />
                      </Box>
                      <Box width="50%">
                        <PVTextField
                          name="configuration.yAxisTitle"
                          control={control as Control<PlotsFormData>}
                          label={t(`${TRANSLATION_PREFIX}.fields.yAxisTitle`) + ' *'}
                          placeholder={t(`${TRANSLATION_PREFIX}.fields.yAxisTitle`)}
                          rules={{
                            required: t('common.required_field'),
                          }}
                          muiProps={{
                            InputProps: { sx: inputStyleSx },
                          }}
                        />
                      </Box>
                    </Box>
                  )}

                  {/* --- Specific Configuration Form part for each Plot Type --- */}
                  <Box data-testid="plot-specific-configuration">
                    {renderPlotForm(plotType, control, t, properties, plotData)}
                  </Box>
                </Box>
              </Box>
            </Accordion>
          </Box>
        </Box>
        {/* Right Side - Plot Preview */}
        <Box
          sx={{
            flex: isTablet ? '1 1 100%' : '1 1 50%',
            minWidth: 0,
            backgroundColor: '#f6f8fa',
            borderRadius: '8px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: isTablet ? 2 : 0,
            padding: '20px',
            minHeight: '400px',
          }}
          data-testid="plot-preview-container"
        >
          {hasErrors ||
            (isEmpty && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, marginBottom: 2 }}>
                <InfoOutlinedIcon fontSize="small" sx={{ color: '#D32F2F' }}></InfoOutlinedIcon>
                <Typography
                  sx={{ ...theme.typography.labelLarge, color: '#D32F2F', fontSize: '12px' }}
                >
                  {t(`${TRANSLATION_PREFIX}.errors.plotPreview`)}
                </Typography>
              </Box>
            ))}
          {!isEmpty && plotType && !isConfigComplete && (
            <Box
              data-testid="plot-config-placeholder"
              sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="40"
                height="40"
                viewBox="0 0 40 40"
                fill="none"
              >
                <path
                  d="M5 35V31.6667L8.33333 28.3333V35H5ZM11.6667 35V25L15 21.6667V35H11.6667ZM18.3333 35V21.6667L21.6667 25.0417V35H18.3333ZM25 35V25.0417L28.3333 21.7083V35H25ZM31.6667 35V18.3333L35 15V35H31.6667ZM5 26.375V21.6667L16.6667 10L23.3333 16.6667L35 5V9.70833L23.3333 21.375L16.6667 14.7083L5 26.375Z"
                  fill="#434950"
                />
              </svg>
              <Typography sx={{ ...theme.typography.labelLarge, color: '#434950' }}>
                {t(`${TRANSLATION_PREFIX}.configurePlot`)}
              </Typography>
              <Typography sx={{ ...theme.typography.bodySmall, color: '#596065' }}>
                {t(`${TRANSLATION_PREFIX}.selectConfiguration`)}
              </Typography>
            </Box>
          )}
          {!hasErrors && !isEmpty && plotData && plotType && isConfigComplete && (
            <Box sx={{ width: '100%', maxWidth: '100%', height: '100%', minHeight: '360px' }}>
              <PlotPreview
                data={plotData}
                configuration={configuration}
                plotType={plotType}
                height={isTablet ? 500 : undefined}
              />
            </Box>
          )}
        </Box>
      </Box>

      <Accordion
        sx={{
          ...accordionStyleSx,
          '&.Mui-expanded': {
            margin: '0 !important',
          },
        }}
        defaultExpanded
        data-testid="plot-details-accordion"
      >
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography sx={{ margin: '0px', ...theme.typography.labelLarge }}>
            {t(`${TRANSLATION_PREFIX}.sections.details`)}
          </Typography>
        </AccordionSummary>
        <Box sx={{ paddingRight: '16px', paddingLeft: '16px' }}>
          {hasErrors && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, marginBottom: 2 }}>
              <InfoOutlinedIcon fontSize="small" sx={{ color: '#D32F2F' }}></InfoOutlinedIcon>
              <Typography
                sx={{ ...theme.typography.labelLarge, color: '#D32F2F', fontSize: '12px' }}
              >
                {t(`${TRANSLATION_PREFIX}.errors.fetchingError`)} {plotErrors[0]}
              </Typography>
            </Box>
          )}
          {!hasErrors && isEmpty && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, marginBottom: 2 }}>
              <InfoOutlinedIcon fontSize="small" sx={{ color: '#D32F2F' }}></InfoOutlinedIcon>
              <Typography
                sx={{ ...theme.typography.labelLarge, color: '#D32F2F', fontSize: '12px' }}
              >
                {t(`${TRANSLATION_PREFIX}.errors.noData`)}
              </Typography>
            </Box>
          )}
          {!hasErrors && !isEmpty && (
            <PVDataGrid
              variants={{ scope: 'crud' }}
              rows={plotData?.map((row, index) => ({ id: index, ...row })) ?? []}
              columns={customAlignedColumns}
              disableRowSelectionOnClick
              testId="plot-data-grid"
            />
          )}
        </Box>
      </Accordion>
      <UnsavedChangesGuard isDirty={Object.keys(dirtyFields).length > 0} />
    </Box>
  );
}

PlotsForm.defaultProps = {
  initialData: {
    name: '',
    plotType: '',
    configuration: {},
  },
  onChange: () => {},
};

export function PlotsFormAdapter({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
  formTitle,
}: Readonly<FormComponentRenderProps<PlotsFormData>>): React.ReactElement {
  return (
    <PlotsForm
      initialData={initialData}
      onSubmit={onSubmit}
      onCancel={onCancel}
      isLoading={isLoading}
      onChange={onChange}
      formTitle={formTitle}
    />
  );
}

export default PlotsForm;

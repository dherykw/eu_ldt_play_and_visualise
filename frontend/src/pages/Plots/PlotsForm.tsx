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
import React, { useContext, useEffect, useState } from 'react';
import { Control, SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import '../../assets/styles/components.scss';
import FormHeader from '../../components/Forms/FormHeader';
import { FormComponentRenderProps } from '../../components/Forms/FormManager';
import PVSelect from '../../components/Forms/PVSelect';
import PVTextField from '../../components/Forms/PVTextField';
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
import { DataItem, PlotType } from './utils/shared';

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
    formState: { isSubmitting, dirtyFields },
  } = useForm<PlotsFormData>({
    mode: 'onBlur',
    defaultValues: {
      name: initialData?.name ?? '',
      associationType: initialData?.associationType ?? 'ELEMENT',
      plotType: initialData?.plotType ?? 'BAR_DIAGRAM',
      configuration: {
        ...initialData?.configuration,
      },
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
      associationType: initialData?.associationType ?? 'ELEMENT',
      plotType: initialData?.plotType,
      configuration: initialData?.configuration ?? {},
    });
  }, [initialData, reset]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState || isValidating;

  const handleValidateBeforeSave = async (): Promise<boolean> => {
    const isValid = await trigger();
    return isValid;
  };

  const handleActualSubmit: SubmitHandler<PlotsFormData> = (data) => {
    const transformedData = {
      name: data.name,
      associationType: data.associationType,
      plotType: data.plotType,
      configuration: data.configuration,
    };
    onSubmit(transformedData);
  };

  const plotType = watch('plotType') || 'BAR_DIAGRAM';

  const [plotData, setPlotData] = useState<DataItem[] | null>(null);
  const [properties, setProperties] = useState<string[]>([]);
  const [plotErrors, setPlotErrors] = useState<string[]>([]);

  useEffect(() => {
    if (dataLayerId) {
      const fetchData = async () => {
        try {
          const result = await fetchLayersData(apiService, dataLayerId);
          setPlotData(result.data);
          setProperties(result.properties);
          setPlotErrors(result.errors);
        } catch {
          console.error('Error fetching layers data');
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
              className="accordion-style"
              defaultExpanded
              data-testid="plot-information-accordion"
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography sx={{ margin: '0px', ...theme.typography.labelLarge }}>
                  {t(`${TRANSLATION_PREFIX}.sections.plotInformation`)}
                </Typography>
              </AccordionSummary>

              <Box
                sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, padding: '0px 16px 16px 16px' }}
              >
                <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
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
                        className: 'input-style',
                        inputProps: { maxLength: MAX_LENGTH_FIELDS.MEDIUM + 1 },
                      },
                    }}
                  />
                </Box>
                <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
                  <PVSelect
                    name="associationType"
                    control={control as Control<PlotsFormData>}
                    label={t(`${TRANSLATION_PREFIX}.fields.associationType`) + ' *'}
                    options={[
                      {
                        label: t(`${TRANSLATION_PREFIX}.associationTypes.ELEMENT`),
                        value: 'ELEMENT',
                      },
                      { label: t(`${TRANSLATION_PREFIX}.associationTypes.LAYER`), value: 'LAYER' },
                      {
                        label: t(`${TRANSLATION_PREFIX}.associationTypes.SCENARIO`),
                        value: 'SCENARIO',
                      },
                    ]}
                    rules={{ required: t('common.required_field') }}
                    textFieldProps={{
                      fullWidth: true,
                      InputProps: { className: 'input-style' },
                      placeholder: t(`${TRANSLATION_PREFIX}.placeholders.associationType`),
                    }}
                  />
                </Box>
              </Box>
            </Accordion>
          </Box>
          <Box>
            <Accordion
              className="accordion-style"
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
                        InputProps: { className: 'input-style' },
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
                            InputProps: { className: 'input-style' },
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
                            InputProps: { className: 'input-style' },
                          }}
                        />
                      </Box>
                    </Box>
                  )}

                  {/* --- Specific Configuration Form part for each Plot Type --- */}
                  <Box data-testid="plot-specific-configuration">
                    {renderPlotForm(plotType, control, t, properties)}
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
          {!hasErrors && !isEmpty && plotData && plotType && (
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
        className="accordion-style"
        defaultExpanded
        sx={{
          '&.Mui-expanded': {
            margin: '0 !important',
          },
        }}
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
              checkboxSelection={false}
              disableRowSelectionOnClick
              testId="plot-data-grid"
            />
          )}
        </Box>
      </Accordion>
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

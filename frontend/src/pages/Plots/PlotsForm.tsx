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
import PVDataGrid from '../../components/PVDataGrid/PVDataGrid';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { useDataLayerId } from '../../context/DataLayerIdContext';
import { useValidateUnique } from '../../hooks/useValidateUnique';
import { PlotsFormData, PlotsModel } from '../../models/plots.model';
import { IApiService } from '../../services/api/IApiService';
import formatString from '../../utils/formatString';
import PlotPreview from './PlotPreview';
import BarDiagramForm from './utils/barDiagram/BarDiagramForm';
import HistogramForm from './utils/histogram/HistogramForm';
import PieDiagramForm from './utils/pieChart/PieDiagramForm';
import ScatterDiagramForm from './utils/scatterPlot/ScatterDiagramForm';
import { PlotType } from './utils/shared';
import TimeSeriesDiagramForm from './utils/timeSeries/TimesSeriesDiagramForm';

interface PlotsFormProps {
  readonly initialData?: Partial<PlotsFormData>;
  readonly onSubmit: SubmitHandler<PlotsFormData>;
  readonly onCancel: () => void;
  readonly isLoading: boolean;
  readonly onChange?: (formData: PlotsFormData) => void;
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
    formState: { isSubmitting, dirtyFields },
  } = useForm<PlotsFormData>({
    mode: 'onBlur',
    defaultValues: {
      name: initialData?.name ?? '',
      associationType: initialData?.associationType ?? 'ELEMENT',
      plotType: initialData?.plotType ?? 'BAR_DIAGRAM',
      configuration: {
        barStyle: 'VERTICAL',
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
      plotType: initialData?.plotType ?? 'BAR_DIAGRAM',
      configuration: initialData?.configuration ?? {},
    });
  }, [initialData, reset]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = isEditContext && !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState || isValidating;

  const handleActualSubmit: SubmitHandler<PlotsFormData> = (data) => {
    const transformedData = {
      name: data.name,
      associationType: data.associationType,
      plotType: data.plotType,
      configuration: data.configuration,
    };
    onSubmit(transformedData);
  };

  // Watch the plotType field specifically
  const plotType = watch('plotType') ?? '';

  // const [plotData, setData] = useState<GeoJSON.GeoJSON | null>(null);
  // const [properties, setFeatures] = useState<string[]>([]);

  // useEffect(() => {
  //   if (dataLayerId) {
  //     const fetchData = async () => {
  //       try {
  //         const result = await fetchLayersData(apiService, dataLayerId);
  //         setData(result.data);
  //         setFeatures(result.properties);
  //       } catch {
  //         console.error('Error fetching layers data');
  //       }
  //     };

  //     fetchData();
  //   }
  // }, [dataLayerId, apiService]);

  // Mock plotData
  const plotData = [
    {
      building_id: 746931001,
      suggested_refurbishment: 1,
      initial_uv: 245.673214,
      initial_ec: 298.543211,
      initial_enh: 1150.234567,
      initial_co2: 1023.456789,
      updated_uv: 135.789123,
      updated_ec: 432.987654,
      updated_enh: 689.123456,
      updated_co2: 1198.765432,
      cost: 14235678.912345,
      quadkey: '033111131320001234',
      date: '2023-05-01',
    },
    {
      building_id: 746931002,
      suggested_refurbishment: 0,
      initial_uv: 278.912345,
      initial_ec: 321.456789,
      initial_enh: 1289.345678,
      initial_co2: 1105.678912,
      updated_uv: 152.345678,
      updated_ec: 478.123456,
      updated_enh: 723.456789,
      updated_co2: 1302.345678,
      cost: 15678912.345678,
      quadkey: '033111131320002345',
      date: '2023-05-01',
    },
    {
      building_id: 746931003,
      suggested_refurbishment: 1,
      initial_uv: 263.456789,
      initial_ec: 310.234567,
      initial_enh: 1198.765432,
      initial_co2: 1076.54321,
      updated_uv: 141.234567,
      updated_ec: 445.678912,
      updated_enh: 701.234567,
      updated_co2: 1234.56789,
      cost: 13891234.56789,
      quadkey: '033111131320003456',
      date: '2023-05-03',
    },
    {
      building_id: 746931004,
      suggested_refurbishment: 0,
      initial_uv: 290.123456,
      initial_ec: 335.678912,
      initial_enh: 1321.456789,
      initial_co2: 1156.789123,
      updated_uv: 160.456789,
      updated_ec: 490.234567,
      updated_enh: 745.678912,
      updated_co2: 1356.789123,
      cost: 16543210.123456,
      quadkey: '033111131320004567',
      date: '2023-05-04',
    },
    {
      building_id: 746931005,
      suggested_refurbishment: 1,
      initial_uv: 255.678912,
      initial_ec: 305.123456,
      initial_enh: 1176.54321,
      initial_co2: 1045.678912,
      updated_uv: 138.912345,
      updated_ec: 438.456789,
      updated_enh: 695.678912,
      updated_co2: 1212.345678,
      cost: 14789123.456789,
      quadkey: '033111131320005678',
      date: '2023-05-05',
    },
    {
      building_id: 746931006,
      suggested_refurbishment: 0,
      initial_uv: 272.345678,
      initial_ec: 318.765432,
      initial_enh: 1245.678912,
      initial_co2: 1098.123456,
      updated_uv: 149.56789,
      updated_ec: 465.432109,
      updated_enh: 712.345678,
      updated_co2: 1276.54321,
      cost: 15234567.890123,
      quadkey: '033111131320006789',
      date: '2023-05-06',
    },
    {
      building_id: 746931007,
      suggested_refurbishment: 1,
      initial_uv: 268.912345,
      initial_ec: 312.456789,
      initial_enh: 1205.234567,
      initial_co2: 1067.890123,
      updated_uv: 145.678912,
      updated_ec: 452.123456,
      updated_enh: 705.678912,
      updated_co2: 1245.678912,
      cost: 14123456.789012,
      quadkey: '033111131320007890',
      date: '2023-05-07',
    },
    {
      building_id: 746931008,
      suggested_refurbishment: 0,
      initial_uv: 285.456789,
      initial_ec: 328.912345,
      initial_enh: 1290.123456,
      initial_co2: 1123.456789,
      updated_uv: 155.234567,
      updated_ec: 480.56789,
      updated_enh: 735.123456,
      updated_co2: 1321.234567,
      cost: 15987654.321098,
      quadkey: '033111131320008901',
      date: '2023-05-08',
    },
    {
      building_id: 746931009,
      suggested_refurbishment: 1,
      initial_uv: 260.789123,
      initial_ec: 307.234567,
      initial_enh: 1187.456789,
      initial_co2: 1056.789123,
      updated_uv: 140.123456,
      updated_ec: 440.789123,
      updated_enh: 698.456789,
      updated_co2: 1223.456789,
      cost: 14654321.098765,
      quadkey: '033111131320009012',
      date: '2023-05-09',
    },
    {
      building_id: 746931010,
      suggested_refurbishment: 0,
      initial_uv: 280.234567,
      initial_ec: 324.56789,
      initial_enh: 1267.890123,
      initial_co2: 1101.234567,
      updated_uv: 151.789123,
      updated_ec: 475.234567,
      updated_enh: 720.789123,
      updated_co2: 1298.123456,
      cost: 15432109.876543,
      quadkey: '033111131320010123',
      date: '2023-05-10',
    },
    {
      building_id: 746931011,
      suggested_refurbishment: 1,
      initial_uv: 250.123456,
      initial_ec: 300.678912,
      initial_enh: 1165.432109,
      initial_co2: 1034.56789,
      updated_uv: 136.456789,
      updated_ec: 435.123456,
      updated_enh: 690.234567,
      updated_co2: 1201.234567,
      cost: 14321098.765432,
      quadkey: '033111131320011234',
      date: '2023-05-11',
    },
    {
      building_id: 746931012,
      suggested_refurbishment: 0,
      initial_uv: 275.678912,
      initial_ec: 320.123456,
      initial_enh: 1256.789123,
      initial_co2: 1089.123456,
      updated_uv: 148.912345,
      updated_ec: 468.456789,
      updated_enh: 715.678912,
      updated_co2: 1267.890123,
      cost: 15109876.54321,
      quadkey: '033111131320012345',
      date: '2023-05-12',
    },
    {
      building_id: 746931013,
      suggested_refurbishment: 1,
      initial_uv: 265.234567,
      initial_ec: 310.789123,
      initial_enh: 1201.234567,
      initial_co2: 1065.432109,
      updated_uv: 142.345678,
      updated_ec: 447.890123,
      updated_enh: 702.345678,
      updated_co2: 1234.56789,
      cost: 13987654.321098,
      quadkey: '033111131320013456',
      date: '2023-05-13',
    },
    {
      building_id: 746931014,
      suggested_refurbishment: 0,
      initial_uv: 288.912345,
      initial_ec: 330.234567,
      initial_enh: 1289.56789,
      initial_co2: 1120.789123,
      updated_uv: 156.789123,
      updated_ec: 482.345678,
      updated_enh: 732.123456,
      updated_co2: 1312.345678,
      cost: 15876543.210987,
      quadkey: '033111131320014567',
      date: '2023-05-14',
    },
    {
      building_id: 746931015,
      suggested_refurbishment: 1,
      initial_uv: 258.456789,
      initial_ec: 305.678912,
      initial_enh: 1178.912345,
      initial_co2: 1049.123456,
      updated_uv: 139.234567,
      updated_ec: 441.234567,
      updated_enh: 696.789123,
      updated_co2: 1219.123456,
      cost: 14543210.987654,
      quadkey: '033111131320015678',
      date: '2023-05-15',
    },
    {
      building_id: 746931016,
      suggested_refurbishment: 0,
      initial_uv: 282.345678,
      initial_ec: 325.123456,
      initial_enh: 1265.432109,
      initial_co2: 1103.456789,
      updated_uv: 153.678912,
      updated_ec: 476.789123,
      updated_enh: 721.234567,
      updated_co2: 1291.234567,
      cost: 15321098.765432,
      quadkey: '033111131320016789',
      date: '2023-05-16',
    },
    {
      building_id: 746931017,
      suggested_refurbishment: 1,
      initial_uv: 252.789123,
      initial_ec: 302.345678,
      initial_enh: 1169.123456,
      initial_co2: 1039.56789,
      updated_uv: 137.123456,
      updated_ec: 436.456789,
      updated_enh: 692.345678,
      updated_co2: 1205.678912,
      cost: 14209876.54321,
      quadkey: '033111131320017890',
      date: '2023-05-17',
    },
    {
      building_id: 746931018,
      suggested_refurbishment: 0,
      initial_uv: 277.234567,
      initial_ec: 321.789123,
      initial_enh: 1254.56789,
      initial_co2: 1094.123456,
      updated_uv: 149.456789,
      updated_ec: 469.123456,
      updated_enh: 717.890123,
      updated_co2: 1271.234567,
      cost: 15098765.432109,
      quadkey: '033111131320018901',
      date: '2023-05-18',
    },
    {
      building_id: 746931019,
      suggested_refurbishment: 1,
      initial_uv: 267.890123,
      initial_ec: 311.234567,
      initial_enh: 1203.456789,
      initial_co2: 1069.123456,
      updated_uv: 143.678912,
      updated_ec: 449.56789,
      updated_enh: 704.123456,
      updated_co2: 1241.234567,
      cost: 14087654.321098,
      quadkey: '033111131320019012',
      date: '2023-05-19',
    },
    // ... resto de los objetos con fechas secuenciales hasta "2023-05-50"
    // (He mostrado solo los primeros 20 para no hacer el código demasiado largo)
  ];
  // Mock properties
  const properties = [
    'building_id',
    'cost',
    'initial_co2',
    'initial_ec',
    'initial_enh',
    'initial_uv',
    'quadkey',
    'suggested_refurbishment',
    'updated_co2',
    'updated_ec',
    'updated_enh',
    'updated_uv',
    'date',
  ];

  const configuration = {
    title: watch('name') || 'Vista previa del gráfico',
    categories: watch('configuration.categories') || '',
    values: watch('configuration.values') || '',
    barStyle: watch('configuration.barStyle') || 'VERTICAL',
    interval: watch('configuration.interval') || 10,
    minValue: watch('configuration.minValue'),
    maxValue: watch('configuration.maxValue'),
    histogramStyle: watch('configuration.histogramStyle') || 'VERTICAL',
    frequencyType: watch('configuration.frequencyType') || 'ABSOLUTE',
    xAxis: watch('configuration.xAxis'),
    yAxis: watch('configuration.yAxis'),
    yAxisTitle: watch('configuration.yAxisTitle'),
    xAxisTitle: watch('configuration.xAxisTitle'),
  };

  const columns = properties.map((property) => ({
    field: property,
    headerName: formatString(property),
    width: 150,
    sortable: true,
    disableColumnMenu: true,
  }));

  const customAlignedColumns = columns.map((column) => ({
    ...column,
    align: column.field === 'property' ? ('left' as const) : ('center' as const),
    headerAlign: 'center' as const,
  }));

  function renderPlotForm(
    plotTypeSelected: string,
    formControl: Control<PlotsFormData>,
    translate: (key: string) => string,
    availableProperties: string[],
  ) {
    switch (plotTypeSelected) {
      case PlotType.BAR_DIAGRAM:
        return (
          <BarDiagramForm
            {...{ control: formControl, t: translate, properties: availableProperties }}
          />
        );
      case PlotType.HISTOGRAM:
        return (
          <HistogramForm
            {...{ control: formControl, t: translate, properties: availableProperties }}
          />
        );
      case PlotType.PIE_CHART:
        return (
          <PieDiagramForm
            {...{ control: formControl, t: translate, properties: availableProperties }}
          />
        );
      case PlotType.SCATTERPLOT:
        return (
          <ScatterDiagramForm
            {...{ control: formControl, t: translate, properties: availableProperties }}
          />
        );
      case PlotType.TIME_SERIES_PLOT:
        return (
          <TimeSeriesDiagramForm
            {...{ control: formControl, t: translate, properties: availableProperties }}
          />
        );
      default:
        return (
          <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
            <Typography variant="body2" color="text.secondary">
              {translate('common.select_plot_type')}
            </Typography>
          </Box>
        );
    }
  }

  return (
    <Box
      component="form"
      sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
      data-testid="plot-form"
    >
      <Box sx={{ display: 'flex', width: '100%', gap: 4 }}>
        {/* Left Side - Form Fields */}
        <Box sx={{ flex: '1 1 50%', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <Box>
            <Accordion className="accordion-style" defaultExpanded>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography sx={{ margin: '0px' }}>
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
            <Accordion className="accordion-style" defaultExpanded>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography>
                  {t(`${TRANSLATION_PREFIX}.sections.configurationInformation`)}
                </Typography>
              </AccordionSummary>
              <Box sx={{ padding: '0px 16px 16px 16px' }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Box width="100%">
                    <PVSelect
                      name="plotType"
                      control={control as Control<PlotsFormData>}
                      label={t(`${TRANSLATION_PREFIX}.fields.plotType`)}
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
                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <Box width="50%">
                        <PVTextField
                          name="configuration.xAxisTitle"
                          control={control as Control<PlotsFormData>}
                          label={t(`${TRANSLATION_PREFIX}.fields.xAxisTitle`)}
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
                          label={t(`${TRANSLATION_PREFIX}.fields.yAxisTitle`)}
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
                  <Box>{renderPlotForm(plotType, control, t, properties)}</Box>
                </Box>
              </Box>
            </Accordion>
          </Box>
        </Box>
        {/* Right Side - Plot Preview */}
        <Box
          sx={{
            flex: '1 1 50%',
            backgroundColor: '#f6f8fa',
            borderRadius: '8px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <PlotPreview data={plotData} configuration={configuration} plotType={plotType} />
        </Box>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <FormButtons
          onCancel={onCancel}
          onSave={handleSubmit(handleActualSubmit)}
          isLoading={actualIsSubmitting}
          isSubmitDisabled={isSubmitDisabled}
        />
      </Box>
      <Accordion
        className="accordion-style"
        defaultExpanded
        sx={{
          '&.Mui-expanded': {
            margin: '0 !important',
          },
        }}
      >
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography sx={{ margin: '0px' }}>
            {t(`${TRANSLATION_PREFIX}.sections.details`)}
          </Typography>
        </AccordionSummary>
        <Box sx={{ paddingRight: '16px', paddingLeft: '16px' }}>
          <PVDataGrid
            variants={{ scope: 'crud' }}
            rows={
              plotData && Array.isArray(plotData)
                ? plotData.map((row, index) => ({ id: index, ...row }))
                : []
            }
            columns={customAlignedColumns}
            checkboxSelection={false}
            disableRowSelectionOnClick
            testId="plot-data-grid"
          />
        </Box>
      </Accordion>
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

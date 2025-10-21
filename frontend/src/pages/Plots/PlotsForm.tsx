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
import PVDataGrid from '../../components/PVDataGrid/PVDataGrid';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { useDataLayerId } from '../../context/DataLayerIdContext';
import { useValidateUnique } from '../../hooks/useValidateUnique';
import { PlotsFormData, PlotsModel } from '../../models/plots.model';
import { IApiService } from '../../services/api/IApiService';
import formatString from '../../utils/formatString';
import PlotPreview from './PlotPreview';
import { PlotType } from './plots.utils';

interface PlotsFormProps {
  readonly initialData?: Partial<PlotsFormData>;
  readonly onSubmit: SubmitHandler<PlotsFormData>;
  readonly onCancel: () => void;
  readonly isLoading: boolean;
  readonly onChange?: (formData: PlotsFormData) => void;
}

// function transformDataSources(sources: (string | { id: string | number })[] | undefined): string[] {
//   return (
//     sources?.map((source) => {
//       if (typeof source === 'object' && source !== null && 'id' in source) {
//         return String(source.id);
//       }
//       return String(source);
//     }) || []
//   );
// }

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

  // Watch the plotType field specifically
  const plotType = watch('plotType') ?? '';

  // Log plotType changes
  useEffect(() => {
    console.log('plotType changed to:', plotType);
  }, [plotType]);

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

  // const plotData = [
  //   { Mes: 'Ene', 2024: 5, 2025: 8 },
  //   { Mes: 'Feb', 2024: 10, 2025: 6 },
  //   { Mes: 'Mar', 2024: 7, 2025: 12 },
  //   { Mes: 'April', 2024: 11, 2025: 15 },
  // ];
  // const configuration = {
  //   title: 'Distribución de Ventas por Mes',
  //   categories: 'Mes',
  //   values: '[2024, 2025]',
  // };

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
    },
    {
      building_id: 746931020,
      suggested_refurbishment: 0,
      initial_uv: 286.456789,
      initial_ec: 329.123456,
      initial_enh: 1287.890123,
      initial_co2: 1118.456789,
      updated_uv: 157.234567,
      updated_ec: 481.678912,
      updated_enh: 734.56789,
      updated_co2: 1318.456789,
      cost: 15765432.109876,
      quadkey: '033111131320020123',
    },
    {
      building_id: 746931021,
      suggested_refurbishment: 1,
      initial_uv: 259.123456,
      initial_ec: 306.789123,
      initial_enh: 1181.234567,
      initial_co2: 1051.234567,
      updated_uv: 140.789123,
      updated_ec: 442.345678,
      updated_enh: 697.890123,
      updated_co2: 1221.234567,
      cost: 14632109.876543,
      quadkey: '033111131320021234',
    },
    {
      building_id: 746931022,
      suggested_refurbishment: 0,
      initial_uv: 281.678912,
      initial_ec: 324.456789,
      initial_enh: 1263.456789,
      initial_co2: 1099.123456,
      updated_uv: 152.123456,
      updated_ec: 477.234567,
      updated_enh: 719.123456,
      updated_co2: 1293.456789,
      cost: 15410987.654321,
      quadkey: '033111131320022345',
    },
    {
      building_id: 746931023,
      suggested_refurbishment: 1,
      initial_uv: 253.456789,
      initial_ec: 303.123456,
      initial_enh: 1171.234567,
      initial_co2: 1041.234567,
      updated_uv: 138.456789,
      updated_ec: 437.890123,
      updated_enh: 693.456789,
      updated_co2: 1207.890123,
      cost: 14309876.54321,
      quadkey: '033111131320023456',
    },
    {
      building_id: 746931024,
      suggested_refurbishment: 0,
      initial_uv: 276.789123,
      initial_ec: 322.345678,
      initial_enh: 1257.890123,
      initial_co2: 1091.234567,
      updated_uv: 150.678912,
      updated_ec: 470.123456,
      updated_enh: 718.234567,
      updated_co2: 1273.456789,
      cost: 15198765.432109,
      quadkey: '033111131320024567',
    },
    {
      building_id: 746931025,
      suggested_refurbishment: 1,
      initial_uv: 266.234567,
      initial_ec: 311.678912,
      initial_enh: 1204.56789,
      initial_co2: 1067.890123,
      updated_uv: 144.123456,
      updated_ec: 450.234567,
      updated_enh: 705.678912,
      updated_co2: 1243.456789,
      cost: 14187654.321098,
      quadkey: '033111131320025678',
    },
    {
      building_id: 746931026,
      suggested_refurbishment: 0,
      initial_uv: 287.123456,
      initial_ec: 328.456789,
      initial_enh: 1286.234567,
      initial_co2: 1116.789123,
      updated_uv: 156.345678,
      updated_ec: 480.678912,
      updated_enh: 733.456789,
      updated_co2: 1316.789123,
      cost: 15876543.210987,
      quadkey: '033111131320026789',
    },
    {
      building_id: 746931027,
      suggested_refurbishment: 1,
      initial_uv: 257.678912,
      initial_ec: 306.123456,
      initial_enh: 1179.123456,
      initial_co2: 1053.456789,
      updated_uv: 139.56789,
      updated_ec: 441.789123,
      updated_enh: 698.123456,
      updated_co2: 1223.456789,
      cost: 14643210.987654,
      quadkey: '033111131320027890',
    },
    {
      building_id: 746931028,
      suggested_refurbishment: 0,
      initial_uv: 283.456789,
      initial_ec: 325.678912,
      initial_enh: 1264.56789,
      initial_co2: 1101.234567,
      updated_uv: 153.123456,
      updated_ec: 477.345678,
      updated_enh: 720.56789,
      updated_co2: 1294.56789,
      cost: 15432109.876543,
      quadkey: '033111131320028901',
    },
    {
      building_id: 746931029,
      suggested_refurbishment: 1,
      initial_uv: 254.123456,
      initial_ec: 303.456789,
      initial_enh: 1172.345678,
      initial_co2: 1043.456789,
      updated_uv: 138.789123,
      updated_ec: 438.123456,
      updated_enh: 694.56789,
      updated_co2: 1209.123456,
      cost: 14321098.765432,
      quadkey: '033111131320029012',
    },
    {
      building_id: 746931030,
      suggested_refurbishment: 0,
      initial_uv: 278.56789,
      initial_ec: 323.123456,
      initial_enh: 1259.123456,
      initial_co2: 1093.456789,
      updated_uv: 151.234567,
      updated_ec: 471.789123,
      updated_enh: 719.123456,
      updated_co2: 1275.678912,
      cost: 15209876.54321,
      quadkey: '033111131320030123',
    },
    {
      building_id: 746931031,
      suggested_refurbishment: 1,
      initial_uv: 267.345678,
      initial_ec: 312.789123,
      initial_enh: 1205.678912,
      initial_co2: 1069.123456,
      updated_uv: 144.56789,
      updated_ec: 451.234567,
      updated_enh: 706.789123,
      updated_co2: 1245.123456,
      cost: 14198765.432109,
      quadkey: '033111131320031234',
    },
    {
      building_id: 746931032,
      suggested_refurbishment: 0,
      initial_uv: 286.789123,
      initial_ec: 329.234567,
      initial_enh: 1287.456789,
      initial_co2: 1118.123456,
      updated_uv: 156.123456,
      updated_ec: 480.56789,
      updated_enh: 734.123456,
      updated_co2: 1317.890123,
      cost: 15865432.109876,
      quadkey: '033111131320032345',
    },
    {
      building_id: 746931033,
      suggested_refurbishment: 1,
      initial_uv: 258.234567,
      initial_ec: 306.56789,
      initial_enh: 1180.123456,
      initial_co2: 1052.345678,
      updated_uv: 140.456789,
      updated_ec: 442.123456,
      updated_enh: 698.456789,
      updated_co2: 1222.345678,
      cost: 14632109.876543,
      quadkey: '033111131320033456',
    },
    {
      building_id: 746931034,
      suggested_refurbishment: 0,
      initial_uv: 282.123456,
      initial_ec: 324.789123,
      initial_enh: 1264.56789,
      initial_co2: 1100.123456,
      updated_uv: 152.789123,
      updated_ec: 477.456789,
      updated_enh: 720.123456,
      updated_co2: 1294.56789,
      cost: 15410987.654321,
      quadkey: '033111131320034567',
    },
    {
      building_id: 746931035,
      suggested_refurbishment: 1,
      initial_uv: 253.56789,
      initial_ec: 303.234567,
      initial_enh: 1172.345678,
      initial_co2: 1042.345678,
      updated_uv: 138.123456,
      updated_ec: 438.56789,
      updated_enh: 694.123456,
      updated_co2: 1208.456789,
      cost: 14309876.54321,
      quadkey: '033111131320035678',
    },
    {
      building_id: 746931036,
      suggested_refurbishment: 0,
      initial_uv: 279.123456,
      initial_ec: 323.456789,
      initial_enh: 1260.123456,
      initial_co2: 1094.56789,
      updated_uv: 151.56789,
      updated_ec: 472.123456,
      updated_enh: 719.56789,
      updated_co2: 1276.123456,
      cost: 15209876.54321,
      quadkey: '033111131320036789',
    },
    {
      building_id: 746931037,
      suggested_refurbishment: 1,
      initial_uv: 268.456789,
      initial_ec: 312.123456,
      initial_enh: 1206.789123,
      initial_co2: 1070.123456,
      updated_uv: 144.789123,
      updated_ec: 451.56789,
      updated_enh: 707.123456,
      updated_co2: 1246.789123,
      cost: 14209876.54321,
      quadkey: '033111131320037890',
    },
    {
      building_id: 746931038,
      suggested_refurbishment: 0,
      initial_uv: 287.234567,
      initial_ec: 329.56789,
      initial_enh: 1288.123456,
      initial_co2: 1119.123456,
      updated_uv: 156.456789,
      updated_ec: 481.234567,
      updated_enh: 735.123456,
      updated_co2: 1319.123456,
      cost: 15876543.210987,
      quadkey: '033111131320038901',
    },
    {
      building_id: 746931039,
      suggested_refurbishment: 1,
      initial_uv: 258.789123,
      initial_ec: 306.234567,
      initial_enh: 1181.456789,
      initial_co2: 1053.456789,
      updated_uv: 140.123456,
      updated_ec: 442.789123,
      updated_enh: 698.456789,
      updated_co2: 1223.456789,
      cost: 14643210.987654,
      quadkey: '033111131320039012',
    },
    {
      building_id: 746931040,
      suggested_refurbishment: 0,
      initial_uv: 282.456789,
      initial_ec: 325.123456,
      initial_enh: 1265.234567,
      initial_co2: 1101.456789,
      updated_uv: 152.345678,
      updated_ec: 477.890123,
      updated_enh: 720.234567,
      updated_co2: 1295.123456,
      cost: 15432109.876543,
      quadkey: '033111131320040123',
    },
    {
      building_id: 746931041,
      suggested_refurbishment: 1,
      initial_uv: 254.123456,
      initial_ec: 303.456789,
      initial_enh: 1172.56789,
      initial_co2: 1043.456789,
      updated_uv: 138.789123,
      updated_ec: 438.123456,
      updated_enh: 694.56789,
      updated_co2: 1209.123456,
      cost: 14321098.765432,
      quadkey: '033111131320041234',
    },
    {
      building_id: 746931042,
      suggested_refurbishment: 0,
      initial_uv: 279.56789,
      initial_ec: 323.789123,
      initial_enh: 1260.456789,
      initial_co2: 1095.123456,
      updated_uv: 151.234567,
      updated_ec: 472.345678,
      updated_enh: 719.123456,
      updated_co2: 1276.789123,
      cost: 15209876.54321,
      quadkey: '033111131320042345',
    },
    {
      building_id: 746931043,
      suggested_refurbishment: 1,
      initial_uv: 268.789123,
      initial_ec: 312.456789,
      initial_enh: 1207.123456,
      initial_co2: 1071.234567,
      updated_uv: 145.123456,
      updated_ec: 451.789123,
      updated_enh: 707.456789,
      updated_co2: 1247.123456,
      cost: 14209876.54321,
      quadkey: '033111131320043456',
    },
    {
      building_id: 746931044,
      suggested_refurbishment: 0,
      initial_uv: 287.456789,
      initial_ec: 329.789123,
      initial_enh: 1288.456789,
      initial_co2: 1119.456789,
      updated_uv: 156.789123,
      updated_ec: 481.456789,
      updated_enh: 735.456789,
      updated_co2: 1319.456789,
      cost: 15876543.210987,
      quadkey: '033111131320044567',
    },
    {
      building_id: 746931045,
      suggested_refurbishment: 1,
      initial_uv: 258.123456,
      initial_ec: 306.123456,
      initial_enh: 1181.789123,
      initial_co2: 1053.789123,
      updated_uv: 140.456789,
      updated_ec: 442.123456,
      updated_enh: 698.789123,
      updated_co2: 1223.789123,
      cost: 14643210.987654,
      quadkey: '033111131320045678',
    },
    {
      building_id: 746931046,
      suggested_refurbishment: 0,
      initial_uv: 282.789123,
      initial_ec: 325.456789,
      initial_enh: 1265.789123,
      initial_co2: 1101.789123,
      updated_uv: 152.789123,
      updated_ec: 477.789123,
      updated_enh: 720.789123,
      updated_co2: 1295.789123,
      cost: 15432109.876543,
      quadkey: '033111131320046789',
    },
    {
      building_id: 746931047,
      suggested_refurbishment: 1,
      initial_uv: 254.456789,
      initial_ec: 303.789123,
      initial_enh: 1172.789123,
      initial_co2: 1043.789123,
      updated_uv: 138.789123,
      updated_ec: 438.456789,
      updated_enh: 694.789123,
      updated_co2: 1209.789123,
      cost: 14321098.765432,
      quadkey: '033111131320047890',
    },
    {
      building_id: 746931048,
      suggested_refurbishment: 0,
      initial_uv: 279.789123,
      initial_ec: 324.123456,
      initial_enh: 1260.789123,
      initial_co2: 1095.789123,
      updated_uv: 151.456789,
      updated_ec: 472.789123,
      updated_enh: 719.789123,
      updated_co2: 1276.789123,
      cost: 15209876.54321,
      quadkey: '033111131320048901',
    },
    {
      building_id: 746931049,
      suggested_refurbishment: 1,
      initial_uv: 269.123456,
      initial_ec: 312.789123,
      initial_enh: 1207.789123,
      initial_co2: 1071.789123,
      updated_uv: 145.456789,
      updated_ec: 451.789123,
      updated_enh: 707.789123,
      updated_co2: 1247.789123,
      cost: 14209876.54321,
      quadkey: '033111131320049012',
    },
    {
      building_id: 746931050,
      suggested_refurbishment: 0,
      initial_uv: 287.789123,
      initial_ec: 330.123456,
      initial_enh: 1288.789123,
      initial_co2: 1119.789123,
      updated_uv: 157.123456,
      updated_ec: 481.789123,
      updated_enh: 735.789123,
      updated_co2: 1319.789123,
      cost: 15876543.210987,
      quadkey: '033111131320050123',
    },
  ];
  const plotCategories = watch('configuration.categories');
  const plotValues = watch('configuration.values');
  const plotTitle = watch('name') || 'Vista previa del gráfico';

  const configuration = {
    title: plotTitle,
    categories: plotCategories || '',
    values: plotValues || '',
    barStyle: watch('configuration.barStyle') || 'VERTICAL',
    interval: watch('configuration.interval') || 10,
    minValue: watch('configuration.minValue'),
    maxValue: watch('configuration.maxValue'),
    histogramStyle: 'HORIZONTAL',
  };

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
  ];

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

  // const { title, data } = getBarDiagramData(configuration, plotData);

  return (
    <Box
      component="form"
      sx={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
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
              <Box sx={{ marginBottom: 2, padding: '0px 16px 16px 16px' }}>
                <Box sx={{ display: 'flex', gap: 2, marginBottom: 2 }}>
                  <Box width="50%">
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
                  {plotType === PlotType.BAR_DIAGRAM && (
                    <Box width="50%">
                      <PVSelect
                        name="configuration.barStyle"
                        control={control as Control<PlotsFormData>}
                        label={t(`${TRANSLATION_PREFIX}.fields.barStyle`)}
                        options={[
                          { label: t(`${TRANSLATION_PREFIX}.fields.vertical`), value: 'VERTICAL' },
                          {
                            label: t(`${TRANSLATION_PREFIX}.fields.horizontal`),
                            value: 'HORIZONTAL',
                          },
                        ]}
                        rules={{ required: t('common.required_field') }}
                        textFieldProps={{
                          fullWidth: true,
                          InputProps: { className: 'input-style' },
                          placeholder: t(`${TRANSLATION_PREFIX}.placeholders.barStyle`),
                        }}
                      />
                    </Box>
                  )}
                  {plotType === PlotType.HISTOGRAM && (
                    <Box width="50%">
                      <PVSelect
                        name="configuration.histogramStyle"
                        control={control as Control<PlotsFormData>}
                        label={t(`${TRANSLATION_PREFIX}.fields.histogramStyle`)}
                        options={[
                          {
                            label: t(`${TRANSLATION_PREFIX}.fields.vertical`),
                            value: 'VERTICAL',
                          },
                          {
                            label: t(`${TRANSLATION_PREFIX}.fields.horizontal`),
                            value: 'HORIZONTAL',
                          },
                        ]}
                        rules={{ required: t('common.required_field') }}
                        textFieldProps={{
                          fullWidth: true,
                          InputProps: { className: 'input-style' },
                          placeholder: t(`${TRANSLATION_PREFIX}.placeholders.barStyle`),
                        }}
                      />
                    </Box>
                  )}
                </Box>
                <Box sx={{ display: 'flex', gap: 2 }}>
                  {plotType !== PlotType.HISTOGRAM && (
                    <Box width="50%">
                      <PVSelect
                        name="configuration.categories"
                        control={control as Control<PlotsFormData>}
                        // label={t(`${TRANSLATION_PREFIX}.fields.plotType`)}
                        label="Categories"
                        options={properties.map((prop) => ({ label: prop, value: prop }))}
                        rules={{ required: t('common.required_field') }}
                        textFieldProps={{
                          fullWidth: true,
                          InputProps: { className: 'input-style' },
                          // placeholder: t(`${TRANSLATION_PREFIX}.placeholders.plotType`),
                        }}
                      />
                    </Box>
                  )}

                  <Box width="50%">
                    <PVSelect
                      name="configuration.values"
                      control={control as Control<PlotsFormData>}
                      // label={t(`${TRANSLATION_PREFIX}.fields.plotType`)}
                      label="Values"
                      options={properties.map((prop) => ({ label: prop, value: prop }))}
                      rules={{ required: t('common.required_field') }}
                      textFieldProps={{
                        fullWidth: true,
                        InputProps: { className: 'input-style' },
                        // placeholder: t(`${TRANSLATION_PREFIX}.placeholders.plotType`),
                      }}
                    />
                  </Box>
                  {plotType === PlotType.HISTOGRAM && (
                    <Box width="50%">
                      <PVTextField
                        name="configuration.interval"
                        control={control as Control<PlotsFormData>}
                        label={t(`${TRANSLATION_PREFIX}.fields.interval`)}
                        type="number"
                        // rules={{
                        //   required: t('common.required_field'),
                        //   validate: async (value) => {
                        //     try {
                        //       const isUnique = await validator(value);
                        //       return isUnique || t(`${TRANSLATION_PREFIX}.errors.nameExists`);
                        //     } catch (error) {
                        //       return t('common.apiError');
                        //     }
                        //   },
                        // }}
                        muiProps={{
                          InputProps: { className: 'input-style' },
                        }}
                      />
                    </Box>
                  )}
                </Box>
                {plotType === PlotType.HISTOGRAM && (
                  <Box sx={{ display: 'flex', gap: 2, marginTop: '16px' }}>
                    <Box width="50%">
                      <PVTextField
                        name="configuration.minValue"
                        control={control as Control<PlotsFormData>}
                        // label={t(`${TRANSLATION_PREFIX}.fields.minValue`)}
                        label="Min Value"
                        type="number"
                        // rules={{
                        //   required: t('common.required_field'),
                        //   validate: async (value) => {
                        //     try {
                        //       const isUnique = await validator(value);
                        //       return isUnique || t(`${TRANSLATION_PREFIX}.errors.nameExists`);
                        //     } catch (error) {
                        //       return t('common.apiError');
                        //     }
                        //   },
                        // }}
                        muiProps={{
                          InputProps: { className: 'input-style' },
                        }}
                      />
                    </Box>
                    <Box width="50%">
                      <PVTextField
                        name="configuration.maxValue"
                        control={control as Control<PlotsFormData>}
                        // label={t(`${TRANSLATION_PREFIX}.fields.minValue`)}
                        label="Max Value"
                        type="number"
                        // rules={{
                        //   required: t('common.required_field'),
                        //   validate: async (value) => {
                        //     try {
                        //       const isUnique = await validator(value);
                        //       return isUnique || t(`${TRANSLATION_PREFIX}.errors.nameExists`);
                        //     } catch (error) {
                        //       return t('common.apiError');
                        //     }
                        //   },
                        // }}
                        muiProps={{
                          InputProps: { className: 'input-style' },
                        }}
                      />
                    </Box>
                  </Box>
                  // <Box width="50%">
                  //   <PVTextField
                  //     name="configuration.minValue"
                  //     control={control as Control<PlotsFormData>}
                  //     // label={t(`${TRANSLATION_PREFIX}.fields.minValue`)}
                  //     label="Min Value"
                  //     type="number"
                  //     // rules={{
                  //     //   required: t('common.required_field'),
                  //     //   validate: async (value) => {
                  //     //     try {
                  //     //       const isUnique = await validator(value);
                  //     //       return isUnique || t(`${TRANSLATION_PREFIX}.errors.nameExists`);
                  //     //     } catch (error) {
                  //     //       return t('common.apiError');
                  //     //     }
                  //     //   },
                  //     // }}
                  //     muiProps={{
                  //       InputProps: { className: 'input-style' },
                  //     }}
                  //   />
                  //   <PVTextField
                  //     name="configuration.maxValue"
                  //     control={control as Control<PlotsFormData>}
                  //     // label={t(`${TRANSLATION_PREFIX}.fields.minValue`)}
                  //     label="Max Value"
                  //     type="number"
                  //     // rules={{
                  //     //   required: t('common.required_field'),
                  //     //   validate: async (value) => {
                  //     //     try {
                  //     //       const isUnique = await validator(value);
                  //     //       return isUnique || t(`${TRANSLATION_PREFIX}.errors.nameExists`);
                  //     //     } catch (error) {
                  //     //       return t('common.apiError');
                  //     //     }
                  //     //   },
                  //     // }}
                  //     muiProps={{
                  //       InputProps: { className: 'input-style' },
                  //     }}
                  //   />
                  // </Box>
                )}
              </Box>
            </Accordion>
          </Box>

          <FormButtons
            onCancel={onCancel}
            onSave={handleSubmit(handleFormSubmit)}
            isLoading={actualIsSubmitting}
            isSubmitDisabled={isSubmitDisabled}
          />
        </Box>
        {/* Right Side - Plot Preview */}
        <Box
          sx={{ flex: '1 1 50%', height: '100%', backgroundColor: '#f6f8fa', borderRadius: '8px' }}
        >
          <PlotPreview data={plotData} configuration={configuration} plotType={plotType} />
        </Box>
      </Box>
      <Accordion className="accordion-style">
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography sx={{ margin: '0px' }}>
            {/* {t(`${TRANSLATION_PREFIX}.sections.plotInformation`)} */}
            Details
          </Typography>
        </AccordionSummary>
        <Box sx={{ paddingRight: '16px', paddingLeft: '16px' }}>
          <PVDataGrid
            variants={{ scope: 'crud' }}
            rows={plotData.map((row, index) => ({ id: index, ...row }))}
            columns={customAlignedColumns}
            checkboxSelection={false}
            disableRowSelectionOnClick
            testId="plot-data-grid"
          />
        </Box>
      </Accordion>
      {/* <PVDialog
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
      /> */}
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

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, Typography } from '@mui/material';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { Control, SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import '../../assets/styles/components.scss';
import FormButtons from '../../components/Forms/FormButtons';
import { FormComponentRenderProps } from '../../components/Forms/FormManager';
import PVTextField from '../../components/Forms/PVTextField';
import isDecimalPlacesValid from '../../components/Forms/validations/isDecimalPlacesValid';
import isLessThan from '../../components/Forms/validations/isLessThan';
import usePairedValidation from '../../components/Forms/validations/usePairedValidation';
import PVDataSelect from '../../components/PVDataSelect/PVDataSelect';
import PVDialog from '../../components/PVDialog/PVDialog';
import { MAX_LENGTH_FIELDS } from '../../config/config.const';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { useValidateUnique } from '../../hooks/useValidateUnique';
import { MunicipalitiesModel } from '../../models/municipalities.model';
import { IApiService } from '../../services/api/IApiService';

export interface MunicipalitiesFormData {
  name: string;
  region: string;
  geographicalBoundary: {
    minLatitude: number;
    minLongitude: number;
    maxLatitude: number;
    maxLongitude: number;
  };
  dataSources: string[]; // Array of UUIDs
}

interface MunicipalitiesFormProps {
  readonly initialData?: Partial<MunicipalitiesFormData>;
  readonly onSubmit: SubmitHandler<MunicipalitiesFormData>;
  readonly onCancel: () => void;
  readonly isLoading: boolean;
  readonly onChange?: (formData: MunicipalitiesFormData) => void;
}

function transformDataSources(sources: (string | { id: string | number })[] | undefined): string[] {
  return (
    sources?.map((source) => {
      if (typeof source === 'object' && source !== null && 'id' in source) {
        return String(source.id);
      }
      return String(source);
    }) ?? []
  );
}

function MunicipalitiesForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
}: MunicipalitiesFormProps): React.ReactElement {
  const { t } = useTranslation();
  const apiService: IApiService = useContext(ApiServiceContext)!;

  const TRANSLATION_PREFIX = 'domains.municipalities';

  const isEditContext: boolean = !!initialData && 'name' in initialData;

  const { validator, isValidating } = useValidateUnique<MunicipalitiesModel>({
    apiService,
    resourceName: 'municipalities',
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
  } = useForm<MunicipalitiesFormData>({
    mode: 'onBlur',
    defaultValues: {
      name: initialData?.name ?? '',
      region: initialData?.region ?? '',
      geographicalBoundary: {
        minLatitude: initialData?.geographicalBoundary?.minLatitude ?? 0,
        minLongitude: initialData?.geographicalBoundary?.minLongitude ?? 0,
        maxLatitude: initialData?.geographicalBoundary?.maxLatitude ?? 0,
        maxLongitude: initialData?.geographicalBoundary?.maxLongitude ?? 0,
      },
      dataSources: transformDataSources(initialData?.dataSources),
    },
  });

  useEffect(() => {
    const subscription = watch((value) => {
      if (onChange) {
        onChange(value as MunicipalitiesFormData);
      }
    });
    return () => subscription.unsubscribe();
  }, [onChange, watch]);

  useEffect(() => {
    reset({
      name: initialData?.name ?? '',
      region: initialData?.region ?? '',
      geographicalBoundary: {
        minLatitude: initialData?.geographicalBoundary?.minLatitude ?? 0,
        minLongitude: initialData?.geographicalBoundary?.minLongitude ?? 0,
        maxLatitude: initialData?.geographicalBoundary?.maxLatitude ?? 0,
        maxLongitude: initialData?.geographicalBoundary?.maxLongitude ?? 0,
      },
      dataSources: transformDataSources(initialData?.dataSources),
    });
  }, [initialData, reset]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState || isValidating;

  const latErrorMsg = t('common.max_must_be_greater_than_min');
  const validationHooks = usePairedValidation({
    leftFieldName: 'geographicalBoundary.minLatitude',
    rightFieldName: 'geographicalBoundary.maxLatitude',
    comparisonFn: isLessThan,
    errorMessage: latErrorMsg,
    getValues,
  });
  const { validateLeft: validateMinLatitude, validateRight: validateMaxLatitude } = validationHooks;

  const longErrorMsg = t('common.max_must_be_greater_than_min');
  const longValidationHooks = usePairedValidation({
    leftFieldName: 'geographicalBoundary.minLongitude',
    rightFieldName: 'geographicalBoundary.maxLongitude',
    comparisonFn: isLessThan,
    errorMessage: longErrorMsg,
    getValues,
  });
  const { validateLeft: validateMinLong, validateRight: validateMaxLong } = longValidationHooks;

  const [showConfirmationDialog, setShowConfirmationDialog] = useState<boolean>(false);
  const originalDataSourcesRef = useRef<string[]>([]);

  useEffect(() => {
    if (initialData?.dataSources) {
      originalDataSourcesRef.current = transformDataSources(initialData.dataSources);
    }
  }, [initialData]);

  const handleValidateBeforeSave = async (): Promise<boolean> => {
    const isValid = await trigger();
    return isValid;
  };

  const handleActualSubmit: SubmitHandler<MunicipalitiesFormData> = (data) => {
    const transformedData = {
      name: data.name,
      region: data.region,
      geographicalBoundary: {
        minLatitude: Number(data.geographicalBoundary.minLatitude),
        minLongitude: Number(data.geographicalBoundary.minLongitude),
        maxLatitude: Number(data.geographicalBoundary.maxLatitude),
        maxLongitude: Number(data.geographicalBoundary.maxLongitude),
      },
      dataSources: transformDataSources(data.dataSources),
    };
    onSubmit(transformedData);
  };

  const handleFormSubmit: SubmitHandler<MunicipalitiesFormData> = (data) => {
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
    <Box component="form" data-testid="municipality-form">
      <Accordion className="accordion-style" defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>{t(`${TRANSLATION_PREFIX}.sections.municipalityInformation`)}</Typography>
        </AccordionSummary>

        <Box
          sx={{
            maxWidth: '402px',
            paddingLeft: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <PVTextField
            name="name"
            control={control as Control<MunicipalitiesFormData>}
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
          <PVTextField
            name="region"
            control={control as Control<MunicipalitiesFormData>}
            label={t(`${TRANSLATION_PREFIX}.fields.region`)}
            rules={{
              required: t('common.required_field'),
              maxLength: {
                value: MAX_LENGTH_FIELDS.MEDIUM,
                message: t('common.max_length_field', { value: MAX_LENGTH_FIELDS.MEDIUM }),
              },
            }}
            muiProps={{
              InputProps: {
                className: 'input-style',
                inputProps: { maxLength: MAX_LENGTH_FIELDS.MEDIUM + 1 },
                sx: { marginBottom: '16px' },
              },
            }}
            onChange={() => trigger('geographicalBoundary.maxLatitude')}
          />
        </Box>
      </Accordion>

      <Accordion className="accordion-style" defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>{t(`${TRANSLATION_PREFIX}.sections.associatedDataSources`)}</Typography>
        </AccordionSummary>
        <Box sx={{ paddingLeft: '16px', paddingRight: '16px', paddingBottom: '16px' }}>
          <PVDataSelect
            name="dataSources"
            control={control as Control<MunicipalitiesFormData>}
            label={t(`${TRANSLATION_PREFIX}.fields.dataSources`)}
            DOMAIN="dataSources"
            width="100%"
            placeholder={t(`${TRANSLATION_PREFIX}.placeholders.dataSources`)}
            defaultValue={initialData?.dataSources ?? []}
          />
        </Box>
      </Accordion>

      <Accordion className="accordion-style" defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>{t(`${TRANSLATION_PREFIX}.sections.geographicalBoundary`)}</Typography>
        </AccordionSummary>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, paddingLeft: '16px' }}>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVTextField
              name="geographicalBoundary.minLatitude"
              control={control as Control<MunicipalitiesFormData>}
              label={t(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLatitude`)}
              type="number"
              rules={{
                required: t('common.required_field'),
                min: { value: -90, message: t('common.invalid') },
                max: { value: 90, message: t('common.invalid') },
                validate: {
                  paired: validateMinLatitude,
                  decimalPlaces: (value) => isDecimalPlacesValid(value, 6) || t('common.invalid'),
                },
              }}
              muiProps={{
                InputProps: {
                  className: 'input-style number-input-style',
                },
                sx: { marginBottom: '16px' },
              }}
              onChange={() => trigger('geographicalBoundary.maxLatitude')}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVTextField
              name="geographicalBoundary.maxLatitude"
              control={control as Control<MunicipalitiesFormData>}
              label={t(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLatitude`)}
              type="number"
              rules={{
                required: t('common.required_field'),
                min: { value: -90, message: t('common.invalid') },
                max: { value: 90, message: t('common.invalid') },
                validate: {
                  paired: validateMaxLatitude,
                  decimalPlaces: (value) => isDecimalPlacesValid(value, 6) || t('common.invalid'),
                },
              }}
              muiProps={{
                InputProps: {
                  className: 'input-style number-input-style',
                },
                sx: { marginBottom: '16px' },
              }}
              onChange={() => trigger('geographicalBoundary.minLatitude')}
            />
          </Box>
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, paddingLeft: '16px' }}>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVTextField
              name="geographicalBoundary.minLongitude"
              control={control as Control<MunicipalitiesFormData>}
              label={t(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.minLongitude`)}
              type="number"
              rules={{
                required: t('common.required_field'),
                min: { value: -180, message: t('common.invalid') },
                max: { value: 180, message: t('common.invalid') },
                validate: {
                  paired: validateMinLong,
                  decimalPlaces: (value) => isDecimalPlacesValid(value, 6) || t('common.invalid'),
                },
              }}
              muiProps={{
                InputProps: {
                  className: 'input-style number-input-style',
                },
                sx: { marginBottom: '16px' },
              }}
              onChange={() => trigger('geographicalBoundary.maxLongitude')}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVTextField
              name="geographicalBoundary.maxLongitude"
              control={control as Control<MunicipalitiesFormData>}
              label={t(`${TRANSLATION_PREFIX}.fields.geographicalBoundary.maxLongitude`)}
              type="number"
              rules={{
                required: t('common.required_field'),
                min: { value: -180, message: t('common.invalid') },
                max: { value: 180, message: t('common.invalid') },
                validate: {
                  paired: validateMaxLong,
                  decimalPlaces: (value) => isDecimalPlacesValid(value, 6) || t('common.invalid'),
                },
              }}
              muiProps={{
                InputProps: {
                  className: 'input-style number-input-style',
                },
              }}
              onChange={() => trigger('geographicalBoundary.minLongitude')}
            />
          </Box>
        </Box>
      </Accordion>

      <FormButtons
        onCancel={onCancel}
        onSave={handleSubmit(handleFormSubmit)}
        isLoading={actualIsSubmitting}
        isSubmitDisabled={isSubmitDisabled}
        onValidate={handleValidateBeforeSave}
      />

      <PVDialog
        open={showConfirmationDialog}
        title={t('common.confirmation')}
        content={t('domains.municipalities.confirmation.dataSourcesModified')}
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

MunicipalitiesForm.defaultProps = {
  initialData: {
    name: '',
    region: '',
    geographicalBoundary: { minLatitude: 0, minLongitude: 0, maxLatitude: 0, maxLongitude: 0 },
    dataSources: [],
  },
  onChange: () => {},
};

export function MunicipalitiesFormAdapter({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
}: Readonly<FormComponentRenderProps<MunicipalitiesFormData>>): React.ReactElement {
  return (
    <MunicipalitiesForm
      initialData={initialData}
      onSubmit={onSubmit}
      onCancel={onCancel}
      isLoading={isLoading}
      onChange={onChange}
    />
  );
}

export default MunicipalitiesForm;

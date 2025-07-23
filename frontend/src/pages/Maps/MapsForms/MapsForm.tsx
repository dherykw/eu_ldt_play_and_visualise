import { Box, Typography } from '@mui/material';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import React, { useContext, useEffect, useState } from 'react';
import { SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { MapsModel, MapsFormData } from '../../../models/maps.model';
import { IApiService } from '../../../services/api/IApiService';
import { ApiServiceContext } from '../../../context/ApiServiceContext';
import { useValidateUnique } from '../../../hooks/useValidateUnique';
import { FormComponentRenderProps } from '../../../components/Forms/FormManager';
import '../../../assets/styles/components.scss';
import FormButtons from '../../../components/Forms/FormButtons';
import MapsFormVisualization from './MapsFormVisualization';
import MapsFormToolbar from './MapsFormToolbar';
import MapsFormGeneral from './MapsFormGeneral';

interface MapsFormProps {
  initialData?: Partial<MapsFormData>;
  onSubmit: SubmitHandler<MapsFormData>;
  onCancel: () => void;
  isLoading: boolean;
  onChange?: (formData: MapsFormData) => void;
}

function MapsForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
}: MapsFormProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';
  const apiService: IApiService = useContext(ApiServiceContext)!;

  const isEditContext: boolean = !!initialData && 'name' in initialData;

  const { validator, isValidating } = useValidateUnique<MapsModel>({
    apiService,
    resourceName: 'maps',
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
  } = useForm<MapsFormData>({
    mode: 'onBlur',
    defaultValues: {
      name: initialData?.name || '',
      description: initialData?.description || '',
      data: initialData?.data || '',
      scope: initialData?.scope || 'PRIVATE',
      layers: [],
      plots: [],
    },
  });

  const validateName = async (value: string): Promise<boolean | string> => {
    try {
      const isUnique = await validator(value);
      return isUnique || t(`${TRANSLATION_PREFIX}.errors.nameExists`);
    } catch (error) {
      return t('common.apiError');
    }
  };

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  useEffect(() => {
    const subscription = watch((value) => {
      if (onChange) {
        onChange(value as MapsFormData);
      }
    });
    return () => subscription.unsubscribe();
  }, [onChange, watch]);

  useEffect(() => {
    reset({
      name: initialData?.name || '',
      description: initialData?.description || '',
      data: initialData?.data || '',
      scope: initialData?.scope || 'PRIVATE',
      layers: initialData?.layers || [],
      plots: initialData?.plots || [],
    });
  }, [initialData, reset]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = isEditContext && !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState || isValidating;

  const handleActualSubmit: SubmitHandler<MapsFormData> = (data) => {
    onSubmit(data);
  };

  return (
    <Box sx={{ display: 'flex', height: '100%', width: '100%', minWidth: 0 }}>
      {isSidebarOpen && (
        <Box sx={{ width: '320px', overflowY: 'auto', borderRight: '1px solid #ccc', padding: 2 }}>
          <Box
            sx={{
              width: '320px',
              overflowY: 'auto',
              borderRight: '1px solid #ccc',
              paddingTop: '48px',
              paddingLeft: '16px',
              paddingX: 2,
              paddingBottom: 2,
              position: 'relative',
              backgroundColor: '#f9f9f9',
            }}
          >
            <Box
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                cursor: 'pointer',
                color: 'primary.main',
                fontSize: 14,
                fontWeight: 500,
                zIndex: 1,
              }}
              onClick={() => setIsSidebarOpen(false)}
            >
              <ArrowBackIosNewIcon fontSize="small" />
              <Typography>{t(`${TRANSLATION_PREFIX}.close`)}</Typography>
            </Box>
          </Box>
          <MapsFormGeneral
            control={control}
            onSubmit={handleSubmit(handleActualSubmit)}
            validateName={validateName}
          />
          <FormButtons
            onCancel={onCancel}
            isLoading={actualIsSubmitting}
            isSubmitDisabled={isSubmitDisabled}
          />
        </Box>
      )}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {!isSidebarOpen && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              cursor: 'pointer',
              color: 'primary.main',
              fontSize: 14,
              fontWeight: 500,
            }}
            onClick={() => setIsSidebarOpen(true)}
          >
            <ArrowForwardIosIcon fontSize="small" />
            <Typography>{t(`${TRANSLATION_PREFIX}.open`)}</Typography>
          </Box>
        )}
        <MapsFormToolbar />
        <Box sx={{ flex: 1, position: 'relative' }}>
          <MapsFormVisualization />
        </Box>
      </Box>
    </Box>
  );
}

MapsForm.defaultProps = {
  initialData: {
    name: '',
    scope: 'PRIVATE',
    description: '',
    data: '',
    layers: [],
    plots: [],
  },
  onChange: () => {},
};

export function MapsFormAdapter({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
}: FormComponentRenderProps<MapsFormData>): React.ReactElement {
  return (
    <MapsForm
      initialData={initialData}
      onSubmit={onSubmit}
      onCancel={onCancel}
      isLoading={isLoading}
      onChange={onChange}
    />
  );
}

export default MapsForm;

import { Box, Button } from '@mui/material';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import React, { useContext, useEffect, useState } from 'react';
import { SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { MapsModel, MapsFormData } from '../../../models/maps.model';
import { IApiService } from '../../../services/api/IApiService';
import { ApiServiceContext } from '../../../context/ApiServiceContext';
import { useValidateUnique } from '../../../hooks/useValidateUnique';
import { FormComponentRenderProps } from '../../../components/Forms/FormManager';
import '../../../assets/styles/components.scss';
import MapsFormVisualization from './MapsFormVisualization';
import MapsFormToolbar from './MapsFormToolbar';
import MapsFormGeneral from './MapsFormGeneral';

interface MapsFormProps {
  initialData?: Partial<MapsFormData>;
  onSubmit: SubmitHandler<MapsFormData>;
  onChange?: (formData: MapsFormData) => void;
}

function MapsForm({
  initialData,
  onSubmit,
  onChange,
}: MapsFormProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';
  const apiService: IApiService = useContext(ApiServiceContext)!;

  const isEditContext: boolean = !!initialData && 'name' in initialData;

  const { validator } = useValidateUnique<MapsModel>({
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

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    layers: true,
    plots: true,
  });

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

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

  const handleActualSubmit: SubmitHandler<MapsFormData> = (data) => {
    onSubmit(data);
  };

  return (
    <Box sx={{ display: 'flex', height: '100vh', width: '100%', minWidth: 0 }}>
      {isSidebarOpen && (
        <Box
          sx={{
            width: '320px',
            overflowY: 'auto',
            borderRight: '1px solid #ccc',
            padding: 2,
            position: 'relative',
            backgroundColor: '#ffffffff',
            mt: 1,
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              zIndex: 10,
            }}
          >
            <Button
              onClick={() => setIsSidebarOpen(false)}
              startIcon={<ArrowBackIosNewIcon fontSize="small" />}
            >
              {t(`${TRANSLATION_PREFIX}.close`)}
            </Button>
          </Box>
          <Box sx={{ paddingTop: '32px' }}>
            <MapsFormGeneral
              control={control}
              onSubmit={handleSubmit(handleActualSubmit)}
              validateName={validateName}
              expandedSections={expandedSections}
              onToggleSection={toggleSection}
            />
          </Box>
        </Box>
      )}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <MapsFormToolbar 
          isSidebarOpen={isSidebarOpen}
          onOpenSidebar={() => setIsSidebarOpen(true)} />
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
  onChange,
}: FormComponentRenderProps<MapsFormData>): React.ReactElement {
  return (
    <MapsForm
      initialData={initialData}
      onSubmit={onSubmit}
      onChange={onChange}
    />
  );
}

export default MapsForm;

/* eslint-disable react/jsx-wrap-multilines */
import React, { useContext, useEffect, useState, useRef } from 'react';
import { SubmitHandler, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import '../../../assets/styles/components.scss';
import { MapRef } from 'react-map-gl/maplibre';
import { FormComponentRenderProps } from '../../../components/Forms/FormManager';
import { ApiServiceContext } from '../../../context/ApiServiceContext';
import { useValidateUnique } from '../../../hooks/useValidateUnique';
import { MapsFormData, MapsModel } from '../../../models/maps.model';
import { IApiService } from '../../../services/api/IApiService';
import MapsFormGeneral from './MapsFormGeneral';
import MapsFormLayout from './MapsFormLayout';
import MapsFormToolbar from './MapsFormToolbar';
import MapsFormVisualization from './MapsFormVisualization';

interface MapsFormProps {
  initialData?: Partial<MapsFormData>;
  onSubmit: SubmitHandler<MapsFormData>;
  onChange?: (formData: MapsFormData) => void;
}
interface CapturePromiseRefType {
  resolve: (imageData: string | null) => void;
  reject: (error: string) => void;
}

const URL_API_STYLES = 'https://tiles.openfreemap.org/styles/';

function MapsForm({ initialData, onSubmit, onChange }: MapsFormProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    layers: true,
    plots: true,
  });
  const apiService: IApiService = useContext(ApiServiceContext)!;
  const isEditContext: boolean = !!initialData && 'name' in initialData;

  const [captureTrigger, setCaptureTrigger] = useState(false);
  const mapRef = useRef<MapRef | null>(null);

  const capturePromiseRef = useRef<CapturePromiseRefType | null>(null);

  const { validator } = useValidateUnique<MapsModel>({
    apiService,
    resourceName: 'maps',
    fieldName: 'name',
    initialValue: initialData?.name,
    isEditContext,
  });

  const { control, handleSubmit, reset, watch } = useForm<MapsFormData>({
    mode: 'onBlur',
    defaultValues: {
      name: initialData?.name || '',
      description: initialData?.description || '',
      map_image: initialData?.map_image || '',
      scope: initialData?.scope || 'PRIVATE',
      style: initialData?.style || 'liberty',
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

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const currentStyle = useWatch({
    control,
    name: 'style',
  });

  const mapStyle = `${URL_API_STYLES}${currentStyle || 'liberty'}`;

  const handleMapCaptured = (imageData: string | null, error?: string) => {
    if (capturePromiseRef.current) {
      if (imageData) {
        capturePromiseRef.current.resolve(imageData);
      } else if (error) {
        capturePromiseRef.current.reject(error);
      }
      capturePromiseRef.current = null;
      setCaptureTrigger(false);
    }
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
      map_image: initialData?.map_image || '',
      scope: initialData?.scope || 'PRIVATE',
      style: initialData?.style || 'liberty',
      layers: initialData?.layers || [],
      plots: initialData?.plots || [],
    });
  }, [initialData, reset]);

  const handleActualSubmit: SubmitHandler<MapsFormData> = async (formData) => {
    setCaptureTrigger(true);
    const imageData = await new Promise<string | null>((resolve, reject) => {
      capturePromiseRef.current = { resolve, reject };
    });

    const updatedFormData = { ...formData };
    if (imageData) {
      updatedFormData.map_image = imageData;
    }
    onSubmit(updatedFormData);
  };

  return (
    <MapsFormLayout
      isSidebarOpen={isSidebarOpen}
      onCloseSidebar={() => setIsSidebarOpen(false)}
      sidebarContent={
        <MapsFormGeneral
          control={control}
          onSubmit={handleSubmit(handleActualSubmit)}
          validateName={validateName}
          expandedSections={expandedSections}
          onToggleSection={toggleSection}
        />
      }
      toolbarContent={
        <MapsFormToolbar
          isSidebarOpen={isSidebarOpen}
          onOpenSidebar={() => setIsSidebarOpen(true)}
        />
      }
      visualizationContent={
        <MapsFormVisualization
          id={initialData?.id}
          mapStyle={mapStyle}
          mapRef={mapRef}
          shouldCapture={captureTrigger}
          onMapCaptured={handleMapCaptured}
        />
      }
    />
  );
}

MapsForm.defaultProps = {
  initialData: {
    name: '',
    scope: 'PRIVATE',
    description: '',
    map_image: '',
    style: 'liberty',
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
  return <MapsForm initialData={initialData} onSubmit={onSubmit} onChange={onChange} />;
}

export default MapsForm;

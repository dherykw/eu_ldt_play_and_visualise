/* eslint-disable react/jsx-wrap-multilines */
import React, { useContext, useEffect, useState } from 'react';
import { SubmitHandler, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import '../../../assets/styles/components.scss';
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

function MapsForm({ initialData, onSubmit, onChange }: MapsFormProps): React.ReactElement {
  // const mapStyle = 'https://tiles.openfreemap.org/styles/positron';

  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    layers: true,
    plots: true,
  });
  const apiService: IApiService = useContext(ApiServiceContext)!;
  const isEditContext: boolean = !!initialData && 'name' in initialData;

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
      data: initialData?.data || '',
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

  const mapStyle = `https://tiles.openfreemap.org/styles/${currentStyle || 'liberty'}`;

  useEffect(() => {
    const subscription = watch((value) => {
      console.log('Valor de style:', value);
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
      style: initialData?.style || 'liberty',
      layers: initialData?.layers || [],
      plots: initialData?.plots || [],
    });
  }, [initialData, reset]);

  const handleActualSubmit: SubmitHandler<MapsFormData> = (data) => {
    onSubmit(data);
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
      visualizationContent={<MapsFormVisualization id={initialData?.id} mapStyle={mapStyle} />}
    />
  );
}

MapsForm.defaultProps = {
  initialData: {
    name: '',
    scope: 'PRIVATE',
    description: '',
    data: '',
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

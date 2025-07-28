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
import MapsFormLayer from './MapsFormLayer';
import MapsFormPlot from './MapsFormPlot';

interface MapsFormProps {
  initialData?: Partial<MapsFormData>;
  onSubmit: SubmitHandler<MapsFormData>;
  onCancel: () => void;
  isLoading: boolean;
  onChange?: (formData: MapsFormData) => void;
}

const URL_API_STYLES = 'https://tiles.openfreemap.org/styles/';

function MapsForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
}: MapsFormProps): React.ReactElement {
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

  const [showLayerForm, setShowLayerForm] = useState(false);

  const [showPlotForm, setShowPlotForm] = useState(false);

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
      style: initialData?.style || 'liberty',
      layers: initialData?.layers || [],
      plots: initialData?.plots || [],
    });
  }, [initialData, reset]);

  const layerForm = showLayerForm ? (
    <MapsFormLayer onCancel={() => setShowLayerForm(false)} />
  ) : null;

  const plotForm = showPlotForm ? <MapsFormPlot onCancel={() => setShowPlotForm(false)} /> : null;

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = isEditContext && !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState || isValidating;

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <MapsFormLayout
        isSidebarOpen={isSidebarOpen}
        onCloseSidebar={() => setIsSidebarOpen(false)}
        sidebarContent={
          <MapsFormGeneral
            control={control}
            validateName={validateName}
            expandedSections={expandedSections}
            onToggleSection={toggleSection}
            onAddLayer={() => setShowLayerForm(true)}
            onAddPlot={() => setShowPlotForm(true)}
            layerForm={layerForm}
            plotForm={plotForm}
          />
        }
        toolbarContent={
          <MapsFormToolbar
            isSidebarOpen={isSidebarOpen}
            onOpenSidebar={() => setIsSidebarOpen(true)}
            onCancel={onCancel}
            actualIsSubmitting={actualIsSubmitting}
            isSubmitDisabled={isSubmitDisabled}
          />
        }
        visualizationContent={<MapsFormVisualization id={initialData?.id} mapStyle={mapStyle} />}
      />
    </form>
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

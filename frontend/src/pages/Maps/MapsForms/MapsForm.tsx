import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { SubmitHandler, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { MapRef } from 'react-map-gl/maplibre';
import { useNavigate } from 'react-router-dom';
import '../../../assets/styles/components.scss';
import { FormComponentRenderProps } from '../../../components/Forms/FormManager';
import { LayerConfig, MapError } from '../../../components/Maps/maps.interfaces';
import { APP_ROUTES } from '../../../config/routes.const';
import { ApiServiceContext } from '../../../context/ApiServiceContext';
import { useReadOnly } from '../../../context/ReadOnlyContext';
import { useValidateUnique } from '../../../hooks/useValidateUnique';
import { LayerFormData, MapLayer, MapsFormData, MapsModel } from '../../../models/maps.model';
import { IApiService } from '../../../services/api/IApiService';
import MapsFormLayer from './layers/MapsFormLayer';
import MapsFormGeneral from './MapsFormGeneral';
import MapsFormLayout from './MapsFormLayout';
import MapsFormPlot from './MapsFormPlot';
import MapsFormToolbar from './MapsFormToolbar';
import type { MapsFormVisualizationProps } from './MapsFormVisualization';
import MapsFormVisualization from './MapsFormVisualization';

interface MapsFormProps {
  readonly initialData?: Partial<MapsFormData>;
  readonly onSubmit: SubmitHandler<MapsFormData>;
  readonly onCancel: () => void;
  readonly isLoading: boolean;
  readonly onChange?: (formData: MapsFormData) => void;
}
interface CapturePromiseRefType {
  resolve: (imageData: string | null) => void;
  reject: (error: string) => void;
}

const URL_API_STYLES = 'https://tiles.openfreemap.org/styles/';

function MapsForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
}: MapsFormProps): React.ReactElement {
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
  const [mapErrorsFromController, setMapErrorsFromController] = useState<MapError[]>([]);

  const capturePromiseRef = useRef<CapturePromiseRefType | null>(null);
  const { isReadOnly } = useReadOnly();

  const navigate = useNavigate();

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
      name: initialData?.name ?? '',
      description: initialData?.description ?? '',
      map_image: initialData?.map_image ?? '',
      scope: initialData?.scope ?? 'PRIVATE',
      style_url: initialData?.style_url ?? 'liberty',
      layers: initialData?.layers ?? [],
      plots: initialData?.plots ?? [],
    },
  });

  const {
    control: layerControl,
    handleSubmit: handleLayerSubmit,
    reset: resetLayerForm,
  } = useForm<LayerFormData>({
    mode: 'onBlur',
    defaultValues: {
      id: '',
      configuration: {
        name: '',
      },
    },
  });

  const { fields: layerFields, append: appendLayer } = useFieldArray({
    control,
    name: 'layers',
    keyName: 'rhfId',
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
    name: 'style_url',
  });

  const mapStyle = `${URL_API_STYLES}${currentStyle || 'liberty'}`;

  const [showLayerForm, setShowLayerForm] = useState(false);

  const [showPlotForm, setShowPlotForm] = useState(false);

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

  const onShowCancel = () => {
    navigate(APP_ROUTES.MAPS_VISUALISATION);
  };

  const handleMapControllerErrors = useCallback(
    (errors: MapError[]) => {
      setMapErrorsFromController(errors);
    },
    [setMapErrorsFromController],
  );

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
      name: initialData?.name ?? '',
      description: initialData?.description ?? '',
      map_image: initialData?.map_image ?? '',
      scope: initialData?.scope ?? 'PRIVATE',
      style_url: initialData?.style_url ?? 'liberty',
      layers: initialData?.layers ?? [],
      plots: initialData?.plots ?? [],
    });
  }, [initialData, reset]);

  const handleActualLayerSubmit: SubmitHandler<LayerFormData> = async (layerData) => {
    const newLayer: MapLayer = {
      id: layerData.id || '',
      configuration: layerData.configuration,
    };
    appendLayer(newLayer);
    resetLayerForm();
    setShowLayerForm(false);
  };

  const allLayerNames = layerFields.map((layer) => layer.configuration.name);

  const layerForm = showLayerForm ? (
    <MapsFormLayer
      onCancel={() => setShowLayerForm(false)}
      control={layerControl}
      onSubmit={handleLayerSubmit(handleActualLayerSubmit)}
      allLayerNames={allLayerNames}
    />
  ) : null;

  const plotForm = showPlotForm ? <MapsFormPlot onCancel={() => setShowPlotForm(false)} /> : null;

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = isEditContext && !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState || isValidating;

  const handleActualSubmit: SubmitHandler<MapsFormData> = async (formData) => {
    setCaptureTrigger(true);
    try {
      const imageData = await new Promise<string | null>((resolve, reject) => {
        capturePromiseRef.current = { resolve, reject };
      });

      const updatedFormData = {
        ...formData,
        layers: layerFields.map((layer) => {
          const { rhfId, ...rest } = layer;
          return rest as MapLayer;
        }),
        plots: [],
      };

      if (imageData) {
        updatedFormData.map_image = imageData;
      }
      onSubmit(updatedFormData);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error capturing map image:', error);
      onSubmit(formData);
    }
  };

  const sidebarContent = (
    <MapsFormGeneral
      control={control}
      validateName={validateName}
      expandedSections={expandedSections}
      onToggleSection={toggleSection}
      onAddLayer={() => setShowLayerForm(true)}
      onAddPlot={() => setShowPlotForm(true)}
      layerForm={layerForm}
      plotForm={plotForm}
      layers={layerFields}
      plots={[]}
      mapErrors={mapErrorsFromController}
      isReadOnly={isReadOnly}
    />
  );

  const toolbarContent = (
    <MapsFormToolbar
      isSidebarOpen={isSidebarOpen}
      onOpenSidebar={() => setIsSidebarOpen(true)}
      onCancel={onCancel}
      actualIsSubmitting={actualIsSubmitting}
      isSubmitDisabled={isSubmitDisabled}
      isReadOnly={isReadOnly}
      onShowCancel={onShowCancel}
    />
  );

  const visualizationProps: MapsFormVisualizationProps = {
    id: initialData?.id,
    mapStyle,
    mapRef,
    shouldCapture: captureTrigger,
    onMapCaptured: handleMapCaptured,
    layers: layerFields as unknown[] as LayerConfig[],
    onMapControllerErrors: handleMapControllerErrors,
  };

  return (
    <form onSubmit={handleSubmit(handleActualSubmit)} data-testid="maps-form">
      <MapsFormLayout
        isSidebarOpen={isSidebarOpen}
        onCloseSidebar={() => setIsSidebarOpen(false)}
        sidebarContent={sidebarContent}
        toolbarContent={toolbarContent}
        VisualizationComponent={MapsFormVisualization}
        visualizationProps={visualizationProps}
        onVisualizationErrors={handleMapControllerErrors}
      />
    </form>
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

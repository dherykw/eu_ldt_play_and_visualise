import { Box } from '@mui/material';
import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { SubmitHandler, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { MapRef } from 'react-map-gl/maplibre';
import { useNavigate } from 'react-router-dom';
import '../../../assets/styles/components.scss';
import { FormComponentRenderProps } from '../../../components/Forms/FormManager';
import PVConfirmDelete from '../../../components/Forms/PVConfirmDelete';
import { LayerConfig, MapError } from '../../../components/Maps/maps.interfaces';
import { APP_ROUTES } from '../../../config/routes.const';
import { ApiServiceContext } from '../../../context/ApiServiceContext';
import { useReadOnly } from '../../../context/ReadOnlyContext';
import { useValidateUnique } from '../../../hooks/useValidateUnique';
import {
  LayerFormData,
  MapLayer,
  MapPlot,
  MapsFormData,
  MapsModel,
} from '../../../models/maps.model';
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

  const {
    fields: layerFields,
    append: appendLayer,
    remove: removeLayer,
    update: updateLayer,
  } = useFieldArray({
    control,
    name: 'layers',
    keyName: 'rhfId',
  });

  const validateName = async (value: string): Promise<boolean | string> => {
    try {
      const isUnique = await validator(value);
      return isUnique || t(`${TRANSLATION_PREFIX}.errors.nameExists`);
    } catch {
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

  const [editLayerIndex, setEditLayerIndex] = useState<number | null>(null);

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
      configuration: {
        ...layerData.configuration,
        key: `${layerData?.id}-${layerData.configuration.type}`,
        visibility: layerData.configuration.visibility ?? true,
      },
    };

    if (editLayerIndex !== null) {
      updateLayer(editLayerIndex, newLayer);
    } else {
      appendLayer(newLayer);
    }
    resetLayerForm();
    setShowLayerForm(false);
    setEditLayerIndex(null);
  };

  const validateLayerName = (value: string): true | string => {
    const trimmedValue = value.trim().toLowerCase();

    const trimmedAllOtherNames = layerFields
      .filter((_, i) => i !== editLayerIndex)
      .map((l) => l.configuration.name.trim().toLowerCase());

    if (trimmedAllOtherNames.includes(trimmedValue)) {
      return t('domains.maps.errors.layerNameExists');
    }

    return true;
  };

  const validateLayerKey = useCallback(
    async (id: string, type: string, currentLayerIndex: number | null): Promise<true | string> => {
      if (!id || !type) {
        return true;
      }

      const newKey = `${id}-${type}`;
      const isDuplicate = layerFields.some(
        (layer, index) => index !== currentLayerIndex && layer.configuration.key === newKey,
      );

      if (isDuplicate) {
        return t('domains.maps.layers.errors.layerKeyExists');
      }

      return true;
    },
    [layerFields, t],
  );

  const getEmptyLayer = (): LayerFormData => ({
    id: '',
    configuration: {
      key: '',
      name: '',
      type: '',
      color: '',
      opacity: 100,
      visibility: true,
      beforeKey: null,
    },
  });

  const layerForm = showLayerForm ? (
    <MapsFormLayer
      onCancel={() => {
        resetLayerForm();
        setShowLayerForm(false);
        setEditLayerIndex(null);
      }}
      control={layerControl}
      onSubmit={handleLayerSubmit(handleActualLayerSubmit)}
      validateName={validateLayerName}
      validateKey={(id, type) => validateLayerKey(id, type, editLayerIndex)}
    />
  ) : null;

  const plotForm = showPlotForm ? <MapsFormPlot onCancel={() => setShowPlotForm(false)} /> : null;

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = isEditContext && !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState || isValidating;

  const [itemToDelete, setItemToDelete] = useState<{
    type: 'layer' | 'plot';
    item: MapLayer | MapPlot;
  } | null>(null);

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

  const handleEditLayer = (layer: MapLayer) => {
    const index = layerFields.findIndex((l) => l.id === layer.id);
    if (index >= 0) {
      setEditLayerIndex(index);
      resetLayerForm(layer);
      setShowLayerForm(true);
    }
  };

  const handleDeleteLayer = (layer: MapLayer) => {
    const index = layerFields.findIndex((l) => l.id === layer.id);
    if (index >= 0) {
      removeLayer(index);
    }
  };

  const setDeleteLayer = (layer: MapLayer) => {
    setItemToDelete({ type: 'layer', item: layer });
  };

  const handleToggleVisibility = (layer: MapLayer) => {
    const index = layerFields.findIndex((l) => l.id === layer.id);
    if (index >= 0) {
      const current = layerFields[index];
      const newVisibility = !current.configuration.visibility;

      updateLayer(index, {
        ...current,
        configuration: {
          ...current.configuration,
          visibility: newVisibility,
        },
      });
    }
  };

  const sidebarContent = (
    <MapsFormGeneral
      control={control}
      validateName={validateName}
      expandedSections={expandedSections}
      onToggleSection={toggleSection}
      onAddLayer={() => {
        setShowLayerForm(true);
        resetLayerForm(getEmptyLayer());
      }}
      onAddPlot={() => setShowPlotForm(true)}
      layerForm={layerForm}
      plotForm={plotForm}
      layers={layerFields}
      plots={[]}
      mapErrors={mapErrorsFromController}
      onEditLayer={handleEditLayer}
      onDeleteLayer={setDeleteLayer}
      onToggleLayerVisibility={handleToggleVisibility}
      showLayerForm={showLayerForm}
      showPlotForm={showPlotForm}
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
    <Box>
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
      {itemToDelete && (
        <PVConfirmDelete
          open={!!itemToDelete}
          title={t(
            itemToDelete.type === 'layer'
              ? 'domains.maps.delete_title_layer'
              : 'domains.maps.delete_title_plot',
          )}
          content={t(
            itemToDelete.type === 'layer'
              ? 'domains.maps.delete_body_layer'
              : 'domains.maps.delete_body_plot',
          )}
          onCancel={() => setItemToDelete(null)}
          onConfirm={() => {
            if (itemToDelete.type === 'layer') {
              handleDeleteLayer(itemToDelete.item as MapLayer);
            }
            setItemToDelete(null);
          }}
        />
      )}
    </Box>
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
}: Readonly<FormComponentRenderProps<MapsFormData>>): React.ReactElement {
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

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Typography } from '@mui/material';
import React, { useContext, useEffect, useState } from 'react';
import { Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { inputStyleSx } from '../../../assets/styles/ComponentStyles';
import ErrorMessageInline from '../../../components/ErrorMessageInline';
import PVSelect from '../../../components/Forms/PVSelect';
import { MapError } from '../../../components/Maps/maps.interfaces';
import { IFilterOperator } from '../../../config/interfaces';
import { ApiServiceContext } from '../../../context/ApiServiceContext';
import { DataLayerModel } from '../../../models/dataLayers.model';
import { MapsFormData } from '../../../models/maps.model';
import { CustomError, IApiService } from '../../../services/api/IApiService';

export interface MapsFormBaseLayerSelectProps {
  readonly control: Control<MapsFormData>;
  readonly isReadOnly: boolean;
  readonly mapStyleError?: MapError;
}

function MapsFormBaseLayerSelect({
  control,
  isReadOnly,
  mapStyleError,
}: MapsFormBaseLayerSelectProps): React.ReactElement {
  const { t } = useTranslation();
  const apiService: IApiService = useContext(ApiServiceContext)!;

  const [baseDatalayers, setBaseDatalayers] = useState<DataLayerModel[]>([]);
  const [isLoadingBaseDatalayers, setIsLoadingBaseDatalayers] = useState(false);
  const [localBaseLayerErrors, setLocalBaseLayerErrors] = useState<MapError[]>([]);

  useEffect(() => {
    if (isReadOnly) return;

    const fetchBaseDatalayers = async () => {
      setIsLoadingBaseDatalayers(true);
      try {
        const response = await apiService.getAll<DataLayerModel>('dataLayers', {
          filters: [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }],
        });
        const dataLayersArray =
          response && typeof response === 'object' && 'data' in response ? response.data : response;
        if (dataLayersArray.length === 0) {
          setLocalBaseLayerErrors([
            {
              id: 'noBaseDatalayers',
              type: 'map',
              error: new CustomError(
                t('domains.maps.errors.noBaseDatalayers'),
                'NO_BASE_DATALAYERS',
              ),
            },
          ]);
          setBaseDatalayers([]);
        } else {
          setBaseDatalayers(dataLayersArray);
          setLocalBaseLayerErrors([]);
        }
      } catch (error: unknown) {
        let customError: CustomError;
        if (error instanceof CustomError) {
          customError = error;
        } else {
          customError = new CustomError(
            'Unknown error fetching base dataLayers',
            'FETCH_BASE_DATALAYERS_ERROR',
          );
        }
        setLocalBaseLayerErrors([
          {
            id: 'baseDatalayersFetch',
            type: 'map',
            error: customError,
          },
        ]);
      } finally {
        setIsLoadingBaseDatalayers(false);
      }
    };

    fetchBaseDatalayers();
  }, [apiService, t, isReadOnly]);

  let displayComponent: React.ReactElement | null = null;

  const errorDisplayMap: Record<string, React.ReactElement> = {
    noBaseDatalayers: (
      <Typography variant="caption" color="error.main" sx={{ marginLeft: 2 }}>
        {t('domains.maps.errors.noBaseDatalayers')}
      </Typography>
    ),
    baseDatalayersFetch: (
      <ErrorMessageInline errors={localBaseLayerErrors} displayMessage={t('common.fetchError')} />
    ),
  };

  if (mapStyleError) {
    displayComponent = (
      <ErrorMessageInline
        errors={[mapStyleError]}
        displayMessage={t('domains.maps.layers.errors.layerCannotBeDisplayed')}
      />
    );
  } else {
    const error = localBaseLayerErrors.find((err) => errorDisplayMap[err.id]);
    if (error) {
      displayComponent = errorDisplayMap[error.id];
    }
  }

  return (
    <>
      <PVSelect<MapsFormData>
        name="style_url"
        control={control}
        label={t('domains.maps.fields.style') + ' *'}
        options={baseDatalayers.map((dl) => ({ value: dl.id, label: dl.name }))}
        rules={{ required: t('common.required_field') }}
        autocompleteProps={{ disabled: isReadOnly || isLoadingBaseDatalayers }}
        textFieldProps={{
          fullWidth: true,
          InputProps: { sx: inputStyleSx },
          placeholder: t('domains.maps.placeholders.style'),
          disabled: isReadOnly || isLoadingBaseDatalayers,
        }}
      />
      {displayComponent}
    </>
  );
}

MapsFormBaseLayerSelect.defaultProps = {
  mapStyleError: undefined,
};

export default MapsFormBaseLayerSelect;

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { Accordion, AccordionSummary, Box, TextField, Typography, useTheme } from '@mui/material';
import React from 'react';
import { Control, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { accordionStyleSx, inputStyleSx } from '../../../assets/styles/ComponentStyles';
import PVSelect from '../../../components/Forms/PVSelect';
import PVTextField from '../../../components/Forms/PVTextField';
import { RestrictedScope } from '../../../components/Forms/RestrictedScope';
import { MapError } from '../../../components/Maps/maps.interfaces';
import PVDataSelect from '../../../components/PVDataSelect/PVDataSelect';
import { MAX_LENGTH_FIELDS } from '../../../config/config.const';
import { useActiveSession } from '../../../context/ActiveSessionContext';
import { MapScopeEnum, MapsFormData } from '../../../models/maps.model';
import MapsFormBaseLayerSelect from './MapsFormBaseLayerSelect';

interface MapsFormMapProps {
  readonly control: Control<MapsFormData>;
  readonly validateName: (value: string) => Promise<boolean | string>;
  readonly isReadOnly: boolean;
  readonly mapStyleError?: MapError;
  readonly readOnlyMunicipalityNames?: string[];
  readonly readOnlyStyleName?: string;
  readonly readOnlyRestrictedRead?: string[];
  readonly readOnlyRestrictedWrite?: string[];
}

function MapsFormMap({
  control,
  validateName,
  isReadOnly,
  mapStyleError,
  readOnlyMunicipalityNames,
  readOnlyStyleName,
  readOnlyRestrictedRead,
  readOnlyRestrictedWrite,
}: MapsFormMapProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';
  const { user } = useActiveSession();
  const descriptionValue = useWatch({ control, name: 'description' }) ?? '';
  const descriptionCharCount = String(descriptionValue).length;
  const scopeValue = useWatch({ control, name: 'scope' });
  const theme = useTheme();

  const scopeInfoMap: Record<
    MapScopeEnum,
    {
      description: string;
      icon: React.ReactElement;
      bgColor: string;
      color: string;
    }
  > = {
    [MapScopeEnum.PUBLIC]: {
      description: t(`${TRANSLATION_PREFIX}.scopesInfo.public.description`),
      icon: <WarningAmberIcon fontSize="small" />,
      bgColor: '#FFF9C4',
      color: '#663C00',
    },
    [MapScopeEnum.RESTRICTED]: {
      description: t(`${TRANSLATION_PREFIX}.scopesInfo.restricted.description`),
      icon: <WarningAmberIcon fontSize="small" />,
      bgColor: '#FFF9C4',
      color: '#663C00',
    },
    [MapScopeEnum.PRIVATE]: {
      description: t(`${TRANSLATION_PREFIX}.scopesInfo.private.description`),
      icon: <InfoOutlinedIcon fontSize="small" />,
      bgColor: '#EDF0FF',
      color: '#004494',
    },
  };

  const scopeInfo = scopeValue ? scopeInfoMap[scopeValue] : undefined;

  return (
    <Box display="flex" flexDirection="column">
      <Accordion
        defaultExpanded
        sx={{
          ...accordionStyleSx,
          '&.MuiAccordion-root.Mui-expanded': {
            marginBottom: '16px',
          },
          '&.MuiAccordion-root:not(.Mui-expanded)': {
            marginBottom: '16px',
          },
        }}
      >
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography fontWeight={600} sx={{ color: '#000000be' }}>
            {t(`${TRANSLATION_PREFIX}.sections.mapInformation`)}
          </Typography>
        </AccordionSummary>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            paddingLeft: '16px',
            paddingRight: '16px',
            paddingBottom: '16px',
          }}
        >
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVTextField
              name="name"
              control={control}
              label={t(`${TRANSLATION_PREFIX}.fields.name`) + ' *'}
              placeholder={t(`${TRANSLATION_PREFIX}.fields.name`)}
              validateSpecialCharacters
              rules={{
                required: t('common.required_field'),
                validate: validateName,
                maxLength: {
                  value: MAX_LENGTH_FIELDS.MEDIUM,
                  message: t('common.max_length_field', { value: MAX_LENGTH_FIELDS.MEDIUM }),
                },
              }}
              muiProps={{
                InputProps: {
                  sx: inputStyleSx,
                  inputProps: { maxLength: MAX_LENGTH_FIELDS.MEDIUM + 1 },
                },
                disabled: isReadOnly,
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px', marginTop: '16px' }}>
            <PVTextField
              name="description"
              control={control}
              label={t(`${TRANSLATION_PREFIX}.fields.description`) + ' *'}
              placeholder={t(`${TRANSLATION_PREFIX}.fields.description`)}
              rules={{
                required: t('common.required_field'),
                maxLength: {
                  value: MAX_LENGTH_FIELDS.LONG,
                  message: t('common.max_length_field', { value: MAX_LENGTH_FIELDS.LONG }),
                },
              }}
              muiProps={{
                multiline: true,
                rows: 4,
                InputProps: {
                  sx: inputStyleSx,
                  inputProps: { maxLength: MAX_LENGTH_FIELDS.LONG + 1 },
                },
                disabled: isReadOnly,
              }}
            />
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                textAlign: 'right',
                color:
                  descriptionCharCount > MAX_LENGTH_FIELDS.LONG ? 'error.main' : 'text.secondary',
              }}
            >
              {descriptionCharCount}/{MAX_LENGTH_FIELDS.LONG}
            </Typography>
          </Box>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 1,
              flex: '1 1 48%',
              marginTop: '16px',
            }}
          >
            <PVSelect
              name="scope"
              control={control}
              label={t(`${TRANSLATION_PREFIX}.fields.scope`) + ' *'}
              options={[
                { label: t(`${TRANSLATION_PREFIX}.scopeTypes.PUBLIC`), value: MapScopeEnum.PUBLIC },
                {
                  label: t(`${TRANSLATION_PREFIX}.scopeTypes.RESTRICTED`),
                  value: MapScopeEnum.RESTRICTED,
                },
                {
                  label: t(`${TRANSLATION_PREFIX}.scopeTypes.PRIVATE`),
                  value: MapScopeEnum.PRIVATE,
                },
              ]}
              rules={{ required: t('common.required_field') }}
              autocompleteProps={{ disabled: isReadOnly }}
              textFieldProps={{
                fullWidth: true,
                InputProps: { sx: inputStyleSx },
                placeholder: t(`${TRANSLATION_PREFIX}.placeholders.scope`),
                disabled: isReadOnly,
              }}
            />
          </Box>
          {scopeInfo && (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 1,
                flex: '1 1 48%',
                padding: '8px 16px',
                borderRadius: '8px',
                marginTop: '8px',
                ...(scopeInfo.bgColor && { backgroundColor: scopeInfo.bgColor }),
              }}
            >
              <Box sx={{ display: 'flex', gap: '12px' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', color: scopeInfo.color }}>
                  {scopeInfo.icon}
                </Box>
                <Box>
                  <Typography sx={{ ...theme.typography.bodySmall, color: scopeInfo.color }}>
                    {scopeInfo.description}
                  </Typography>
                </Box>
              </Box>
            </Box>
          )}
          <RestrictedScope
            control={control}
            scopeValue={scopeValue}
            isReadOnly={isReadOnly}
            readOnlyRestrictedRead={readOnlyRestrictedRead}
            readOnlyRestrictedWrite={readOnlyRestrictedWrite}
            userPermissions={user?.permissions}
          />
        </Box>
      </Accordion>
      <Accordion
        defaultExpanded
        sx={{
          ...accordionStyleSx,
          '&.MuiAccordion-root.Mui-expanded': {
            marginBottom: '16px',
          },
          '&.MuiAccordion-root:not(.Mui-expanded)': {
            marginBottom: '16px',
          },
          '&.MuiAccordion-root': {
            marginTop: '0px !important',
          },
        }}
      >
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography fontWeight={600} sx={{ color: '#000000be' }}>
            {t('maps.municipalities')}
          </Typography>
        </AccordionSummary>
        <Box
          sx={{
            flex: '1 1 48%',
            maxWidth: '402px',
            paddingLeft: '16px',
            paddingRight: '16px',
            paddingBottom: '16px',
          }}
        >
          {isReadOnly ? (
            <TextField
              label={t('maps.municipalities')}
              value={readOnlyMunicipalityNames?.join(', ')}
              disabled
              fullWidth
              slotProps={{
                input: { sx: inputStyleSx },
                inputLabel: { shrink: true },
              }}
            />
          ) : (
            <PVDataSelect
              name="municipalities"
              control={control}
              label={t('maps.municipalities')}
              placeholder={t('maps.municipalities')}
              DOMAIN="municipalities"
              width="100%"
              disabled={isReadOnly}
            />
          )}
        </Box>
      </Accordion>
      <Accordion
        defaultExpanded
        sx={{
          ...accordionStyleSx,
          marginBottom: '8px',
          '&.MuiAccordion-root': {
            marginTop: '0px !important',
          },
        }}
      >
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography fontWeight={600} sx={{ color: '#000000be' }}>
            {t(`${TRANSLATION_PREFIX}.sections.mapStyleInformation`)}
          </Typography>
        </AccordionSummary>
        <Box
          sx={{
            flex: '1 1 48%',
            maxWidth: '402px',
            paddingLeft: '16px',
            paddingRight: '16px',
            paddingBottom: '16px',
          }}
        >
          {isReadOnly ? (
            <TextField
              label={t('domains.maps.fields.style') + ' *'}
              value={readOnlyStyleName ?? ''}
              disabled
              fullWidth
              slotProps={{ input: { sx: inputStyleSx } }}
            />
          ) : (
            <MapsFormBaseLayerSelect
              control={control}
              isReadOnly={isReadOnly}
              mapStyleError={mapStyleError}
            />
          )}
        </Box>
      </Accordion>
    </Box>
  );
}

export default MapsFormMap;

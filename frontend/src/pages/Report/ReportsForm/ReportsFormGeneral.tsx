// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {
  Accordion,
  AccordionSummary,
  Box,
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  Typography,
} from '@mui/material';
import React from 'react';
import { Control, Controller, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { accordionStyleSx, inputStyleSx } from '../../../assets/styles/ComponentStyles';
import PVTextField from '../../../components/Forms/PVTextField';
import { RestrictedScope } from '../../../components/Forms/RestrictedScope';
import { createUniqueNameValidator } from '../../../components/Forms/validations/useUniqueNameValidator';
import { MAX_LENGTH_FIELDS } from '../../../config/config.const';
import { useActiveSession } from '../../../context/ActiveSessionContext';
import { ReportsFormData } from '../../../models/reports.model';
import theme from '../../../theme/theme';
import ReportsFormDetailsGeneral from './ReportsFormDetailsGeneral';

interface ReportsFormGeneralProps {
  readonly control: Control<ReportsFormData>;
  readonly validator: (value: string) => Promise<boolean>;
  readonly currentErrorMessage: string;
  readonly mapImage: string | null;
  readonly isLoadingMap: boolean;
  readonly isReadOnly?: boolean;
  readonly initialData?: Partial<ReportsFormData>;
  readonly readOnlyRestrictedRead?: string[];
  readonly readOnlyRestrictedWrite?: string[];
}

function ReportsFormGeneral({
  control,
  validator,
  currentErrorMessage,
  mapImage,
  isLoadingMap,
  isReadOnly = false,
  initialData,
  readOnlyRestrictedRead,
  readOnlyRestrictedWrite,
}: ReportsFormGeneralProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.reports';
  const { user } = useActiveSession();
  const descriptionValue = useWatch({ control, name: 'description' }) ?? '';
  const descriptionCharCount = String(descriptionValue).length;
  const scopeValue = useWatch({ control, name: 'scope' });

  if (isReadOnly) {
    return (
      <ReportsFormDetailsGeneral
        control={control}
        mapImage={mapImage}
        isLoadingMap={isLoadingMap}
        updatedAt={initialData?.updatedAt}
      />
    );
  }

  return (
    <Accordion defaultExpanded sx={accordionStyleSx}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography sx={{ ...theme.typography.labelLarge }}>
          {t(`${TRANSLATION_PREFIX}.sections.information`)}
        </Typography>
      </AccordionSummary>
      <Box
        sx={{
          padding: '16px',
          display: 'flex',
          gap: 2,
          flexDirection: { xs: 'column', md: 'row' },
        }}
      >
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <PVTextField
            name="name"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.name`) + ' *'}
            placeholder={t(`${TRANSLATION_PREFIX}.fields.name`)}
            validateSpecialCharacters
            rules={{
              required: t('common.required_field'),
              validate: createUniqueNameValidator(
                validator,
                t(`${TRANSLATION_PREFIX}.errors.nameExists`),
                () => currentErrorMessage,
              ),
              maxLength: {
                value: MAX_LENGTH_FIELDS.MEDIUM,
                message: t('common.max_length_field', { value: MAX_LENGTH_FIELDS.MEDIUM }),
              },
            }}
            muiProps={{
              disabled: isReadOnly,
              InputProps: {
                sx: inputStyleSx,
                inputProps: { maxLength: MAX_LENGTH_FIELDS.MEDIUM + 1 },
              },
            }}
          />
          <Box sx={{ position: 'relative' }}>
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
                disabled: isReadOnly,
                multiline: true,
                rows: 4,
                InputProps: {
                  sx: inputStyleSx,
                  inputProps: { maxLength: MAX_LENGTH_FIELDS.LONG + 1 },
                },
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
          <FormControl component="fieldset">
            <FormLabel component="legend">{t(`${TRANSLATION_PREFIX}.fields.scope`)}</FormLabel>
            <Controller
              name="scope"
              control={control}
              render={({ field }) => (
                <RadioGroup
                  name={field.name}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  row
                >
                  <FormControlLabel
                    value="PRIVATE"
                    control={<Radio />}
                    label={t(`${TRANSLATION_PREFIX}.scope.private`)}
                    disabled={isReadOnly}
                  />
                  <FormControlLabel
                    value="RESTRICTED"
                    control={<Radio />}
                    label={t(`${TRANSLATION_PREFIX}.scope.restricted`)}
                    disabled={isReadOnly}
                  />
                  <FormControlLabel
                    value="PUBLIC"
                    control={<Radio />}
                    label={t(`${TRANSLATION_PREFIX}.scope.public`)}
                    disabled={isReadOnly}
                  />
                </RadioGroup>
              )}
            />
          </FormControl>
          <RestrictedScope
            control={control}
            scopeValue={scopeValue}
            isReadOnly={isReadOnly}
            readOnlyRestrictedRead={readOnlyRestrictedRead}
            readOnlyRestrictedWrite={readOnlyRestrictedWrite}
            userPermissions={user?.permissions}
          />
        </Box>
        {!isLoadingMap && mapImage && (
          <Box sx={{ flex: 1 }}>
            <img
              src={mapImage}
              alt="Map"
              style={{ width: '100%', borderRadius: '8px', border: '1px solid #ccc' }}
            />
          </Box>
        )}
      </Box>
    </Accordion>
  );
}

export default ReportsFormGeneral;

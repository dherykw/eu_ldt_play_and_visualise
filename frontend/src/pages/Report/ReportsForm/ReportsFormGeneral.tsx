// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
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
import { Control, Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import PVTextField from '../../../components/Forms/PVTextField';
import noSpecialCharacters from '../../../components/Forms/validations/noSpecialCharacters';
import { MAX_LENGTH_FIELDS } from '../../../config/config.const';
import { ReportsFormData } from '../../../models/reports.model';

interface ReportsFormGeneralProps {
  readonly control: Control<ReportsFormData>;
  readonly validateName: (value: string) => Promise<boolean | string>;
  readonly mapImage: string | null;
  readonly isLoadingMap: boolean;
}

function ReportsFormGeneral({
  control,
  validateName,
  mapImage,
  isLoadingMap,
}: ReportsFormGeneralProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.reports';

  return (
    <Accordion className="accordion-style" defaultExpanded>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography>{t(`${TRANSLATION_PREFIX}.sections.information`)}</Typography>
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
            label={t(`${TRANSLATION_PREFIX}.fields.name`)}
            rules={{
              required: t('common.required_field'),
              validate: async (value) => {
                if (!noSpecialCharacters(value)) {
                  return t('common.invalid_characters');
                }
                return await validateName(value);
              },
              maxLength: {
                value: MAX_LENGTH_FIELDS.MEDIUM,
                message: t('common.max_length_field', { value: MAX_LENGTH_FIELDS.MEDIUM }),
              },
            }}
            muiProps={{
              InputProps: {
                className: 'input-style',
                inputProps: { maxLength: MAX_LENGTH_FIELDS.MEDIUM + 1 },
              },
            }}
          />
          <PVTextField
            name="description"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.description`)}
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
                className: 'input-style',
                inputProps: { maxLength: MAX_LENGTH_FIELDS.LONG + 1 },
              },
            }}
          />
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
                  />
                  <FormControlLabel
                    value="RESTRICTED"
                    control={<Radio />}
                    label={t(`${TRANSLATION_PREFIX}.scope.restricted`)}
                  />
                  <FormControlLabel
                    value="PUBLIC"
                    control={<Radio />}
                    label={t(`${TRANSLATION_PREFIX}.scope.public`)}
                  />
                </RadioGroup>
              )}
            />
          </FormControl>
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

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Box, Typography } from '@mui/material';
import React, { useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { inputStyleSx } from '../../assets/styles/ComponentStyles';
import { MAX_LENGTH_FIELDS } from '../../config/config.const';
import { Category, PublishFormData } from '../../hooks/usePublish';
import { CustomError } from '../../services/api/IApiService';
import PVNumberField from '../Forms/PVNumberField';
import PVSelect from '../Forms/PVSelect';
import PVTextField from '../Forms/PVTextField';
import { isValidNumber } from '../Forms/validations/isValidNumber';
import PVSnackbar from '../PVSnackbar/PVSnackbar';

export interface PublishFormProps {
  readonly onSubmit: (data: PublishFormData) => void;
  readonly error?: CustomError | null;
  readonly initialName?: string;
  readonly initialDescription?: string;
  readonly categories?: Category[];
  readonly loadingCategories?: boolean;
}

function PublishForm({
  onSubmit,
  error,
  initialName,
  initialDescription,
  categories = [],
  loadingCategories = false,
}: PublishFormProps): React.ReactElement {
  const { t } = useTranslation();

  const categoryOptions = useMemo(
    () =>
      categories.map((cat) => ({
        value: cat.id,
        label: cat.description ? `${cat.name} - ${cat.description}` : cat.name,
      })),
    [categories],
  );
  const { control, handleSubmit } = useForm<PublishFormData>({
    mode: 'onBlur',
    defaultValues: {
      name: initialName ?? '',
      description: initialDescription ?? '',
      categories: [],
      licence: '',
      price: undefined,
    },
  });

  const descriptionValue = useWatch({ control, name: 'description' }) ?? '';
  const descriptionCharCount = String(descriptionValue).length;

  return (
    <form id="publish-form" data-testid="publish-form" onSubmit={handleSubmit(onSubmit)}>
      {error && (
        <Box sx={{ mt: 2 }} data-testid="publish-error-message">
          <PVSnackbar severity="error" message={error.message} />
        </Box>
      )}
      {!loadingCategories && categories.length === 0 && !error && (
        <Box sx={{ mt: 2 }} data-testid="no-categories-error">
          <PVSnackbar
            severity="error"
            message={`${t('common.publish.categoriesError')}. ${t('common.try_again_later')}`}
          />
        </Box>
      )}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 3 }}>
        <PVTextField
          name="name"
          control={control}
          label={t('common.publish.name') + ' *'}
          placeholder={t('common.publish.placeholders.name')}
          validateSpecialCharacters
          rules={{
            required: t('common.required_field'),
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
          }}
        />

        <PVTextField
          name="description"
          control={control}
          label={t('common.publish.description') + ' *'}
          placeholder={t('common.publish.placeholders.description')}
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
          }}
        />
        <Typography
          variant="caption"
          sx={{
            display: 'block',
            textAlign: 'right',
            color: descriptionCharCount > MAX_LENGTH_FIELDS.LONG ? 'error.main' : 'text.secondary',
          }}
        >
          {descriptionCharCount}/{MAX_LENGTH_FIELDS.LONG}
        </Typography>

        <PVSelect
          name="categories"
          control={control}
          label={t('common.publish.categories') + ' *'}
          options={categoryOptions}
          rules={{ required: t('common.required_field') }}
          textFieldProps={{
            fullWidth: true,
            disabled: loadingCategories,
            placeholder: t('common.publish.placeholders.categories'),
          }}
        />

        <PVTextField
          name="licence"
          control={control}
          label={t('common.publish.licence') + ' *'}
          placeholder={t('common.publish.placeholders.licence')}
          rules={{
            required: t('common.required_field'),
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
          }}
        />

        <PVNumberField
          name="price"
          control={control}
          label={t('common.publish.price')}
          placeholder={t('common.publish.placeholders.price')}
          rules={{
            validate: (value) => isValidNumber(value, 2, false) || t('common.invalid'),
          }}
        />
      </Box>
    </form>
  );
}

export default PublishForm;

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Box } from '@mui/material';
import React, { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import PVSnackbar from '../PVSnackbar/PVSnackbar';
import PVSelect from '../Forms/PVSelect';
import PVTextField from '../Forms/PVTextField';
import PVNumberField from '../Forms/PVNumberField';
import { CustomError } from '../../services/api/IApiService';
import { PublishFormData, Category } from '../../hooks/usePublish';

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
    () => categories.map((cat) => ({ value: cat.id, label: `${cat.name} - ${cat.description}` })),
    [categories],
  );
  const { control, handleSubmit } = useForm<PublishFormData>({
    defaultValues: {
      name: initialName ?? '',
      description: initialDescription ?? '',
      categories: [],
      licence: '',
      price: undefined,
    },
  });

  return (
    <form id="publish-form" data-testid="publish-form" onSubmit={handleSubmit(onSubmit)}>
      {error && (
        <Box sx={{ mt: 2 }} data-testid="publish-error-message">
          <PVSnackbar severity="error" message={error.message} />
        </Box>
      )}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 3 }}>
        <PVTextField
          name="name"
          control={control}
          label={t('common.publish.name') + ' *'}
          placeholder={t('common.publish.placeholders.name')}
          rules={{ required: t('common.required_field') }}
        />

        <PVTextField
          name="description"
          control={control}
          label={t('common.publish.description') + ' *'}
          placeholder={t('common.publish.placeholders.description')}
          rules={{ required: t('common.required_field') }}
          muiProps={{
            multiline: true,
            rows: 4,
          }}
        />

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
          rules={{ required: t('common.required_field') }}
        />

        <PVNumberField
          name="price"
          control={control}
          label={t('common.publish.price')}
          placeholder={t('common.publish.placeholders.price')}
        />
      </Box>
    </form>
  );
}

export default PublishForm;

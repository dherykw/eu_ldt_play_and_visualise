// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { Box, TextField } from '@mui/material';
import React, { useEffect, useState } from 'react';
import { Control, Controller, FieldValues, Path, PathValue, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import PVDialog from '../../../../components/PVDialog/PVDialog';

interface CatColorsModalProps<TF extends FieldValues> {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly name: Path<TF>;
  readonly control: Control<TF>;
  readonly defaultValue?: string;
  readonly translationPrefix: string;
}

function CatColorsModal<TF extends FieldValues>({
  isOpen,
  onClose,
  name,
  control,
  defaultValue,
  translationPrefix,
}: CatColorsModalProps<TF>): React.ReactElement {
  const { t } = useTranslation();
  const [jsonValue, setJsonValue] = useState<string>('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const fieldValue = useWatch({ control, name }) as string;

  useEffect(() => {
    if (isOpen) {
      setJsonValue(fieldValue ?? defaultValue ?? '');
      setJsonError(null);
    }
  }, [isOpen, fieldValue, defaultValue]);

  const handleClose = () => {
    onClose();
  };

  const validateJson = (value: string) => {
    if (value.trim() === '') {
      setJsonError(null);
      return true;
    }

    try {
      const parsed = JSON.parse(value);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        setJsonError(t('common.invalid'));
        return false;
      }
      setJsonError(null);
      return true;
    } catch {
      setJsonError(t('common.invalid'));
      return false;
    }
  };

  const handleSave = (onChange: (value: string) => void) => {
    if (!validateJson(jsonValue)) {
      return;
    }

    try {
      if (jsonValue.trim() === '') {
        onChange('');
      } else {
        onChange(jsonValue);
      }
      onClose();
    } catch {
      setJsonError(t('common.invalid'));
    }
  };

  const dialogContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '8px' }}>
      <TextField
        multiline
        value={jsonValue}
        onChange={(e) => {
          setJsonValue(e.target.value);
          setJsonError(null);
        }}
        onBlur={() => {
          validateJson(jsonValue);
        }}
        placeholder={t(`${translationPrefix}.placeholders.catColors`)}
        variant="outlined"
        error={!!jsonError}
        helperText={jsonError}
        slotProps={{
          inputLabel: {
            shrink: true,
          },
        }}
        sx={{
          height: '444px',
          fontFamily: 'monospace',
          '& .MuiInputBase-root': {
            height: '444px',
            alignItems: 'flex-start',
          },
          '& .MuiInputBase-input': {
            fontFamily: 'monospace',
            height: '100% !important',
            overflowY: 'auto !important',
            overflowX: 'hidden !important',
            wordWrap: 'break-word',
          },
        }}
      />
    </Box>
  );

  return (
    <Controller
      name={name}
      control={control}
      defaultValue={defaultValue as PathValue<TF, Path<TF>>}
      render={({ field }) => (
        <PVDialog
          open={isOpen}
          title={t(`${translationPrefix}.fields.catColors`)}
          content={dialogContent}
          onClose={handleClose}
          sx={{
            '& .MuiDialog-paper': {
              width: '560px',
              height: '588px',
              borderRadius: '16px',
            },
            '& .MuiDialogActions-root': {
              padding: '8px 24px 16px',
            },
          }}
          buttons={[
            {
              text: t('common.cancel'),
              onClick: handleClose,
              variants: { type: 'secondary', scope: 'crud' },
            },
            {
              text: t('common.submit'),
              onClick: () => handleSave(field.onChange),
              variants: { type: 'primary', scope: 'crud' },
            },
          ]}
          variants={{ scope: 'confirm' }}
          data-testid="catColors-modal"
        />
      )}
    />
  );
}

export default CatColorsModal;

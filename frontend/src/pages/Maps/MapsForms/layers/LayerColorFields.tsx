// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Box, Button, Typography, useTheme } from '@mui/material';
import React, { useEffect, useMemo, useRef } from 'react';
import {
  Control,
  Controller,
  FieldValues,
  Path,
  PathValue,
  RegisterOptions as RHFRO,
  UseFormSetValue,
  useFormState,
  useWatch,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { colorInputStyleSx, inputStyleSx } from '../../../../assets/styles/ComponentStyles';
import PVColor from '../../../../components/Forms/PVColor';
import PVSelect from '../../../../components/Forms/PVSelect';
import PVTextField from '../../../../components/Forms/PVTextField';
import { FeatureColor } from '../../../../models/maps.model';
import { parseColorConfig } from '../../../../utils/getFeatureColor';
import CatColorsModal from './CatColorsModal';

type CtrlR<TF extends FieldValues, TN extends Path<TF>> = Omit<RHFRO<TF, TN>, 'disabled'>;

interface LayerColorFieldsConfigurationProps<
  TF extends FieldValues,
  TN extends Path<TF> = Path<TF>,
> {
  readonly name: TN;
  readonly control: Control<TF>;
  readonly setValue: UseFormSetValue<TF>;
  readonly label: string;
  readonly rules?: CtrlR<TF, TN>;
  readonly defaultValue?: FeatureColor;
}

const createAuxiliaryRules = <TF extends FieldValues, TN extends Path<TF>>(
  rules: CtrlR<TF, TN> | undefined,
): RHFRO<TF, Path<TF>> | undefined => {
  return rules as RHFRO<TF, Path<TF>> | undefined;
};

const disableDefaultColor = (catColors: unknown): boolean => {
  return !!(catColors && typeof catColors === 'object' && 'default' in catColors);
};

const buildFeatureColorJson = (
  type: string,
  defaultColor: string,
  propField?: string,
  catColors?: Record<string, string>,
  minValue?: number,
  maxValue?: number,
  maxColor?: string,
): string => {
  const base: FeatureColor = {
    type: type as FeatureColor['type'],
    default: defaultColor ?? '#000000ff',
  };

  switch (type) {
    case 'FIX':
      return JSON.stringify(base);

    case 'CAT':
      return JSON.stringify({
        ...base,
        propField: propField ?? '',
        catColors: catColors ?? {},
      });

    case 'NUM': {
      const numConfig: FeatureColor = {
        ...base,
        propField: propField ?? '',
        maxColor: maxColor ?? '#FF0000ff',
      };
      if (minValue !== undefined) numConfig.minValue = minValue;
      if (maxValue !== undefined) numConfig.maxValue = maxValue;
      return JSON.stringify(numConfig);
    }

    default:
      return JSON.stringify(base);
  }
};

function LayerColorFields<TF extends FieldValues, TN extends Path<TF> = Path<TF>>({
  name,
  control,
  setValue,
  rules,
  label,
  defaultValue,
}: LayerColorFieldsConfigurationProps<TF, TN>): React.ReactElement {
  const { t } = useTranslation();
  const theme = useTheme();
  useFormState({ control });

  const [isModalOpen, setIsModalOpen] = React.useState(false);

  const TRANSLATION_PREFIX = 'domains.maps';
  const onChangeRef = useRef<((value: string) => void) | null>(null);
  const hasValidationErrorRef = useRef<boolean>(false);
  const isFirstRenderRef = useRef<boolean>(true);
  const fieldValueRef = useRef<unknown>(null);

  const colorTypeOptions = useMemo(
    () => [
      { label: t(`${TRANSLATION_PREFIX}.colorTypes.FIX`), value: 'FIX' },
      { label: t(`${TRANSLATION_PREFIX}.colorTypes.CAT`), value: 'CAT' },
      { label: t(`${TRANSLATION_PREFIX}.colorTypes.NUM`), value: 'NUM' },
    ],
    [t],
  );

  const defaultConfig = useMemo(
    () =>
      defaultValue ?? {
        default: '#000000ff',
        type: 'FIX',
      },
    [defaultValue],
  );

  const watchedFields = useWatch({
    control,
    name: [
      `${String(name)}_type`,
      `${String(name)}_default`,
      `${String(name)}_propField`,
      `${String(name)}_catColors`,
      `${String(name)}_minValue`,
      `${String(name)}_maxValue`,
      `${String(name)}_maxColor`,
    ] as Path<TF>[],
  });

  const [
    watchedType,
    watchedDefault,
    watchedPropField,
    watchedCatColors,
    watchedMinValue,
    watchedMaxValue,
    watchedMaxColor,
  ] = watchedFields;

  useEffect(() => {
    if (!watchedCatColors) return;
    try {
      const parsed = JSON.parse(watchedCatColors as string);
      if (parsed?.default && parsed.default !== watchedDefault) {
        setValue(`${String(name)}_default` as Path<TF>, parsed.default as PathValue<TF, Path<TF>>, {
          shouldValidate: true,
          shouldDirty: false,
        });
      }
    } catch {
      return;
    }
  }, [watchedCatColors, watchedDefault, name, setValue]);

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    if (!onChangeRef.current || watchedType === undefined) {
      return;
    }

    let catColors: Record<string, string> | undefined;
    if (watchedCatColors) {
      try {
        catColors = JSON.parse(watchedCatColors as string);
      } catch {
        catColors = undefined;
      }
    }

    const effectiveDefault = catColors?.default ?? watchedDefault ?? '#000000ff';

    const json = buildFeatureColorJson(
      watchedType,
      effectiveDefault,
      watchedPropField,
      catColors,
      watchedMinValue,
      watchedMaxValue,
      watchedMaxColor,
    );
    onChangeRef.current(json);
  }, [
    watchedType,
    watchedDefault,
    watchedPropField,
    watchedCatColors,
    watchedMinValue,
    watchedMaxValue,
    watchedMaxColor,
  ]);

  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={JSON.stringify(defaultConfig) as PathValue<TF, TN>}
      render={({ field }) => {
        onChangeRef.current = field.onChange;
        fieldValueRef.current = field.value;
        const config = parseColorConfig(field.value);
        const propFieldComponent = (
          <Box sx={{ flex: '1 1 100%' }}>
            <PVTextField
              name={`${String(name)}_propField` as Path<TF>}
              control={control}
              label={t(`${TRANSLATION_PREFIX}.fields.propField`) + ' *'}
              placeholder={t(`${TRANSLATION_PREFIX}.placeholders.propField`)}
              defVal={config.propField as PathValue<TF, Path<TF>>}
              rules={createAuxiliaryRules(rules)}
              muiProps={{
                InputProps: {
                  sx: inputStyleSx,
                },
              }}
            />
          </Box>
        );

        return (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
            data-testid="layer-color-configuration"
          >
            <Typography
              variant="subtitle2"
              sx={{
                ...theme.typography.labelLarge,
              }}
            >
              {label}
            </Typography>

            <Box sx={{ flex: '1 1 100%' }}>
              <PVSelect
                name={`${String(name)}_type` as Path<TF>}
                control={control}
                label={t(`${TRANSLATION_PREFIX}.fields.type`) + ' *'}
                options={colorTypeOptions}
                defaultValue={config.type as PathValue<TF, Path<TF>>}
                rules={createAuxiliaryRules(rules)}
                textFieldProps={{
                  fullWidth: true,
                  InputProps: { sx: inputStyleSx },
                }}
              />
            </Box>

            {config.type === 'FIX' && (
              <Box sx={{ flex: '1 1 100%' }}>
                <PVColor
                  name={`${String(name)}_default` as Path<TF>}
                  control={control}
                  label={t(`${TRANSLATION_PREFIX}.fields.color`) + ' *'}
                  defVal={config.default as PathValue<TF, Path<TF>>}
                  rules={createAuxiliaryRules(rules)}
                  muiProps={{
                    InputProps: { sx: colorInputStyleSx },
                  }}
                />
              </Box>
            )}

            {config.type === 'CAT' && (
              <>
                {propFieldComponent}

                <Box sx={{ flex: '1 1 100%' }}>
                  <PVColor
                    name={`${String(name)}_default` as Path<TF>}
                    control={control}
                    label={t(`${TRANSLATION_PREFIX}.layers.defaultColor`) + ' *'}
                    defVal={config.default as PathValue<TF, Path<TF>>}
                    rules={createAuxiliaryRules(rules)}
                    muiProps={{
                      InputProps: { sx: colorInputStyleSx },
                      disabled: disableDefaultColor(config.catColors),
                    }}
                  />
                </Box>

                <Box sx={{ flex: '1 1 100%' }}>
                  <Button
                    variant="text"
                    sx={{ justifyContent: 'flex-start', textTransform: 'none', fontWeight: 'bold' }}
                    onClick={() => {
                      setIsModalOpen(true);
                    }}
                  >
                    {t(`${TRANSLATION_PREFIX}.layers.setCategoryColors`)}
                  </Button>
                </Box>
              </>
            )}

            {config.type === 'NUM' && (
              <>
                {propFieldComponent}

                <Box sx={{ display: 'flex', gap: 2, flex: '1 1 100%' }}>
                  <Box sx={{ flex: '1 1 48%' }}>
                    <Controller
                      name={`${String(name)}_minValue` as Path<TF>}
                      control={control}
                      defaultValue={config.minValue as PathValue<TF, Path<TF>>}
                      rules={{
                        ...createAuxiliaryRules(rules),
                        validate: (value) => {
                          const min = Number(value);
                          const max = Number(watchedMaxValue);
                          if (!isNaN(min) && !isNaN(max) && min >= max) {
                            hasValidationErrorRef.current = true;
                            return false;
                          }
                          hasValidationErrorRef.current = false;
                          return true;
                        },
                      }}
                      render={({ field }) => (
                        <PVTextField
                          name={field.name as Path<TF>}
                          control={control}
                          label={t(`${TRANSLATION_PREFIX}.fields.minValue`) + ' *'}
                          placeholder={t(`${TRANSLATION_PREFIX}.placeholders.minValue`)}
                          defVal={field.value as PathValue<TF, Path<TF>>}
                          type="number"
                          muiProps={{
                            InputProps: {
                              sx: inputStyleSx,
                            },
                          }}
                        />
                      )}
                    />
                  </Box>

                  <Box sx={{ flex: '1 1 48%', display: 'flex', flexDirection: 'column' }}>
                    <PVColor
                      name={`${String(name)}_default` as Path<TF>}
                      control={control}
                      label={t(`${TRANSLATION_PREFIX}.fields.minColor`) + ' *'}
                      defVal={config.default as PathValue<TF, Path<TF>>}
                      rules={createAuxiliaryRules(rules)}
                      muiProps={{
                        InputProps: {
                          sx: {
                            height: '100% !important',
                            minHeight: '100% !important',
                          },
                        },
                        sx: { flex: 1 },
                      }}
                    />
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', gap: 2, flex: '1 1 100%' }}>
                  <Box sx={{ flex: '1 1 48%' }}>
                    <Controller
                      name={`${String(name)}_maxValue` as Path<TF>}
                      control={control}
                      defaultValue={config.maxValue as PathValue<TF, Path<TF>>}
                      rules={{
                        ...createAuxiliaryRules(rules),
                        validate: (value) => {
                          const max = Number(value);
                          const min = Number(watchedMinValue);
                          if (!isNaN(max) && !isNaN(min) && max <= min) {
                            hasValidationErrorRef.current = true;
                            return false;
                          }
                          hasValidationErrorRef.current = false;
                          return true;
                        },
                      }}
                      render={({ field }) => (
                        <PVTextField
                          name={field.name as Path<TF>}
                          control={control}
                          label={t(`${TRANSLATION_PREFIX}.fields.maxValue`) + ' *'}
                          placeholder={t(`${TRANSLATION_PREFIX}.placeholders.maxValue`)}
                          defVal={field.value as PathValue<TF, Path<TF>>}
                          type="number"
                          muiProps={{
                            InputProps: {
                              sx: inputStyleSx,
                            },
                          }}
                        />
                      )}
                    />
                  </Box>

                  <Box sx={{ flex: '1 1 48%', display: 'flex', flexDirection: 'column' }}>
                    <PVColor
                      name={`${String(name)}_maxColor` as Path<TF>}
                      control={control}
                      label={t(`${TRANSLATION_PREFIX}.fields.maxColor`) + ' *'}
                      defVal={config.maxColor as PathValue<TF, Path<TF>>}
                      rules={createAuxiliaryRules(rules)}
                      muiProps={{
                        InputProps: {
                          sx: {
                            height: '100% !important',
                            minHeight: '100% !important',
                          },
                        },
                        sx: { flex: 1 },
                      }}
                    />
                  </Box>
                </Box>

                {hasValidationErrorRef.current && (
                  <Box
                    sx={{
                      color: theme.palette.error.main,
                      fontSize: '0.75rem',
                    }}
                  >
                    {t('common.max_must_be_greater_than_min')}
                  </Box>
                )}
              </>
            )}

            <CatColorsModal
              isOpen={isModalOpen}
              onClose={() => setIsModalOpen(false)}
              name={`${String(name)}_catColors` as Path<TF>}
              control={control}
              defaultValue={config.catColors ? JSON.stringify(config.catColors, null, 2) : ''}
              translationPrefix={TRANSLATION_PREFIX}
            />

            <input
              ref={field.ref}
              type="hidden"
              value={field.value as string}
              onChange={field.onChange}
              onBlur={field.onBlur}
              data-testid={`${String(name)}-hidden`}
              style={{ display: 'none' }}
            />
          </Box>
        );
      }}
    />
  );
}

export default LayerColorFields;

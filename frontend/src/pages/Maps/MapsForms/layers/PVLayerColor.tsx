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
  useWatch,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FeatureColor } from '../../../../models/maps.model';
import PVColor from '../../../../components/Forms/PVColor';
import PVSelect from '../../../../components/Forms/PVSelect';
import PVTextField from '../../../../components/Forms/PVTextField';

type CtrlR<TF extends FieldValues, TN extends Path<TF>> = Omit<RHFRO<TF, TN>, 'disabled'>;

interface PVColorConfigurationProps<TF extends FieldValues, TN extends Path<TF> = Path<TF>> {
  readonly name: TN;
  readonly control: Control<TF>;
  readonly label: string;
  readonly rules?: CtrlR<TF, TN>;
  readonly defaultValue?: FeatureColor;
}

const createAuxiliaryRules = <TF extends FieldValues, TN extends Path<TF>>(
  rules: CtrlR<TF, TN> | undefined,
): RHFRO<TF, Path<TF>> | undefined => {
  return rules as RHFRO<TF, Path<TF>> | undefined;
};

const parseColorConfig = (value: unknown) => {
  let config: FeatureColor;

  if (typeof value === 'string') {
    try {
      config = JSON.parse(value) as FeatureColor;
    } catch {
      config = { default: String(value), type: 'FIX' };
    }
  } else if (typeof value === 'object' && value !== null && 'type' in value) {
    config = value as FeatureColor;
  } else {
    config = { default: '#000000ff', type: 'FIX' };
  }

  return {
    type: config.type ?? 'FIX',
    default: config.default ?? '#000000ff',
    propField: config.propField,
    catColors: config.catColors,
    minValue: config.minValue,
    maxValue: config.maxValue,
    maxColor: config.maxColor,
  };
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

function PVLayerColor<TF extends FieldValues, TN extends Path<TF> = Path<TF>>({
  name,
  control,
  rules,
  label,
  defaultValue,
}: PVColorConfigurationProps<TF, TN>): React.ReactElement {
  const { t } = useTranslation();
  const theme = useTheme();
  const TRANSLATION_PREFIX = 'domains.maps';
  const onChangeRef = useRef<((value: string) => void) | null>(null);
  const minValueTriggerRef = useRef<(() => void) | null>(null);
  const maxValueTriggerRef = useRef<(() => void) | null>(null);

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

  const hasCatColorsDefault = useMemo(() => {
    if (!watchedCatColors) return false;
    if (typeof watchedCatColors !== 'object') return false;
    return 'default' in watchedCatColors;
  }, [watchedCatColors]);

  useEffect(() => {
    if (!onChangeRef.current || watchedType === undefined || watchedDefault === undefined) {
      return;
    }

    const json = buildFeatureColorJson(
      watchedType,
      watchedDefault,
      watchedPropField,
      watchedCatColors,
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

  useEffect(() => {
    if (watchedType === 'NUM') {
      if (minValueTriggerRef.current) minValueTriggerRef.current();
      if (maxValueTriggerRef.current) maxValueTriggerRef.current();
    }
  }, [watchedMinValue, watchedMaxValue, watchedType]);

  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={JSON.stringify(defaultConfig) as PathValue<TF, TN>}
      render={({ field }) => {
        onChangeRef.current = field.onChange;
        const config = parseColorConfig(field.value);

        return (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
            data-testid="pv-color-configuration"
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
                label={t(`${TRANSLATION_PREFIX}.fields.type`) + '*'}
                options={colorTypeOptions}
                defaultValue={config.type as PathValue<TF, Path<TF>>}
                rules={createAuxiliaryRules(rules)}
                textFieldProps={{
                  fullWidth: true,
                  InputProps: { className: 'input-style' },
                }}
              />
            </Box>

            {config.type === 'FIX' && (
              <Box sx={{ flex: '1 1 100%' }}>
                <PVColor
                  name={`${String(name)}_default` as Path<TF>}
                  control={control}
                  label={t(`${TRANSLATION_PREFIX}.fields.color`) + '*'}
                  defVal={config.default as PathValue<TF, Path<TF>>}
                  rules={createAuxiliaryRules(rules)}
                  muiProps={{
                    InputProps: { className: 'input-style pv-color-root' },
                  }}
                />
              </Box>
            )}

            {config.type === 'CAT' && (
              <>
                <Box sx={{ flex: '1 1 100%' }}>
                  <PVTextField
                    name={`${String(name)}_propField` as Path<TF>}
                    control={control}
                    label={t(`${TRANSLATION_PREFIX}.fields.propField`) + '*'}
                    placeholder={t(`${TRANSLATION_PREFIX}.placeholders.propField`)}
                    defVal={config.propField as PathValue<TF, Path<TF>>}
                    rules={createAuxiliaryRules(rules)}
                    muiProps={{
                      InputProps: {
                        className: 'input-style',
                      },
                    }}
                  />
                </Box>

                <Box sx={{ flex: '1 1 100%' }}>
                  <PVColor
                    name={`${String(name)}_default` as Path<TF>}
                    control={control}
                    label={t(`${TRANSLATION_PREFIX}.layers.defaultColor`) + '*'}
                    defVal={config.default as PathValue<TF, Path<TF>>}
                    rules={createAuxiliaryRules(rules)}
                    muiProps={{
                      InputProps: { className: 'input-style pv-color-root' },
                      disabled: hasCatColorsDefault,
                    }}
                  />
                </Box>

                <Box sx={{ flex: '1 1 100%' }}>
                  <Button
                    variant="text"
                    sx={{ justifyContent: 'flex-start', textTransform: 'none', fontWeight: 'bold' }}
                  >
                    {t(`${TRANSLATION_PREFIX}.layers.setCategoryColors`)}
                  </Button>
                </Box>
              </>
            )}

            {config.type === 'NUM' && (
              <>
                <Box sx={{ flex: '1 1 100%' }}>
                  <PVTextField
                    name={`${String(name)}_propField` as Path<TF>}
                    control={control}
                    label={t(`${TRANSLATION_PREFIX}.fields.propField`) + '*'}
                    placeholder={t(`${TRANSLATION_PREFIX}.placeholders.propField`)}
                    defVal={config.propField as PathValue<TF, Path<TF>>}
                    rules={createAuxiliaryRules(rules)}
                    muiProps={{
                      InputProps: {
                        className: 'input-style',
                      },
                    }}
                  />
                </Box>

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
                            return t('common.max_must_be_greater_than_min');
                          }
                          return true;
                        },
                      }}
                      render={({ field }) => {
                        minValueTriggerRef.current = () => field.onChange(field.value);
                        return (
                          <PVTextField
                            name={field.name as Path<TF>}
                            control={control}
                            label={t(`${TRANSLATION_PREFIX}.fields.minValue`) + '*'}
                            placeholder={t(`${TRANSLATION_PREFIX}.placeholders.minValue`)}
                            defVal={field.value as PathValue<TF, Path<TF>>}
                            type="number"
                            muiProps={{
                              InputProps: {
                                className: 'input-style',
                              },
                            }}
                          />
                        );
                      }}
                    />
                  </Box>

                  <Box sx={{ flex: '1 1 48%', display: 'flex', flexDirection: 'column' }}>
                    <PVColor
                      name={`${String(name)}_default` as Path<TF>}
                      control={control}
                      label={t(`${TRANSLATION_PREFIX}.fields.minColor`) + '*'}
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
                            return t('common.max_must_be_greater_than_min');
                          }
                          return true;
                        },
                      }}
                      render={({ field }) => {
                        maxValueTriggerRef.current = () => field.onChange(field.value);
                        return (
                          <PVTextField
                            name={field.name as Path<TF>}
                            control={control}
                            label={t(`${TRANSLATION_PREFIX}.fields.maxValue`) + '*'}
                            placeholder={t(`${TRANSLATION_PREFIX}.placeholders.maxValue`)}
                            defVal={field.value as PathValue<TF, Path<TF>>}
                            type="number"
                            muiProps={{
                              InputProps: {
                                className: 'input-style',
                              },
                            }}
                          />
                        );
                      }}
                    />
                  </Box>

                  <Box sx={{ flex: '1 1 48%', display: 'flex', flexDirection: 'column' }}>
                    <PVColor
                      name={`${String(name)}_maxColor` as Path<TF>}
                      control={control}
                      label={t(`${TRANSLATION_PREFIX}.fields.maxColor`) + '*'}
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
              </>
            )}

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

export default PVLayerColor;

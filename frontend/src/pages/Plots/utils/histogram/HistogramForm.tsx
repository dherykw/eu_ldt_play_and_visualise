import { Box } from '@mui/material';
import { Control } from 'react-hook-form';
import PVSelect from '../../../../components/Forms/PVSelect';
import PVTextField from '../../../../components/Forms/PVTextField';
import { PlotsFormData } from '../../../../models/plots.model';

interface Props {
  readonly control: Control<PlotsFormData>;
  readonly t: (key: string) => string;
  readonly properties: string[];
}

export default function HistogramForm({ control, t, properties }: Props) {
  const TRANSLATION_PREFIX = 'domains.plots';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Box width="50%">
          <PVSelect
            name="configuration.frequencyType"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.histogramType`)}
            options={[
              {
                label: t(`${TRANSLATION_PREFIX}.selectValues.absoluteFrequency`),
                value: 'ABSOLUTE',
              },
              {
                label: t(`${TRANSLATION_PREFIX}.selectValues.relativeFrequency`),
                value: 'RELATIVE',
              },
            ]}
            defaultValue="ABSOLUTE"
            rules={{ required: t('common.required_field') }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { className: 'input-style' },
              placeholder: 'Select frequency type',
            }}
          />
        </Box>
        <Box width="50%">
          <PVSelect
            name="configuration.histogramStyle"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.histogramStyle`)}
            options={[
              {
                label: t(`${TRANSLATION_PREFIX}.fields.vertical`),
                value: 'VERTICAL',
              },
              {
                label: t(`${TRANSLATION_PREFIX}.fields.horizontal`),
                value: 'HORIZONTAL',
              },
            ]}
            defaultValue="VERTICAL"
            rules={{ required: t('common.required_field') }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { className: 'input-style' },
              placeholder: t(`${TRANSLATION_PREFIX}.placeholders.style`),
            }}
          />
        </Box>
      </Box>
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Box width="50%">
          <PVSelect
            name="configuration.values"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.values`)}
            options={properties.map((prop) => ({ label: prop, value: prop }))}
            rules={{ required: t('common.required_field') }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { className: 'input-style' },
              placeholder: t(`${TRANSLATION_PREFIX}.placeholders.values`),
            }}
          />
        </Box>
        <Box width="50%">
          <PVTextField
            name="configuration.interval"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.interval`)}
            type="number"
            muiProps={{
              InputProps: { className: 'input-style' },
            }}
          />
        </Box>
      </Box>
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Box width="50%">
          <PVTextField
            name="configuration.minValue"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.minValue`)}
            type="number"
            // rules={{
            //   required: t('common.required_field'),
            //   validate: async (value) => {
            //     try {
            //       const isUnique = await validator(value);
            //       return isUnique || t(`${TRANSLATION_PREFIX}.errors.nameExists`);
            //     } catch (error) {
            //       return t('common.apiError');
            //     }
            //   },
            // }}
            muiProps={{
              InputProps: { className: 'input-style' },
            }}
          />
        </Box>
        <Box width="50%">
          <PVTextField
            name="configuration.maxValue"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.maxValue`)}
            type="number"
            // rules={{
            //   required: t('common.required_field'),
            //   validate: async (value) => {
            //     try {
            //       const isUnique = await validator(value);
            //       return isUnique || t(`${TRANSLATION_PREFIX}.errors.nameExists`);
            //     } catch (error) {
            //       return t('common.apiError');
            //     }
            //   },
            // }}
            muiProps={{
              InputProps: { className: 'input-style' },
            }}
          />
        </Box>
      </Box>
    </Box>
  );
}

import { Box } from '@mui/material';
import { Control } from 'react-hook-form';
import PVMultiSelect from '../../../../components/Forms/PVMultiSelect';
import PVSelect from '../../../../components/Forms/PVSelect';
import { PlotsFormData } from '../../../../models/plots.model';
import formatString from '../../../../utils/formatString';

interface Props {
  readonly control: Control<PlotsFormData>;
  readonly t: (key: string) => string;
  readonly properties: string[];
}

export default function BarDiagramForm({ control, t, properties }: Props) {
  const TRANSLATION_PREFIX = 'domains.plots';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }} data-testid="bar-diagram-form">
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Box width="50%">
          <PVSelect
            name="configuration.categories"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.categories`)}
            options={properties.map((prop) => ({ label: formatString(prop), value: prop }))}
            rules={{ required: t('common.required_field') }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { className: 'input-style' },
              placeholder: t(`${TRANSLATION_PREFIX}.placeholders.categories`),
            }}
          />
        </Box>
        <Box width="50%">
          <PVMultiSelect
            name="configuration.values"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.values`)}
            options={properties.map((prop) => ({ label: formatString(prop), value: prop }))}
            rules={{ required: t('common.required_field') }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { className: 'input-style' },
              placeholder: t(`${TRANSLATION_PREFIX}.placeholders.values`),
            }}
          />
        </Box>
      </Box>
      <Box sx={{ width: '48.5%' }}>
        <PVSelect
          name="configuration.barStyle"
          control={control}
          label={t(`${TRANSLATION_PREFIX}.fields.barStyle`)}
          options={[
            { label: t(`${TRANSLATION_PREFIX}.fields.vertical`), value: 'VERTICAL' },
            {
              label: t(`${TRANSLATION_PREFIX}.fields.horizontal`),
              value: 'HORIZONTAL',
            },
          ]}
          rules={{ required: t('common.required_field') }}
          textFieldProps={{
            fullWidth: true,
            InputProps: { className: 'input-style' },
            placeholder: t(`${TRANSLATION_PREFIX}.placeholders.style`),
          }}
        />
      </Box>
    </Box>
  );
}

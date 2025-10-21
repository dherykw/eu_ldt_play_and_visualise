import { Box } from '@mui/material';
import { Control } from 'react-hook-form';
import PVSelect from '../../../components/Forms/PVSelect';
import { PlotsFormData } from '../../../models/plots.model';

interface Props {
  readonly control: Control<PlotsFormData>;
  readonly t: (key: string) => string;
  readonly properties: string[];
}

export default function BarDiagramForm({ control, t, properties }: Props) {
  const TRANSLATION_PREFIX = 'domains.plots';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Box width="50%">
          <PVSelect
            name="configuration.categories"
            control={control}
            // label={t(`${TRANSLATION_PREFIX}.fields.plotType`)}
            label="Categories"
            options={properties.map((prop) => ({ label: prop, value: prop }))}
            rules={{ required: t('common.required_field') }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { className: 'input-style' },
              // placeholder: t(`${TRANSLATION_PREFIX}.placeholders.plotType`),
            }}
          />
        </Box>
        <Box width="50%">
          <PVSelect
            name="configuration.values"
            control={control}
            // label={t(`${TRANSLATION_PREFIX}.fields.plotType`)}
            label="Values"
            options={properties.map((prop) => ({ label: prop, value: prop }))}
            rules={{ required: t('common.required_field') }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { className: 'input-style' },
              // placeholder: t(`${TRANSLATION_PREFIX}.placeholders.plotType`),
            }}
          />
        </Box>
      </Box>
      <Box sx={{ width: '50%' }}>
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
            placeholder: t(`${TRANSLATION_PREFIX}.placeholders.barStyle`),
          }}
        />
      </Box>
    </Box>
  );
}

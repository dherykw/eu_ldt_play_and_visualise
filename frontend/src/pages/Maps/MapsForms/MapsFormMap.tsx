import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, Typography } from '@mui/material';
import { Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import PVSelect from '../../../components/Forms/PVSelect';
import PVTextField from '../../../components/Forms/PVTextField';
import { MAX_LENGTH_FIELDS } from '../../../config/config.const';
import { MapsFormData } from '../../../models/maps.model';

interface MapsFormMapProps {
  readonly control: Control<MapsFormData>;
  readonly validateName: (value: string) => Promise<boolean | string>;
  readonly isReadOnly: boolean;
}

function MapsFormMap({ control, validateName, isReadOnly }: MapsFormMapProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';

  return (
    <Box display="flex" flexDirection="column">
      <Accordion
        className="accordion-style"
        defaultExpanded
        sx={{
          '&.MuiAccordion-root.Mui-expanded': {
            marginBottom: '16px',
          },
          '&.MuiAccordion-root:not(.Mui-expanded)': {
            marginBottom: '16px',
          },
        }}
      >
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography fontWeight={600} sx={{ color: '#000000be' }}>
            {t(`${TRANSLATION_PREFIX}.sections.mapInformation`)}
          </Typography>
        </AccordionSummary>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 3,
            paddingLeft: '16px',
            paddingRight: '16px',
            paddingBottom: '16px',
          }}
        >
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVTextField
              name="name"
              control={control}
              label={t(`${TRANSLATION_PREFIX}.fields.name`)}
              rules={{
                required: t('common.required_field'),
                validate: validateName,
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
                disabled: isReadOnly,
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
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
                disabled: isReadOnly,
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVSelect
              name="scope"
              control={control}
              label={t(`${TRANSLATION_PREFIX}.fields.scope`)}
              options={[
                { label: t(`${TRANSLATION_PREFIX}.scopeTypes.PUBLIC`), value: 'PUBLIC' },
                {
                  label: t(`${TRANSLATION_PREFIX}.scopeTypes.RESTRICTED`),
                  value: 'RESTRICTED',
                },
                {
                  label: t(`${TRANSLATION_PREFIX}.scopeTypes.PRIVATE`),
                  value: 'PRIVATE',
                },
              ]}
              rules={{ required: t('common.required_field') }}
              autocompleteProps={{ disabled: isReadOnly }}
              textFieldProps={{
                fullWidth: true,
                InputProps: { className: 'input-style' },
                placeholder: t(`${TRANSLATION_PREFIX}.placeholders.scope`),
                disabled: isReadOnly,
              }}
            />
          </Box>
        </Box>
      </Accordion>
      <Accordion
        className="accordion-style"
        defaultExpanded
        sx={{
          marginBottom: 0,
          '&.MuiAccordion-root': {
            marginBottom: '0 !important',
          },
        }}
      >
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography fontWeight={600} sx={{ color: '#000000be' }}>
            {t(`${TRANSLATION_PREFIX}.sections.mapStyleInformation`)}
          </Typography>
        </AccordionSummary>
        <Box
          sx={{
            flex: '1 1 48%',
            maxWidth: '402px',
            paddingLeft: '16px',
            paddingRight: '16px',
            paddingBottom: '16px',
          }}
        >
          <PVSelect
            name="style_url"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.style`)}
            defaultValue="liberty"
            options={[
              { label: 'Positron', value: 'positron' },
              {
                label: 'Bright',
                value: 'bright',
              },
              {
                label: 'Liberty',
                value: 'liberty',
              },
            ]}
            rules={{ required: t('common.required_field') }}
            autocompleteProps={{ disabled: isReadOnly }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { className: 'input-style' },
              placeholder: t(`${TRANSLATION_PREFIX}.placeholders.style`),
              disabled: isReadOnly,
            }}
          />
        </Box>
      </Accordion>
    </Box>
  );
}

export default MapsFormMap;
